import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Observable } from "rxjs";
import { AuthUserPayload } from "../decorators/current-user.decorator";
import { Reflector } from "@nestjs/core";
import { Roles } from "../decorators/roles.decorator";
import { Role } from "../../generated/prisma/enums";
import { Public } from "../decorators/public.decorator";




@Injectable()
export class RoleGuard implements CanActivate {
    constructor(
        private readonly reflector: Reflector
    ) { }



    async canActivate(context: ExecutionContext): Promise<boolean> {
        // const targets = [context.getHandler(), context.getClass()];
        const isPublic = this.reflector.getAllAndOverride(Public, [
            context.getHandler(),
            context.getClass()
        ])        // Implementation for JWT authentication logic

        if (isPublic) {
            return true;
        }

        const roles = this.reflector.getAllAndOverride(Roles, [
            context.getHandler(),
            context.getClass()
        ])


        const request = context.switchToHttp().getRequest<{
            headers: Record<string, string | string[] | undefined>;
            user?: AuthUserPayload;
            path?: string;
            originalUrl?: string;
        }>();

        const role = request.user?.role;
        return !!role && !!roles?.includes(role);
    }
}