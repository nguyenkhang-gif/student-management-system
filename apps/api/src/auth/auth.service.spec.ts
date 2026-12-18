
import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { hash, verify } from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import { BadRequestException, HttpException, UnauthorizedException } from '@nestjs/common';
import { createHash } from 'crypto';

describe('AuthService', () => {
  const jwtService = new JwtService({ secret: 'test-secret' })
  const findUnique = jest.fn()
  const update = jest.fn()
  const create = jest.fn()
  const findToken = jest.fn()
  const updateMany = jest.fn()
  // client riêng của transaction, để phát hiện lệnh chạy ngoài transaction
  const txCreate = jest.fn()
  const txUpdate = jest.fn()
  let service: AuthService;
  let user: { id: string; passwordHash: string; disabled: boolean }

  beforeAll(async () => {
    user = {
      id: 'user-1',
      passwordHash: await hash('correct-password'),
      disabled: false,
    };
  })



  beforeEach(async () => {
    jest.resetAllMocks();
    // create mock module for testing
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: JwtService, useValue: jwtService },
        {
          provide: PrismaService,
          useValue: {
            user: { findUnique, update },
            refreshToken: { create, findUnique: findToken, updateMany },
            $transaction: (fn: (tx: unknown) => unknown) =>
              fn({
                user: { update: txUpdate },
                refreshToken: { create: txCreate, updateMany },
              }),
          },
        },
      ],
    }).compile();
    service = module.get(AuthService);
  });



  it('trả token cùa đúng user khi login', async () => {
    findUnique.mockResolvedValue(user);

    const result = await service.login({
      email: 'admin@example.com',
      password: 'correct-password'
    })

    const payload = await jwtService.verify<{ sub: string }>(
      result.accessToken
    )

    expect(payload.sub).toBe('user-1')
  })

  it('chuẩn hóa email trước khi tìm user', async () => {
    findUnique.mockResolvedValue(user);

    await service.login({
      email: ' Admin@Example.com ',
      password: 'correct-password',
    })

    expect(findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { email: 'admin@example.com' } }),
    );/*  */
  })


  it.each([
    ['sai email', () => null, 'correct-password'],
    ['sai mật khẩu', () => user, 'wrong-password'],
    [
      'tài khoản bị vô hiệu hóa',
      () => ({ ...user, disabled: true }),
      'correct-password',
    ],
  ])('trả cùng một lỗi 401 khi %s', async (_name, getUser, password) => {
    findUnique.mockResolvedValue(getUser());

    await expect(
      service.login({ email: 'admin@example.com', password }),
    ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));
  });


  it('không biến lỗi database thành lỗi sai mật khẩu', async () => {
    findUnique.mockRejectedValue(new Error('db down'));

    await expect(
      service.login({
        email: 'admin@example.com',
        password: 'correct-password',
      }),
    ).rejects.toThrow('db down');
  });



  it('không cho mật khẩu mới trùng mật khẩu cũ', async () => {
    findUnique.mockResolvedValue(user);

    await expect(
      service.changePassword(
        {
          oldPassword: 'correct-password',
          newPassword: 'correct-password',
          confirmNewPassword: 'correct-password',
        },
        'user-1',
      ),
    ).rejects.toThrow(BadRequestException);

    expect(update).not.toHaveBeenCalled();
  });
  it('trả refresh token gốc và chỉ lưu hash vào DB', async () => {
    findUnique.mockResolvedValue(user);

    const result = await service.login({
      email: 'admin@example.com',
      password: 'correct-password',
    });

    const expectedHash = createHash('sha256')
      .update(result.refreshToken)
      .digest('hex');

    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        tokenHash: expectedHash,
        userId: 'user-1',
      }),
    });
  });

  describe('changePassword', () => {
    const dto = {
      oldPassword: 'correct-password',
      newPassword: 'new-password',
      confirmNewPassword: 'new-password',
    };

    it('lưu hash của mật khẩu mới và bỏ cờ bắt đổi mật khẩu', async () => {
      findUnique.mockResolvedValue(user);

      await service.changePassword(dto, 'user-1');

      expect(txUpdate).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { passwordHash: expect.any(String), mustChangePassword: false },
      });
      expect(update).not.toHaveBeenCalled();
      const { passwordHash } = txUpdate.mock.calls[0][0].data;
      expect(await verify(passwordHash, 'new-password')).toBe(true);
    });

    it('thu hồi mọi refresh token của user trong cùng transaction', async () => {
      findUnique.mockResolvedValue(user);

      await service.changePassword(dto, 'user-1');

      expect(updateMany).toHaveBeenCalledWith({
        where: { userId: 'user-1', revokedAt: null },
        data: { revokedAt: expect.any(Date) },
      });
    });

    it('báo 400 khi sai mật khẩu cũ', async () => {
      findUnique.mockResolvedValue(user);

      await expect(
        service.changePassword(
          { ...dto, oldPassword: 'wrong-password' },
          'user-1',
        ),
      ).rejects.toThrow(
        new BadRequestException('Current password is incorrect'),
      );
    });

    it.each([
      ['xác nhận không khớp', () => user, { confirmNewPassword: 'other-password' }],
      ['sai mật khẩu cũ', () => user, { oldPassword: 'wrong-password' }],
      ['user không tồn tại', () => null, {}],
      ['user bị khóa', () => ({ ...user, disabled: true }), {}],
    ])('không đổi mật khẩu khi %s', async (_name, getUser, override) => {
      findUnique.mockResolvedValue(getUser());

      await expect(
        service.changePassword({ ...dto, ...override }, 'user-1'),
      ).rejects.toThrow(HttpException);
      expect(update).not.toHaveBeenCalled();
      expect(txUpdate).not.toHaveBeenCalled();
      expect(updateMany).not.toHaveBeenCalled();
    });
  });

  describe('refresh', () => {
    const sha256 = (value: string) =>
      createHash('sha256').update(value).digest('hex');
    const storedToken = () => ({
      id: 'token-1',
      userId: 'user-1',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      user: { disabled: false },
    });

    it('thu hồi token cũ, cấp cặp mới và giữ nguyên hạn phiên', async () => {
      const stored = storedToken();
      findToken.mockResolvedValue(stored);
      updateMany.mockResolvedValue({ count: 1 });

      const result = await service.refresh('old-token');

      expect(findToken).toHaveBeenCalledWith(
        expect.objectContaining({ where: { tokenHash: sha256('old-token') } }),
      );
      expect(updateMany).toHaveBeenCalledWith({
        where: { id: 'token-1', revokedAt: null },
        data: { revokedAt: expect.any(Date) },
      });
      expect(txCreate).toHaveBeenCalledWith({
        data: {
          tokenHash: sha256(result.refreshToken),
          userId: 'user-1',
          expiresAt: stored.expiresAt,
        },
      });
      expect(create).not.toHaveBeenCalled();
      expect(jwtService.verify(result.accessToken).sub).toBe('user-1');
    });

    it.each([
      ['không tồn tại', () => null],
      ['đã thu hồi', () => ({ ...storedToken(), revokedAt: new Date() })],
      ['đã hết hạn', () => ({ ...storedToken(), expiresAt: new Date(Date.now() - 1) })],
      ['của user bị khóa', () => ({ ...storedToken(), user: { disabled: true } })],
    ])('từ chối token %s', async (_name, getStored) => {
      findToken.mockResolvedValue(getStored());
      updateMany.mockResolvedValue({ count: 1 });

      await expect(service.refresh('old-token')).rejects.toThrow(
        UnauthorizedException,
      );
      expect(txCreate).not.toHaveBeenCalled();
    });

    it('từ chối khi request khác vừa dùng token này', async () => {
      findToken.mockResolvedValue(storedToken());
      updateMany.mockResolvedValue({ count: 0 });

      await expect(service.refresh('old-token')).rejects.toThrow(
        UnauthorizedException,
      );
      expect(txCreate).not.toHaveBeenCalled();
    });
  });
  describe('logout', () => {
    it('thu hồi đúng token đang dùng', async () => {
      updateMany.mockResolvedValue({ count: 1 });

      await service.logout('my-token');

      expect(updateMany).toHaveBeenCalledWith({
        where: {
          tokenHash: createHash('sha256').update('my-token').digest('hex'),
          revokedAt: null,
        },
        data: { revokedAt: expect.any(Date) },
      });
    });
  });
});
