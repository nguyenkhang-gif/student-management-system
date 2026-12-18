import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { Prisma } from '../generated/prisma/client';
import { ListCoursesQueryDto } from './dto/list-course.dto';
import { dmmfToRuntimeDataModel } from '@prisma/client/runtime/client';
import { PaginationQueryDto } from '../users/dto/pagination-query.dto';

@Injectable()
export class CoursesService {

    constructor(
        private readonly prismaService: PrismaService
    ) { }

    async create(data: CreateCourseDto) {
        try {
            return await this.prismaService.course.create({
                data: {
                    name: data.name,
                    code: data.code,
                    credits: data.credits
                }
            })
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
                throw new ConflictException('code already exists')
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
}
