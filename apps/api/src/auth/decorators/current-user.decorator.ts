import {createParamDecorator, ExecutionContext} from '@nestjs/common'
import { Role } from '../../generated/prisma/client';


export interface AuthUserPayload {
    sub:string   
    email: string;
    role: Role; 
    mustChangePassword: boolean;
}




export const CurrentUser = createParamDecorator((data: keyof AuthUserPayload|undefined, ctx: ExecutionContext)=>{
    const request = ctx.switchToHttp().getRequest<{user?: AuthUserPayload}>();
    const user = request.user;
    return data ? user?.[data] : user;
})