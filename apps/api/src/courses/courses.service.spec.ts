import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CoursesService } from './courses.service';

describe('CoursesService', () => {
  const findUnique = jest.fn();
  const create = jest.fn();
  const findMany = jest.fn();
  const count = jest.fn();
  const findFirst = jest.fn();
  const update = jest.fn();
  let service: CoursesService;

  const input = { code: 'CS101', name: 'Nhập môn', credits: 3 };

  beforeEach(async () => {
    jest.resetAllMocks();
    findUnique.mockResolvedValue(null); // mặc định: chưa có môn nào trùng mã

    // Dùng chung một client giả trong và ngoài transaction,
    // nên đổi cách viết create mà kết quả không đổi thì test vẫn qua.
    const client = {
      course: { findUnique, findFirst, create, findMany, count, update },
    };
    const module = await Test.createTestingModule({
      providers: [
        CoursesService,
        {
          provide: PrismaService,
          useValue: {
            ...client,
            $transaction: (fn: (tx: unknown) => unknown) => fn(client),
          },
        },
      ],
    }).compile();

    service = module.get(CoursesService);
  });

  describe('create', () => {
    it('lưu đúng dữ liệu và trả về môn vừa tạo', async () => {
      const saved = { id: 'course-1', ...input, active: true };
      create.mockResolvedValue(saved);

      await expect(service.create(input)).resolves.toEqual(saved);
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({ data: input }),
      );
    });

    // Hai người tạo CS101 cùng lúc: cả hai đều tìm không thấy mã trùng,
    // người lưu sau bị database từ chối bằng P2002.
    it('báo trùng khi database trả P2002', async () => {
      create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
          code: 'P2002',
          clientVersion: 'test',
        }),
      );

      await expect(service.create(input)).rejects.toThrow(ConflictException);
    });

    it('không che lỗi khác thành lỗi trùng mã', async () => {
      const error = new Error('mất kết nối database');
      create.mockRejectedValue(error);

      await expect(service.create(input)).rejects.toBe(error);
    });
  });

  describe('list', () => {
    const page1 = { page: 1, limit: 10 };
    // Lấy where mà service gửi xuống database.
    const whereSent = () => findMany.mock.calls[0][0].where;

    beforeEach(() => {
      findMany.mockResolvedValue([]);
      count.mockResolvedValue(0);
    });

    it.each(['STUDENT', 'LECTURER'])(
      '%s chỉ thấy môn đang dùng, kể cả khi gửi active=false',
      async (role) => {
        await service.list(
          { ...page1, active: false } as never,
          { role } as never,
        );

        expect(whereSent()).toMatchObject({ active: true });
      },
    );

    it.each(['STUDENT', 'LECTURER'])(
      '%s không gửi active vẫn chỉ thấy môn đang dùng',
      async (role) => {
        await service.list(page1 as never, { role } as never);

        expect(whereSent()).toMatchObject({ active: true });
      },
    );

    it('ADMIN gửi active=false thì chỉ thấy môn ngừng dùng', async () => {
      await service.list(
        { ...page1, active: false } as never,
        { role: 'ADMIN' } as never,
      );

      expect(whereSent()).toMatchObject({ active: false });
    });

    it('tìm theo mã hoặc tên, không phân biệt hoa thường, và vẫn giữ lọc active', async () => {
      await service.list(
        { ...page1, search: 'cs' } as never,
        { role: 'STUDENT' } as never,
      );

      const match = { contains: 'cs', mode: 'insensitive' };
      expect(whereSent()).toEqual({
        active: true,
        OR: [{ code: match }, { name: match }],
      });
    });

    it('đếm tổng bằng đúng điều kiện đã dùng để lấy danh sách', async () => {
      await service.list(
        { ...page1, search: 'cs' } as never,
        { role: 'STUDENT' } as never,
      );

      expect(count).toHaveBeenCalledWith({ where: whereSent() });
    });

    it('xếp theo mã môn', async () => {
      await service.list(page1 as never, { role: 'ADMIN' } as never);

      expect(findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { code: 'asc' } }),
      );
    });

    it('phân trang và trả meta giống /users', async () => {
      findMany.mockResolvedValue([{ id: 'course-21' }]);
      count.mockResolvedValue(21);

      const result = await service.list(
        { page: 3, limit: 10 } as never,
        { role: 'ADMIN' } as never,
      );

      expect(findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 20, take: 10 }),
      );
      expect(result).toEqual({
        data: [{ id: 'course-21' }],
        meta: {
          page: 3,
          limit: 10,
          total: 21,
          totalPages: 3,
          hasNextPage: false,
          hasPrevPage: true,
        },
      });
    });
  });

  describe('getWithId', () => {
    // Dạng Prisma trả về khi select qua bảng nối CoursePrerequisite.
    const stored = (active: boolean) => ({
      id: 'cs102',
      code: 'CS102',
      name: 'Kỹ thuật lập trình',
      credits: 3,
      active,
      prerequisites: [
        {
          prerequisiteCourse: { id: 'cs101', code: 'CS101', name: 'Nhập môn' },
        },
      ],
      requiredBy: [
        { course: { id: 'cs201', code: 'CS201', name: 'Cấu trúc dữ liệu' } },
      ],
    });

    // Database giả: chỉ trả môn khi khớp id, và khớp active nếu service có lọc.
    const databaseHas = (course: ReturnType<typeof stored> | null) => {
      const find = ({ where }: { where: { id?: string; active?: boolean } }) =>
        Promise.resolve(
          course &&
            (where.id === undefined || where.id === course.id) &&
            (where.active === undefined || where.active === course.active)
            ? course
            : null,
        );
      findUnique.mockImplementation(find);
      findFirst.mockImplementation(find);
    };

    it('trả 404 khi không có môn', async () => {
      databaseHas(null);

      await expect(
        service.getWithId('cs102', { role: 'ADMIN' } as never),
      ).rejects.toThrow(NotFoundException);
    });

    it.each(['STUDENT', 'LECTURER'])(
      '%s xem môn ngừng dùng thì cũng nhận 404',
      async (role) => {
        databaseHas(stored(false));

        await expect(
          service.getWithId('cs102', { role } as never),
        ).rejects.toThrow(NotFoundException);
      },
    );

    it('ADMIN xem được môn ngừng dùng', async () => {
      databaseHas(stored(false));

      await expect(
        service.getWithId('cs102', { role: 'ADMIN' } as never),
      ).resolves.toMatchObject({ code: 'CS102', active: false });
    });

    it('STUDENT xem được môn đang dùng', async () => {
      databaseHas(stored(true));

      await expect(
        service.getWithId('cs102', { role: 'STUDENT' } as never),
      ).resolves.toMatchObject({ code: 'CS102' });
    });

    it('trả tiên quyết và môn cần nó dạng phẳng, đúng chiều', async () => {
      databaseHas(stored(true));

      const result = await service.getWithId('cs102', {
        role: 'ADMIN',
      } as never);

      expect(result.prerequisites).toEqual([
        { id: 'cs101', code: 'CS101', name: 'Nhập môn' },
      ]);
      expect(result.requiredBy).toEqual([
        { id: 'cs201', code: 'CS201', name: 'Cấu trúc dữ liệu' },
      ]);
    });
  });

  describe('update', () => {
    const notFound = () =>
      new Prisma.PrismaClientKnownRequestError('Record not found', {
        code: 'P2025',
        clientVersion: 'test',
      });
    const dataSent = () =>
      (update.mock.calls[0] as [{ data: Record<string, unknown> }])[0].data;

    it('sửa đúng môn và trả về môn sau khi sửa', async () => {
      const saved = { id: 'cs101', code: 'CS101', name: 'Mới', credits: 4 };
      update.mockResolvedValue(saved);

      await expect(
        service.update('cs101', { name: 'Mới', credits: 4 }),
      ).resolves.toEqual(saved);
      expect(update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'cs101' } }),
      );
      expect(dataSent()).toMatchObject({ name: 'Mới', credits: 4 });
    });

    it('chỉ gửi tên thì không đụng tới tín chỉ', async () => {
      update.mockResolvedValue({});

      await service.update('cs101', { name: 'Mới' } as never);

      // undefined thì Prisma bỏ qua, null thì Prisma ghi null
      expect(dataSent().credits).toBeUndefined();
    });

    it('không bao giờ sửa mã môn, kể cả khi lọt vào dữ liệu', async () => {
      update.mockResolvedValue({});

      await service.update('cs101', { name: 'Mới', code: 'HACK' } as never);

      expect(dataSent()).not.toHaveProperty('code');
    });

    it('trả 404 khi không có môn (P2025)', async () => {
      update.mockRejectedValue(notFound());

      await expect(
        service.update('cs101', { name: 'Mới' } as never),
      ).rejects.toThrow(NotFoundException);
    });

    it('không che lỗi khác thành 404', async () => {
      const error = new Error('mất kết nối database');
      update.mockRejectedValue(error);

      await expect(
        service.update('cs101', { name: 'Mới' } as never),
      ).rejects.toBe(error);
    });
  });
});
