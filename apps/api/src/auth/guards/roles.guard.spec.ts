import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Public } from '../decorators/public.decorator';
import { Roles } from '../decorators/roles.decorator';
import { RoleGuard } from './roles.guard';

class TestController {
    @Public()
    open() { }

    @Roles(['ADMIN'])
    adminOnly() { }

    noLabel() { }
}




@Roles(['ADMIN'])
class AdminController {
    inherit() { }

    @Roles(['LECTURER'])
    override() { }
}



describe("RoleGuard", () => {
    const guard = new RoleGuard(new Reflector())


    const contextFor = (
        controller: new () => object,
        method: string,
        role?: string
    ) => ({
        getHandler: () => controller.prototype[method],
        getClass: () => controller,
        switchToHttp: () => ({
            getRequest: () => ({ user: role ? { role } : undefined }),
        }),
    }) as unknown as ExecutionContext;


    it.each([
        ['API public, không có user', TestController, 'open', undefined, true],
        ['đúng vai trò', TestController, 'adminOnly', 'ADMIN', true],
        ['sai vai trò', TestController, 'adminOnly', 'STUDENT', false],
        ['không có user', TestController, 'adminOnly', undefined, false],
        ['quên gắn @Roles', TestController, 'noLabel', 'ADMIN', false],
        ['nhãn ở class', AdminController, 'inherit', 'ADMIN', true],
        ['nhãn ở hàm thay nhãn ở class', AdminController, 'override', 'ADMIN', false],
    ])('%s', async (_name, controller, method, role, expected) => {
        expect(await guard.canActivate(contextFor(controller, method, role))).toBe(
            expected,
        );
    });
})