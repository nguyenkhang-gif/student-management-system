import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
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
  const createMany = jest.fn();
  const deleteMany = jest.fn();
  const findEdges = jest.fn();
  const $executeRaw = jest.fn();
  let service: CoursesService;

  const input = { code: 'CS101', name: 'Nhập môn', credits: 3 };

  beforeEach(async () => {
    jest.resetAllMocks();
    findUnique.mockResolvedValue(null); // mặc định: chưa có môn nào trùng mã
    count.mockResolvedValue(0);
    findEdges.mockResolvedValue([]); // mặc định: chưa có cặp tiên quyết nào

    // Dùng chung một client giả trong và ngoài transaction,
    // nên đổi cách viết create mà kết quả không đổi thì test vẫn qua.
    const client = {
      course: { findUnique, findFirst, create, findMany, count, update },
      coursePrerequisite: { createMany, deleteMany, findMany: findEdges },
      $executeRaw,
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
        expect.objectContaining({ data: expect.objectContaining(input) }),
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

  describe('create kèm prerequisiteIds', () => {
    // Database giả: hai môn đang dùng, một môn ngừng dùng.
    const courses = [
      { id: 'cs101', code: 'CS101', active: true },
      { id: 'ma101', code: 'MA101', active: true },
      { id: 'cs199', code: 'CS199', active: false },
    ];
    type Query = { where?: { id?: { in?: string[] }; active?: boolean } };
    const search = ({ where }: Query = {}) =>
      courses.filter(
        (c) =>
          (!where?.id?.in || where.id.in.includes(c.id)) &&
          (where?.active === undefined || where.active === c.active),
      );

    // Chỉ có $transaction: lệnh nào gọi this.prismaService thay vì tx sẽ hỏng.
    const txOnly = () =>
      new CoursesService({
        $transaction: (fn: (tx: unknown) => unknown) =>
          fn({
            course: { create, count, findMany },
            coursePrerequisite: { createMany },
            $executeRaw,
          }),
      } as never);

    // Chấp nhận cả hai cách lưu: nested create hoặc coursePrerequisite.createMany.
    const savedIds = () => {
      const nested = create.mock.calls[0]?.[0].data.prerequisites;
      const rows =
        nested?.create ??
        nested?.createMany?.data ??
        createMany.mock.calls[0]?.[0].data ??
        [];
      return rows.map((r: { prerequisiteId: string }) => r.prerequisiteId);
    };

    beforeEach(() => {
      count.mockImplementation((q: Query) => Promise.resolve(search(q).length));
      findMany.mockImplementation((q: Query) => Promise.resolve(search(q)));
      create.mockResolvedValue({ id: 'new', ...input, active: true });
    });

    it.each([
      ['không gửi', {}],
      ['gửi []', { prerequisiteIds: [] }],
    ])('%s thì tạo môn không có tiên quyết', async (_name, extra) => {
      await service.create({ ...input, ...extra } as never);

      expect(create).toHaveBeenCalledTimes(1);
      expect(savedIds()).toEqual([]);
    });

    it('lưu đủ các môn tiên quyết đang dùng', async () => {
      await txOnly().create({
        ...input,
        prerequisiteIds: ['cs101', 'ma101'],
      } as never);

      expect(create).toHaveBeenCalledTimes(1);
      expect(savedIds()).toEqual(['cs101', 'ma101']);
    });

    // Mỗi danh sách có một id đúng, để bắt lỗi chỉ kiểm tra "có tìm thấy môn nào không".
    it.each([
      ['không tồn tại', ['cs101', 'missing']],
      ['đã ngừng dùng', ['cs101', 'cs199']],
    ])(
      'trả 400 và không tạo môn khi có tiên quyết %s',
      async (_name, prerequisiteIds) => {
        await expect(
          txOnly().create({ ...input, prerequisiteIds } as never),
        ).rejects.toThrow(BadRequestException);

        expect(create).not.toHaveBeenCalled();
      },
    );

    // Đọc trước khi lấy khóa thì môn có thể bị ngừng dùng ngay sau khi kiểm tra.
    it('lấy khóa trước khi kiểm tra môn tiên quyết', async () => {
      await txOnly().create({ ...input, prerequisiteIds: ['cs101'] } as never);

      expect(JSON.stringify($executeRaw.mock.calls[0])).toContain(
        'pg_advisory_xact_lock',
      );
      const firstRead = Math.min(
        ...count.mock.invocationCallOrder,
        ...findMany.mock.invocationCallOrder,
      );
      expect($executeRaw.mock.invocationCallOrder[0]).toBeLessThan(firstRead);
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

    describe('kèm prerequisiteIds', () => {
      // Database giả: cs201 → cs102 → cs101 (mũi tên là "cần"), cs199 ngừng dùng.
      const courses = [
        { id: 'cs101', active: true },
        { id: 'cs102', active: true },
        { id: 'cs201', active: true },
        { id: 'ma101', active: true },
        { id: 'cs199', active: false },
      ];
      const edges = [
        { courseId: 'cs102', prerequisiteId: 'cs101' },
        { courseId: 'cs201', prerequisiteId: 'cs102' },
      ];
      type Query = { where?: { id?: { in?: string[] }; active?: boolean } };
      const search = ({ where }: Query = {}) =>
        courses.filter(
          (c) =>
            (!where?.id?.in || where.id.in.includes(c.id)) &&
            (where?.active === undefined || where.active === c.active),
        );

      // Chỉ có $transaction: lệnh nào gọi this.prismaService thay vì tx sẽ hỏng.
      const patch = (id: string, data: object) =>
        new CoursesService({
          $transaction: (fn: (tx: unknown) => unknown) =>
            fn({
              course: { update, count, findMany },
              coursePrerequisite: {
                createMany,
                deleteMany,
                findMany: findEdges,
              },
              $executeRaw,
            }),
        } as never).update(id, data as never);

      // Chấp nhận cả hai cách lưu: viết lồng trong course.update,
      // hoặc gọi riêng coursePrerequisite.deleteMany và createMany.
      type Rows = { prerequisiteId: string }[];
      const nested = () =>
        dataSent().prerequisites as
          | {
              deleteMany?: object;
              create?: Rows;
              createMany?: { data: Rows };
            }
          | undefined;
      const oldPairsDeleted = () =>
        nested()?.deleteMany !== undefined || deleteMany.mock.calls.length > 0;
      const savedIds = () => {
        const calls = createMany.mock.calls as [{ data: Rows }][];
        const rows =
          nested()?.create ??
          nested()?.createMany?.data ??
          calls[0]?.[0].data ??
          [];
        return rows.map((r) => r.prerequisiteId);
      };

      beforeEach(() => {
        count.mockImplementation((q: Query) =>
          Promise.resolve(search(q).length),
        );
        findMany.mockImplementation((q: Query) => Promise.resolve(search(q)));
        findEdges.mockResolvedValue(edges);
        update.mockResolvedValue({});
      });

      // Coi "không gửi" như [] thì chỉ sửa tên cũng làm mất hết tiên quyết.
      it('không gửi thì giữ nguyên tiên quyết cũ', async () => {
        await patch('cs201', { name: 'Mới' });

        expect(update).toHaveBeenCalledTimes(1);
        expect(oldPairsDeleted()).toBe(false);
        expect(savedIds()).toEqual([]);
      });

      it('gửi [] thì xóa hết tiên quyết cũ', async () => {
        await patch('cs201', { prerequisiteIds: [] });

        expect(oldPairsDeleted()).toBe(true);
        expect(savedIds()).toEqual([]);
      });

      it('thay danh sách cũ bằng danh sách mới', async () => {
        await patch('cs201', { prerequisiteIds: ['cs101', 'ma101'] });

        expect(oldPairsDeleted()).toBe(true);
        expect(savedIds()).toEqual(['cs101', 'ma101']);
      });

      // Mỗi danh sách có một id đúng, để bắt lỗi chỉ kiểm tra "có tìm thấy môn nào không".
      it.each([
        ['không tồn tại', ['cs101', 'missing']],
        ['đã ngừng dùng', ['cs101', 'cs199']],
      ])(
        'trả 400 và không lưu khi có tiên quyết %s',
        async (_name, prerequisiteIds) => {
          await expect(patch('cs201', { prerequisiteIds })).rejects.toThrow(
            BadRequestException,
          );

          expect(update).not.toHaveBeenCalled();
          expect(deleteMany).not.toHaveBeenCalled();
        },
      );

      it.each([
        ['cần chính nó', 'cs101', ['cs101']],
        ['vòng hai môn', 'cs101', ['cs102']],
        ['vòng ba môn', 'cs101', ['ma101', 'cs201']],
      ])('trả 409 và không lưu khi %s', async (_name, id, prerequisiteIds) => {
        await expect(patch(id, { prerequisiteIds })).rejects.toThrow(
          ConflictException,
        );

        expect(update).not.toHaveBeenCalled();
        expect(deleteMany).not.toHaveBeenCalled();
      });

      // Đọc trước khi lấy khóa thì hai người sửa cùng lúc vẫn tạo được vòng.
      it('lấy khóa trước khi đọc môn và các cặp', async () => {
        await patch('cs201', { prerequisiteIds: ['cs101'] });

        expect(JSON.stringify($executeRaw.mock.calls[0])).toContain(
          'pg_advisory_xact_lock',
        );
        const firstRead = Math.min(
          ...count.mock.invocationCallOrder,
          ...findMany.mock.invocationCallOrder,
          ...findEdges.mock.invocationCallOrder,
        );
        expect($executeRaw.mock.invocationCallOrder[0]).toBeLessThan(firstRead);
      });
    });

    describe('kèm active', () => {
      // Mũi tên là "cần". CS199 và CS190 đang ngừng dùng.
      // CS201 → CS102 → CS101, CS199 → MA101, CS190 → CS199 và CS101
      const course = (code: string, active = true) => ({
        id: code.toLowerCase(),
        code,
        active,
      });
      const cs101 = course('CS101');
      const cs102 = course('CS102');
      const cs201 = course('CS201');
      const ma101 = course('MA101');
      const cs199 = course('CS199', false);
      const cs190 = course('CS190', false);
      const pair = (
        from: ReturnType<typeof course>,
        to: ReturnType<typeof course>,
      ) => ({
        courseId: from.id,
        prerequisiteId: to.id,
        course: from,
        prerequisiteCourse: to,
      });
      const pairs = [
        pair(cs102, cs101),
        pair(cs201, cs102),
        pair(cs199, ma101),
        pair(cs190, cs199),
        pair(cs190, cs101),
      ];

      // Database giả: hiểu các điều kiện where thường dùng trên bảng cặp.
      type PairQuery = {
        where?: {
          courseId?: string;
          prerequisiteId?: string;
          course?: { active?: boolean };
          prerequisiteCourse?: { active?: boolean };
        };
      };
      const matches = (wanted: unknown, actual: unknown) =>
        wanted === undefined || wanted === actual;
      const searchPairs = ({ where = {} }: PairQuery = {}) =>
        pairs.filter(
          (p) =>
            matches(where.courseId, p.courseId) &&
            matches(where.prerequisiteId, p.prerequisiteId) &&
            matches(where.course?.active, p.course.active) &&
            matches(
              where.prerequisiteCourse?.active,
              p.prerequisiteCourse.active,
            ),
        );

      const patch = (id: string, data: object) =>
        new CoursesService({
          $transaction: (fn: (tx: unknown) => unknown) =>
            fn({
              course: { update, count },
              coursePrerequisite: {
                createMany,
                deleteMany,
                findMany: findEdges,
              },
              $executeRaw,
            }),
        } as never).update(id, data as never);
      const errorOf = (id: string, data: object) =>
        patch(id, data).then(
          () => undefined,
          (error: Error) => error,
        );

      beforeEach(() => {
        findEdges.mockImplementation((q: PairQuery) =>
          Promise.resolve(searchPairs(q)),
        );
        update.mockResolvedValue({});
      });

      // Báo mã môn để giáo vụ biết phải xử lý môn nào trước.
      it('ngừng dùng: trả 409 kèm mã môn đang dùng cần nó', async () => {
        const error = await errorOf('cs102', { active: false });

        expect(error).toBeInstanceOf(ConflictException);
        expect(error?.message).toContain('CS201');
        expect(update).not.toHaveBeenCalled();
      });

      it.each([
        ['không môn nào cần nó', 'cs201'],
        ['chỉ có môn đã ngừng dùng cần nó', 'ma101'],
      ])('ngừng dùng được khi %s', async (_name, id) => {
        await patch(id, { active: false });

        expect(dataSent().active).toBe(false);
      });

      it('dùng lại: trả 409 kèm mã tiên quyết đã ngừng dùng', async () => {
        const error = await errorOf('cs190', { active: true });

        expect(error).toBeInstanceOf(ConflictException);
        expect(error?.message).toContain('CS199');
        expect(error?.message).not.toContain('CS101'); // CS101 đang dùng, không có lỗi
        expect(update).not.toHaveBeenCalled();
      });

      it('dùng lại được khi mọi tiên quyết đang dùng', async () => {
        await patch('cs199', { active: true });

        expect(dataSent().active).toBe(true);
      });

      // CS190 đang cần CS199 (ngừng dùng), nhưng danh sách mới bỏ CS199 ra.
      it('dùng lại kèm prerequisiteIds thì xét danh sách mới', async () => {
        count.mockResolvedValue(1);

        await patch('cs190', { active: true, prerequisiteIds: ['cs101'] });

        expect(dataSent().active).toBe(true);
      });

      // Viết if (!data.active) thì chỉ sửa tên cũng bị 409.
      it('không gửi active thì không kiểm tra và giữ nguyên', async () => {
        await patch('cs102', { name: 'Mới' });

        expect(update).toHaveBeenCalledTimes(1);
        expect(dataSent().active).toBeUndefined();
      });

      // Thiếu khóa thì người khác có thể chọn môn này làm tiên quyết ngay sau khi kiểm tra.
      it.each([
        ['ngừng dùng', 'cs201', false],
        ['dùng lại', 'cs199', true],
      ])('%s: lấy khóa trước khi đọc', async (_name, id, active) => {
        await patch(id, { active });

        expect($executeRaw).toHaveBeenCalled();
        expect(JSON.stringify($executeRaw.mock.calls[0])).toContain(
          'pg_advisory_xact_lock',
        );
        expect($executeRaw.mock.invocationCallOrder[0]).toBeLessThan(
          Math.min(...findEdges.mock.invocationCallOrder),
        );
      });
    });
  });
});
