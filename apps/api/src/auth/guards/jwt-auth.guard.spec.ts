import {
    ExecutionContext,
    ForbiddenException,
    UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { AllowPasswordChangePending } from '../decorators/allow-password-change-pending.decorator';
import { Public } from '../decorators/public.decorator';
import { JwtAuthGuard } from './jwt-auth.guard';

// Controller giả: mỗi hàm đại diện cho một loại endpoint
class FakeController {
    @Public()
    open(this: void) { }

    normal(this: void) { }

    @AllowPasswordChangePending()
    changePassword(this: void) { }
}

describe('JwtAuthGuard', () => {
    const jwtService = new JwtService({ secret: 'test-secret' })
    const findUnique = jest.fn()
    const update = jest.fn(); // đặt cạnh findUnique
    const guard = new JwtAuthGuard(new Reflector(), jwtService, {
        user: {
            findUnique
        }
    } as unknown as PrismaService)

    const user = {
        id: 'user-1',
        email: 'admin@example.com',
        role: 'ADMIN',
        disabled: false,
        mustChangePassword: false,
    }

    const validToken = jwtService.sign({ sub: user.id })

    function call(endpoint: keyof FakeController, token?: string) {
        const request: { headers: Record<string, string>; user?: unknown } = {
            headers: token ? { authorization: `Bearer ${token}` } : {},
        }


        const context = {
            getHandler: () => FakeController.prototype[endpoint],
            getClass: () => FakeController,
            switchToHttp: () => ({ getRequest: () => request }),
        } as unknown as ExecutionContext;


        return { request, result: guard.canActivate(context) }
    }

    beforeEach(() => {
        findUnique.mockReset()
        findUnique.mockResolvedValue(user)
    })

    it('cho qua endpoint @Public khi không có token', async () => {
        await expect(call('open').result).resolves.toBe(true);
    });

    it('cho token hợp lệ và gán req cho user', async () => {
        const { request, result } = call('normal', validToken)

        await expect(result).resolves.toBe(true);

        expect(request.user).toEqual({
            sub: 'user-1',
            email: 'admin@example.com',
            role: 'ADMIN',
            mustChangePassword: false,
        });
    })

    it.each([
        ['không có token', undefined],
        ['token bịa', 'abc'],
        ['token hết hạn', jwtService.sign({ sub: user.id }, { expiresIn: -1 })],
        [
            'token ký bằng secret khác',
            new JwtService({ secret: 'other-secret' }).sign({ sub: user.id }),
        ],
    ])('trả 401 khi %s', async (_name, token) => {
        await expect(call('normal', token).result).rejects.toThrow(
            UnauthorizedException,
        );
    });

    it.each([
        ['user bị vô hiệu hóa', { ...user, disabled: true }],
        ['user không còn tồn tại', null],
    ])('trả 401 khi %s dù token còn hạn', async (_name, dbUser) => {
        findUnique.mockResolvedValue(dbUser);

        await expect(call('normal', validToken).result).rejects.toThrow(
            UnauthorizedException,
        );
    });

    it('chưa đổi mật khẩu thì chỉ gọi được endpoint có nhãn', async () => {
        findUnique.mockResolvedValue({ ...user, mustChangePassword: true });

        await expect(call('normal', validToken).result).rejects.toThrow(
            ForbiddenException,
        );
        await expect(call('changePassword', validToken).result).resolves.toBe(true);
    });
    
});