import { Injectable, CanActivate, ExecutionContext, UnauthorizedException, ForbiddenException, HttpStatus, HttpException } from "@nestjs/common";
import { Reflector } from "@nestjs/core/services";
import { Public } from "../decorators/public.decorator";
import { AuthUserPayload } from "../decorators/current-user.decorator";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../../prisma/prisma.service";
import { AllowPasswordChangePending } from "../decorators/allow-password-change-pending.decorator";




@Injectable()
export class JwtAuthGuard implements CanActivate {

    constructor(
        private readonly reflector: Reflector,
        private readonly jwtService: JwtService,
        private readonly prismaService: PrismaService
    ) { }

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const targets = [context.getHandler(), context.getClass()];
        const isPublic = this.reflector.getAllAndOverride(Public, [
            context.getHandler(),
            context.getClass()
        ])        // Implementation for JWT authentication logic

        if (isPublic) {
            return true;
        }

        const request = context.switchToHttp().getRequest<{
            headers: Record<string, string | string[] | undefined>;
            user?: AuthUserPayload;
            path?: string;
            originalUrl?: string;
        }>();

        const authHeader = request.headers['authorization'];
        const token = typeof authHeader === 'string' && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

        if (!token) {
            throw new UnauthorizedException('No token provided');
        }



        let payload: { sub: string }
        try {
            payload = await this.jwtService.verifyAsync<{ sub: string }>(token);
        } catch {
            throw new UnauthorizedException('Invalid token');
        }

        const user = await this.prismaService.user.findUnique({
            where: { id: payload.sub },
            select: { id: true, email: true, role: true, disabled: true, mustChangePassword: true },
        })


        if (!user || user.disabled) {
            throw new UnauthorizedException('Invalid token');
        }


        request.user = {
            sub: user.id,
            email: user.email,
            role: user.role,
            mustChangePassword: user.mustChangePassword,
        };

        const allowPending = this.reflector.getAllAndOverride(
            AllowPasswordChangePending,
            targets,
        );


        if (user.mustChangePassword && !allowPending) {
            throw new ForbiddenException('Password change required');
        }

        return true;
    }
}