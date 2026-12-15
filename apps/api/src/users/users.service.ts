import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { Role } from '../generated/prisma/enums';
import { randomBytes } from 'crypto';
import { hash } from 'argon2';
import { Prisma } from '../generated/prisma/client';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';





@Injectable()
export class UsersService {

    constructor(private readonly prismaService: PrismaService) { }


    async createUser(data: CreateUserDto) {
        const temporaryPassword = randomBytes(9).toString('base64url'); // 12 ký tự
        const passwordHash = await hash(temporaryPassword);
        const email = data.email.trim().toLocaleLowerCase()
        // const checkExist = await this.prismaService.user.findFirst({
        //     where: {
        //         OR: [
        //             { email },
        //             { student: { studentCode: data.code } },
        //             { lecturer: { lecturerCode: data.code } }
        //         ]
        //     }
        // })

        // if (checkExist) throw new ConflictException('Email or code already exists');

        try {
            return await this.prismaService.$transaction(async (tx) => {
                const user = await tx.user.create({
                    data: {
                        email,
                        role: data.role,
                        disabled: false,
                        mustChangePassword: true,
                        passwordHash: passwordHash
                    }
                })

                if (data.role === Role.LECTURER) {
                    await tx.lecturer.create({
                        data: {
                            name: data.name,
                            lecturerCode: data.code,
                            userId: user.id
                        }
                    })
                }

                if (data.role === Role.STUDENT) {
                    await tx.student.create({
                        data: {
                            name: data.name,
                            studentCode: data.code,
                            userId: user.id
                        }
                    })
                }

                return { id: user.id, email, role: user.role, temporaryPassword };
            })
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
                throw new ConflictException('Email or code already exists')
            }
            throw error
        }

    }

    async listUser(query: ListUsersQueryDto = new PaginationQueryDto()) {
        const { page, limit, role, search } = query;
        const skip = (page - 1) * limit;
        const where: Prisma.UserWhereInput = { role };

        if (search) {
            const match = { contains: search, mode: 'insensitive' as const };
            where.OR = [
                { student: { OR: [{ name: match }, { studentCode: match }] } },
                { lecturer: { OR: [{ name: match }, { lecturerCode: match }] } },
            ];
        }

        const [items, total] = await Promise.all([
            this.prismaService.user.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                select: {
                    id: true,
                    email: true,
                    role: true,
                    disabled: true,
                    mustChangePassword: true,
                    createdAt: true,
                    updatedAt: true,
                    student: {
                        select: {
                            name: true,
                            studentCode: true,
                        },
                    },
                    lecturer: {
                        select: {
                            name: true,
                            lecturerCode: true,
                        },
                    },
                },
            }),
            this.prismaService.user.count({ where }),
        ]);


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

    async disabled(userId: string, disabled: boolean, currentUserId: string) {
        if (currentUserId === userId) throw new ConflictException("cant disable current user")
        try {
            await this.prismaService.$transaction(async (tx) => {
                await tx.user.update({
                    where: { id: userId },
                    data: { disabled: disabled }
                })

                await tx.refreshToken.updateMany({
                    where: { userId, revokedAt: null },
                    data: { revokedAt: new Date() }
                })
            })

        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2025'
            ) {
                throw new NotFoundException('User not found');
            }
            throw error;
        }
    }

    async resetPassword(userId: string) {
        const temporaryPassword = randomBytes(9).toString('base64url'); // 12 ký tự
        const passwordHash = await hash(temporaryPassword);
        try {
            return await this.prismaService.$transaction(async (tx) => {
                await tx.user.update({
                    where: { id: userId },
                    data: {
                        passwordHash: passwordHash,
                        mustChangePassword: true
                    }
                })

                await tx.refreshToken.updateMany({
                    where: { userId: userId, revokedAt: null },
                    data: { revokedAt: new Date() }
                })

                return { temporaryPassword }
            })
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2025'
            ) {
                throw new NotFoundException('User not found');
            }
            throw error;
        }
    }


}
