
import { BadRequestException, HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt/dist/jwt.service';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { verify as argon2Verify, hash } from 'argon2';
import { ChangePasswordDto } from './dto/change-password.dto';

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


        const payload = { sub: user.id, email: user.email, role: user.role, mustChangePassword: user.mustChangePassword };
        const token = this.jwtService.sign(payload);

        return { access_token: token };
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
            throw new UnauthorizedException('Invalid email or password');
        }

        if (data.newPassword !== data.confirmNewPassword || data.newPassword === data.oldPassword) {
            throw new BadRequestException("bad request")
        }





        await this.prismaService.user.update({
            where: { id: userId },
            data: {
                passwordHash: await hash(data.newPassword),
                mustChangePassword: false
            }
        })
    }
}
