import {
  ConflictException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { verify } from 'argon2';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UsersService } from './users.service';

describe('UsersService', () => {
  const findMany = jest.fn();
  const count = jest.fn();
  // client riêng của transaction
  const createUser = jest.fn();
  const createStudent = jest.fn();
  const createLecturer = jest.fn();
  const updateUser = jest.fn();
  const revokeTokens = jest.fn();
  let service: UsersService;

  const student: CreateUserDto = {
    email: 'SV01@Example.com',
    role: 'STUDENT',
    name: 'Nguyen Van A',
    code: 'SV01',
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    createUser.mockImplementation(({ data }: { data: object }) =>
      Promise.resolve({ id: 'user-1', ...data }),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: {
            user: { findMany, count },
            $transaction: (fn: (tx: unknown) => unknown) =>
              fn({
                user: { create: createUser, update: updateUser },
                student: { create: createStudent },
                lecturer: { create: createLecturer },
                refreshToken: { updateMany: revokeTokens },
              }),
          },
        },
      ],
    }).compile();

    service = module.get(UsersService);
  });

  describe('createUser', () => {
    it('tạo sinh viên với email viết thường và hồ sơ sinh viên', async () => {
      await service.createUser(student);

      expect(createUser).toHaveBeenCalledWith({
        data: expect.objectContaining({
          email: 'sv01@example.com',
          role: 'STUDENT',
        }),
      });
      expect(createStudent).toHaveBeenCalledWith({
        data: { name: 'Nguyen Van A', studentCode: 'SV01', userId: 'user-1' },
      });
      expect(createLecturer).not.toHaveBeenCalled();
    });

    it('tạo giảng viên với hồ sơ giảng viên', async () => {
      await service.createUser({ ...student, role: 'LECTURER', code: 'GV01' });

      expect(createLecturer).toHaveBeenCalledWith({
        data: { name: 'Nguyen Van A', lecturerCode: 'GV01', userId: 'user-1' },
      });
      expect(createStudent).not.toHaveBeenCalled();
    });

    it('chỉ lưu hash, trả mật khẩu tạm và không lộ hash', async () => {
      const result = await service.createUser(student);

      const { passwordHash } = createUser.mock.calls[0][0].data;
      expect(await verify(passwordHash, result.temporaryPassword)).toBe(true);
      expect(result).toEqual({
        id: 'user-1',
        email: 'sv01@example.com',
        role: 'STUDENT',
        temporaryPassword: expect.any(String),
      });
    });

    it.each([
      ['email', createUser],
      ['mã sinh viên', createStudent],
    ])('báo trùng khi %s đã tồn tại (P2002)', async (_name, create) => {
      create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
          code: 'P2002',
          clientVersion: 'test',
        }),
      );

      await expect(service.createUser(student)).rejects.toThrow(
        ConflictException,
      );
    });

    it('không biến lỗi database khác thành lỗi trùng', async () => {
      createUser.mockRejectedValue(new Error('db down'));

      await expect(service.createUser(student)).rejects.toThrow('db down');
    });
  });

  describe('listUser', () => {
    beforeEach(() => {
      findMany.mockResolvedValue([]);
      count.mockResolvedValue(0);
    });

    it('lấy đúng trang và tính đúng thông tin phân trang', async () => {
      const users = [{ id: 'user-11' }];
      findMany.mockResolvedValue(users);
      count.mockResolvedValue(22);

      const result = await service.listUser({ page: 2, limit: 10 });

      expect(findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 10, take: 10 }),
      );
      expect(result).toEqual({
        data: users,
        meta: {
          page: 2,
          limit: 10,
          total: 22,
          totalPages: 3,
          hasNextPage: true,
          hasPrevPage: true,
        },
      });
    });

    it('trang cuối thì không còn trang sau', async () => {
      count.mockResolvedValue(22);

      const { meta } = await service.listUser({ page: 3, limit: 10 });

      expect(meta.hasNextPage).toBe(false);
    });

    it('không có kết quả thì trả mảng rỗng và 0 trang', async () => {
      const result = await service.listUser({ page: 1, limit: 10 });

      expect(result.data).toEqual([]);
      expect(result.meta).toMatchObject({
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPrevPage: false,
      });
    });

    it('lọc theo vai trò, tìm theo tên và mã, đếm cùng điều kiện', async () => {
      await service.listUser({
        page: 1,
        limit: 10,
        role: 'STUDENT',
        search: 'sv',
      });

      const match = { contains: 'sv', mode: 'insensitive' };
      const where = {
        role: 'STUDENT',
        OR: [
          { student: { OR: [{ name: match }, { studentCode: match }] } },
          { lecturer: { OR: [{ name: match }, { lecturerCode: match }] } },
        ],
      };
      expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where }));
      expect(count).toHaveBeenCalledWith({ where });
    });

    it('không tìm kiếm thì không thêm điều kiện OR', async () => {
      await service.listUser({ page: 1, limit: 10, search: '' });

      expect(findMany.mock.calls[0][0].where.OR).toBeUndefined();
    });

    it('chỉ chọn các trường cần thiết, không lấy passwordHash', async () => {
      await service.listUser({ page: 1, limit: 10 });

      const { select } = findMany.mock.calls[0][0];
      expect(select).toMatchObject({ id: true, email: true });
      expect(select).not.toHaveProperty('passwordHash');
    });
  });

  describe('disabled', () => {
    it('khóa đúng tài khoản và thu hồi mọi refresh token của người đó', async () => {
      await service.disabled('user-1', true, 'admin-1');

      expect(updateUser).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { disabled: true },
      });
      expect(revokeTokens).toHaveBeenCalledWith({
        where: { userId: 'user-1', revokedAt: null },
        data: { revokedAt: expect.any(Date) },
      });
    });

    it('mở khóa tài khoản', async () => {
      await service.disabled('user-1', false, 'admin-1');

      expect(updateUser).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { disabled: false },
      });
    });

    it('không cho giáo vụ tự khóa chính mình', async () => {
      await expect(
        service.disabled('admin-1', true, 'admin-1'),
      ).rejects.toThrow(HttpException);
      expect(updateUser).not.toHaveBeenCalled();
      expect(revokeTokens).not.toHaveBeenCalled();
    });

    it('báo không tìm thấy khi user không tồn tại (P2025)', async () => {
      updateUser.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Record not found', {
          code: 'P2025',
          clientVersion: 'test',
        }),
      );

      await expect(
        service.disabled('user-1', true, 'admin-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('không biến lỗi database khác thành lỗi không tìm thấy', async () => {
      updateUser.mockRejectedValue(new Error('db down'));

      await expect(
        service.disabled('user-1', true, 'admin-1'),
      ).rejects.toThrow('db down');
    });
  });
});
