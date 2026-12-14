
import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { hash } from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';

describe('AuthService', () => {
  const jwtService = new JwtService({ secret: 'test-secret' })
  const findUnique = jest.fn()
  const update = jest.fn()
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
    findUnique.mockReset();
    // create mock module for testing
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: JwtService, useValue: jwtService },
        { provide: PrismaService, useValue: { user: { findUnique } } },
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
      result.access_token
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

});
