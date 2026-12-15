import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Roles } from '../auth/decorators/roles.decorator';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController', () => {
  const endpoints = Object.getOwnPropertyNames(
    UsersController.prototype,
  ).filter((name) => name !== 'constructor') as (keyof UsersController)[];

  it.each(endpoints)('chỉ giáo vụ gọi được %s', (name) => {
    const roles = new Reflector().getAllAndOverride(Roles, [
      UsersController.prototype[name],
      UsersController,
    ]);

    expect(roles).toEqual(['ADMIN']);
  });

  describe('query của danh sách', () => {
    // Đúng class mà controller khai báo, để bắt lỗi trường bị whitelist xóa
    const [metatype] = Reflect.getMetadata(
      'design:paramtypes',
      UsersController.prototype,
      'get',
    );
    const pipe = new ValidationPipe({ whitelist: true, transform: true });
    const parse = (query: object) =>
      pipe.transform(query, { type: 'query', metatype });

    it('giữ lại bộ lọc, đổi số và cắt khoảng trắng', async () => {
      await expect(
        parse({ page: '2', limit: '5', role: 'STUDENT', search: ' sv ' }),
      ).resolves.toEqual({ page: 2, limit: 5, role: 'STUDENT', search: 'sv' });
    });

    it('không gửi gì thì lấy trang 1, 10 dòng', async () => {
      await expect(parse({})).resolves.toEqual({ page: 1, limit: 10 });
    });

    it.each([{ page: '0' }, { limit: '101' }, { role: 'BOSS' }])(
      'từ chối %j',
      async (query) => {
        await expect(parse(query)).rejects.toThrow(BadRequestException);
      },
    );
  });

  describe('khóa tài khoản', () => {
    it('truyền id cần khóa và id người đang gọi cho service', async () => {
      const disabled = jest.fn();
      const controller = new UsersController({
        disabled,
      } as unknown as UsersService);

      await controller.disabled(
        'user-1',
        { disabled: true },
        { sub: 'admin-1' },
      );

      expect(disabled).toHaveBeenCalledWith('user-1', true, 'admin-1');
    });

    it.each([{}, { disabled: 'yes' }])('từ chối body %j', async (body) => {
      const metatype = Reflect.getMetadata(
        'design:paramtypes',
        UsersController.prototype,
        'disabled',
      )[1];
      const pipe = new ValidationPipe({ whitelist: true, transform: true });

      await expect(
        pipe.transform(body, { type: 'body', metatype }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
