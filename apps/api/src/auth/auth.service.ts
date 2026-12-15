
import { BadRequestException, HttpException, HttpStatus, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt/dist/jwt.service';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { verify as argon2Verify, hash } from 'argon2';
import { ChangePasswordDto } from './dto/change-password.dto';
import { createHash, randomBytes } from 'crypto';
import { Prisma } from '../generated/prisma/client';
const SESSION_MS = 60 * 60 * 1000;
@Injectable()
export class AuthService {
    constructor(
        private readonly jwtService: JwtService,
        private readonly prismaService: PrismaService
    ) { }

    async login(data: LoginDto) {
        const user = await this.prismaService.user.findUnique({
            where: {
                email: data.email.trim().toLowerCase(),
            }
        });

        if (!user || user.disabled) {
            throw new UnauthorizedException('Invalid email or password');
        }

        // Implement your login logic here
        const valid = await argon2Verify(user.passwordHash, data.password);
        if (!valid) {
            throw new UnauthorizedException('Invalid email or password');
        }



        // const payload = { sub: user.id, email: user.email, role: user.role, mustChangePassword: user.mustChangePassword };
        return this.issueTokens(user.id, new Date(Date.now() + SESSION_MS))
    }

    async changePassword(data: ChangePasswordDto, userId: string) {
        const user = await this.prismaService.user.findUnique({
            where: {
                id: userId
            }
        })

        if (!user || user.disabled) {
            throw new UnauthorizedException('Invalid email or password');
        }


        const valid = await argon2Verify(user.passwordHash, data.oldPassword)
        if (!valid) {
            throw new NotFoundException('Invalid email or password');
        }

        if (data.newPassword !== data.confirmNewPassword || data.newPassword === data.oldPassword) {
            throw new BadRequestException("bad request")
        }

        // refresh token

        await this.prismaService.$transaction(async (tx) => {
            await tx.refreshToken.updateMany({
                where: { userId: userId, revokedAt: null },
                data: {
                    revokedAt: new Date()
                }
            })
            await tx.user.update({
                where: { id: userId },
                data: {
                    passwordHash: await hash(data.newPassword),
                    mustChangePassword: false
                }
            })
        })
    }

    async refresh(token: string) {
        const stored = await this.prismaService.refreshToken.findUnique({
            where: { tokenHash: this.hashToken(token) },
            include: { user: true }
        })

        if (
            !stored ||
            stored.revokedAt ||
            stored.expiresAt <= new Date() ||
            stored.user.disabled
        ) {
            throw new UnauthorizedException('Invalid refresh token');
        }

        return this.prismaService.$transaction(async (tx) => {
            const { count } = await tx.refreshToken.updateMany({
                where: { id: stored.id, revokedAt: null },
                data: { revokedAt: new Date() }
            })

            if (count === 0) {
                throw new UnauthorizedException('Invalid toke')
            }

            return this.issueTokens(stored.userId, stored.expiresAt, tx);
        })
    }

    async logout(token: string) {
        await this.prismaService.refreshToken.updateMany({
            where: { tokenHash: this.hashToken(token), revokedAt: null },
            data: { revokedAt: new Date() }
        })
    }


    private hashToken(token: string) {
        return createHash('sha256').update(token).digest('hex');
    }

    private async issueTokens(userId: string, expiresAt: Date, db: Prisma.TransactionClient = this.prismaService) {
        const refreshToken = randomBytes(32).toString('base64url');

        await db.refreshToken.create({
            data: {
                tokenHash: this.hashToken(refreshToken),
                userId,
                expiresAt: expiresAt
            },
        });

        return {
            access_token: this.jwtService.sign({ sub: userId }),
            refresh_token: refreshToken,
        };
    }
}
