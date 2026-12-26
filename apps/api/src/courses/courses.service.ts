import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { Prisma } from '../generated/prisma/client';
import { ListCoursesQueryDto } from './dto/list-course.dto';
import { UpdateCourseDto } from './dto/update-with-id.dto';
import { hasCycle } from './prerequisite-cycle';

@Injectable()
export class CoursesService {

    constructor(
        private readonly prismaService: PrismaService
    ) { }

    async update(id: string, data: UpdateCourseDto) {
        try {
            const prereIds = data?.prerequisiteIds;
            return await this.prismaService.$transaction(async (ctx) => {
                if (prereIds !== undefined || data.active !== undefined) {
                    await ctx.$executeRaw`SELECT pg_advisory_xact_lock(1000)`;
                }
                if (data.active === false) {
                    const dependents = await ctx.coursePrerequisite.findMany({
                        where: { prerequisiteId: id, course: { active: true } },
                        select: { course: { select: { code: true } } }
                    })
                    if (dependents.length) {
                        const codes = dependents.map(d => d.course.code).join(', ')
                        throw new ConflictException(`course is required by: ${codes}`)
                    }
                }
                if (data.active === true && prereIds === undefined) {
                    const inactive = await ctx.coursePrerequisite.findMany({
                        where: { courseId: id, prerequisiteCourse: { active: false } },
                        select: { prerequisiteCourse: { select: { code: true } } }
                    })
                    if (inactive.length) {
                        const codes = inactive.map(d => d.prerequisiteCourse.code).join(', ')
                        throw new ConflictException(`course is required to active 1st by: ${codes}`)
                    }
                }
                if (prereIds !== undefined) {
                    // TODO: tạo 1 pg_xact
                    await ctx.$executeRaw`SELECT pg_advisory_xact_lock(1000)`;

                    if (prereIds.length > 0) {
                        const found = await ctx.course.count({
                            where: { id: { in: prereIds }, active: true }
                        })
                        if (found !== prereIds.length) {
                            throw new BadRequestException('not found prereIds')
                        }
                    }

                    const edges = await ctx.coursePrerequisite.findMany()
                    if (hasCycle(id, prereIds, edges)) {
                        throw new ConflictException(' this create a cycle')
                    }
                }

                return ctx.course.update({
                    where: { id },
                    data: {
                        name: data.name,
                        credits: data.credits,
                        active: data.active,
                        prerequisites: prereIds && {
                            deleteMany: {},
                            create: prereIds.map(itemId => ({ prerequisiteId: itemId }))
                        }
                    }
                })

            })
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
                throw new NotFoundException('not found')
            }
            throw error
        }
    }

    async list(query: ListCoursesQueryDto, user) {
        const { page, limit, active = true, name, search } = query;
        const skip = (page - 1) * limit;
        let where: Prisma.CourseWhereInput = { active: true }
        if (search) {
            const match = { contains: search, mode: 'insensitive' as const }
            where = {
                active: true,
                OR: [
                    { code: match },
                    { name: match }
                ]
            }
        }

        if (active !== null && user.role === "ADMIN") {
            where = {
                active: active,
                OR: where.OR
            }
        }

        const [items, total] = await Promise.all([
            this.prismaService.course.findMany({
                where,
                skip,
                take: limit,
                orderBy: { code: "asc" },
                select: {
                    id: true,
                    code: true,
                    name: true,
                    credits: true,
                    active: true,
                    createdAt: true,
                    updatedAt: true,
                },
            }),
            this.prismaService.course.count({ where }),
        ])


        const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

        return {
            data: items,
            meta: {
                page,
                limit,
                total,
                totalPages,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1 && totalPages > 0,
            },
        };
    }

    async getWithId(id: string, user) {
        const course = await this.prismaService.course.findUnique({
            where: {
                id: id,
            },
            select: {
                id: true,
                code: true,
                name: true,
                credits: true,
                active: true,
                createdAt: true,
                updatedAt: true,
                requiredBy: {
                    select: {
                        course: {
                            select: { id: true, code: true, name: true }
                        }
                    }
                },
                prerequisites: {
                    select: {
                        prerequisiteCourse: {
                            select: { id: true, code: true, name: true }
                        }
                    }
                }
            },
        })

        if (!course || (!course.active && user.role !== 'ADMIN')) {
            throw new NotFoundException('Course not found');
        }
        return {
            ...course,
            prerequisites: course.prerequisites.map((p) => p.prerequisiteCourse),
            requiredBy: course.requiredBy.map((r) => r.course),
        };
    }

    async create(data: CreateCourseDto) {
        const prereIds = data.prerequisiteIds ?? []
        try {


            return await this.prismaService.$transaction(async (ctx) => {
                await ctx.$executeRaw`SELECT pg_advisory_xact_lock(1000)`;
                if (prereIds.length > 0) {
                    const found = await ctx.course.count({
                        where: { id: { in: prereIds }, active: true }
                    })
                    if (found !== prereIds.length) {
                        throw new BadRequestException('not found prereIds')
                    }
                }


                return ctx.course.create({
                    data: {
                        name: data.name,
                        code: data.code,
                        credits: data.credits,
                        prerequisites: {
                            create: prereIds.map(itemId => ({ prerequisiteId: itemId }))
                        }
                    }
                })
            })
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
                throw new ConflictException('code already exists')
            }
            throw error
        }
    }
}
