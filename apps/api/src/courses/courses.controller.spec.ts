import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { Reflector } from '@nestjs/core';
import { Roles } from '../auth/decorators/roles.decorator';
import { CoursesController } from './courses.controller';
import { CoursesService } from './courses.service';

// Gửi request thật qua ValidationPipe, chỉ giả lập service.
// Phân quyền không nằm ở đây, RoleGuard có test riêng.
describe('POST /courses', () => {
  const create = jest.fn();
  let app: INestApplication<App>;

  const valid = { code: 'CS101', name: 'Nhập môn', credits: 3 };
  const post = (body: object) =>
    request(app.getHttpServer()).post('/courses').send(body);

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [CoursesController],
      providers: [{ provide: CoursesService, useValue: { create } }],
    }).compile();

    app = module.createNestApplication();
    // giống main.ts
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidUnknownValues: true,
        transform: true,
      }),
    );
    await app.init();
  });

  beforeEach(() => create.mockReset().mockResolvedValue({ id: 'course-1' }));
  afterAll(() => app.close());

  it('trả 201 khi tạo thành công', async () => {
    await post(valid).expect(201);
  });

  it('cắt khoảng trắng và viết hoa mã môn', async () => {
    await post({ ...valid, code: ' cs101 ' });

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'CS101' }),
    );
  });

  it('cắt khoảng trắng ở tên nhưng giữ nguyên hoa thường', async () => {
    await post({ ...valid, name: '  Nhập môn  ' });

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Nhập môn' }),
    );
  });

  it('bỏ trường lạ client gửi thêm', async () => {
    await post({ ...valid, active: false });

    expect(create).toHaveBeenCalledWith(valid);
  });

  it.each([
    ['tín chỉ nhỏ nhất', { credits: 1 }],
    ['tín chỉ lớn nhất', { credits: 10 }],
    ['mã ngắn nhất, 2 ký tự', { code: 'CS' }],
    ['mã dài nhất, 20 ký tự', { code: 'A'.repeat(20) }],
    ['tên dài nhất, 200 ký tự', { name: 'a'.repeat(200) }],
  ])('nhận %s', async (_name, override) => {
    await post({ ...valid, ...override });

    expect(create).toHaveBeenCalled();
  });

  it.each([
    ['thiếu mã', { code: undefined }],
    ['mã là số', { code: 123 }],
    ['mã 1 ký tự', { code: 'C' }],
    ['mã 21 ký tự', { code: 'A'.repeat(21) }],
    ['mã có dấu hoặc ký tự lạ', { code: 'MÔN 1!' }],
    ['thiếu tên', { name: undefined }],
    ['tên rỗng', { name: '' }],
    ['tên chỉ có khoảng trắng', { name: '   ' }],
    ['tên 201 ký tự', { name: 'a'.repeat(201) }],
    ['thiếu tín chỉ', { credits: undefined }],
    ['tín chỉ 0', { credits: 0 }],
    ['tín chỉ 11', { credits: 11 }],
    ['tín chỉ lẻ', { credits: 1.5 }],
    ['tín chỉ là chuỗi', { credits: '3' }],
  ])('trả 400 khi %s', async (_name, override) => {
    await post({ ...valid, ...override }).expect(400);

    expect(create).not.toHaveBeenCalled();
  });

  describe('prerequisiteIds', () => {
    const a = '3f2b8c1e-5d4a-4c6b-9e7f-1a2b3c4d5e6f';
    const b = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

    it.each([
      ['hai môn', [a, b]],
      ['mảng rỗng', []],
    ])('chuyển %s xuống service', async (_name, prerequisiteIds) => {
      await post({ ...valid, prerequisiteIds }).expect(201);

      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({ prerequisiteIds }),
      );
    });

    it.each([
      ['null', null],
      ['không phải mảng', a],
      ['có id không phải UUID', [a, 'CS101']],
      ['có id bị lặp', [a, a]],
      ['có phần tử null', [a, null]],
    ])('trả 400 khi %s', async (_name, prerequisiteIds) => {
      await post({ ...valid, prerequisiteIds }).expect(400);

      expect(create).not.toHaveBeenCalled();
    });
  });
});

// Đọc nhãn @Roles trên từng route. RoleGuard đã có test riêng,
// ở đây chỉ kiểm tra route được gắn đúng vai trò.
describe('Quyền của /courses', () => {
  const rolesOf = (method: keyof CoursesController) =>
    new Reflector().get(Roles, CoursesController.prototype[method]);

  it('POST chỉ cho giáo vụ', () => {
    expect(rolesOf('createCourse')).toEqual(['ADMIN']);
  });

  it('GET cho cả ba vai trò', () => {
    expect(rolesOf('get')).toEqual(
      expect.arrayContaining(['ADMIN', 'LECTURER', 'STUDENT']),
    );
  });
});

describe('GET /courses', () => {
  const list = jest.fn();
  let app: INestApplication<App>;
  const user = { sub: 'user-1', role: 'STUDENT', mustChangePassword: false };

  const get = (query: string) =>
    request(app.getHttpServer()).get(`/courses${query}`);
  const querySent = () => list.mock.calls[0][0];

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [CoursesController],
      providers: [{ provide: CoursesService, useValue: { list } }],
    }).compile();

    app = module.createNestApplication();
    // Thay cho JwtAuthGuard: gắn sẵn người đang đăng nhập.
    app.use((req: { user?: object }, _res: unknown, next: () => void) => {
      req.user = user;
      next();
    });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidUnknownValues: true,
        transform: true,
      }),
    );
    await app.init();
  });

  beforeEach(() => list.mockReset().mockResolvedValue({ data: [], meta: {} }));
  afterAll(() => app.close());

  it('trả 200 và chuyển người đang đăng nhập xuống service', async () => {
    await get('').expect(200);

    expect(JSON.stringify(list.mock.calls[0][1])).toContain('STUDENT');
  });

  it.each([
    ['?active=true', true],
    ['?active=false', false],
  ])('%s được đổi thành boolean', async (query, expected) => {
    await get(query).expect(200);

    expect(querySent().active).toBe(expected);
  });

  it('không gửi active thì không tự đặt giá trị', async () => {
    await get('').expect(200);

    expect(querySent().active).toBeUndefined();
  });

  it.each([
    '?active=0',
    '?active=1',
    '?active=abc',
    '?active=TRUE',
    '?active=',
  ])('trả 400 khi %s', async (query) => {
    await get(query).expect(400);

    expect(list).not.toHaveBeenCalled();
  });

  it('cắt khoảng trắng ở từ khóa tìm kiếm', async () => {
    await get('?search=%20cs%20').expect(200);

    expect(querySent().search).toBe('cs');
  });

  it('page và limit mặc định là 1 và 10', async () => {
    await get('').expect(200);

    expect(querySent()).toMatchObject({ page: 1, limit: 10 });
  });

  it.each(['?limit=101', '?page=0'])('trả 400 khi %s', async (query) => {
    await get(query).expect(400);
  });
});

describe('GET /courses/:id', () => {
  const getWithId = jest.fn();
  let app: INestApplication<App>;
  const user = { sub: 'user-1', role: 'STUDENT', mustChangePassword: false };
  const id = '4824b612-d5bf-4027-8862-e5a3c82ec752';

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [CoursesController],
      providers: [{ provide: CoursesService, useValue: { getWithId } }],
    }).compile();

    app = module.createNestApplication();
    app.use((req: { user?: object }, _res: unknown, next: () => void) => {
      req.user = user;
      next();
    });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidUnknownValues: true,
        transform: true,
      }),
    );
    await app.init();
  });

  beforeEach(() => getWithId.mockReset().mockResolvedValue({ id }));
  afterAll(() => app.close());

  it('trả 200 và chuyển id cùng người đang đăng nhập xuống service', async () => {
    await request(app.getHttpServer()).get(`/courses/${id}`).expect(200);

    expect(getWithId.mock.calls[0][0]).toBe(id);
    expect(JSON.stringify(getWithId.mock.calls[0][1])).toContain('STUDENT');
  });

  it.each(['abc', '123', `${id}x`])(
    'trả 400 khi id sai định dạng: %s',
    async (badId) => {
      await request(app.getHttpServer()).get(`/courses/${badId}`).expect(400);

      expect(getWithId).not.toHaveBeenCalled();
    },
  );

  it('cho cả ba vai trò', () => {
    expect(
      new Reflector().get(Roles, CoursesController.prototype.getWithId),
    ).toEqual(expect.arrayContaining(['ADMIN', 'LECTURER', 'STUDENT']));
  });
});

describe('PATCH /courses/:id', () => {
  const update = jest.fn();
  let app: INestApplication<App>;
  const id = '4824b612-d5bf-4027-8862-e5a3c82ec752';

  const patch = (body: object, courseId = id) =>
    request(app.getHttpServer()).patch(`/courses/${courseId}`).send(body);
  const sent = () => update.mock.calls[0] as [string, Record<string, unknown>];

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [CoursesController],
      providers: [{ provide: CoursesService, useValue: { update } }],
    }).compile();

    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidUnknownValues: true,
        transform: true,
      }),
    );
    await app.init();
  });

  beforeEach(() => update.mockReset().mockResolvedValue({ id, code: 'CS101' }));
  afterAll(() => app.close());

  it('trả 200 kèm kết quả của service', async () => {
    const res = await patch({ name: 'Mới' }).expect(200);

    expect(res.body).toEqual({ id, code: 'CS101' });
  });

  it('chuyển id trên URL xuống service', async () => {
    await patch({ name: 'Mới' });

    expect(sent()[0]).toBe(id);
  });

  it.each([
    ['chỉ tên', { name: 'Mới' }],
    ['chỉ tín chỉ', { credits: 4 }],
    ['cả hai', { name: 'Mới', credits: 4 }],
  ])('nhận khi gửi %s', async (_name, body) => {
    await patch(body).expect(200);

    expect(sent()[1]).toMatchObject(body);
  });

  it('cắt khoảng trắng ở tên', async () => {
    await patch({ name: '  Mới  ' });

    expect(sent()[1]).toMatchObject({ name: 'Mới' });
  });

  it('bỏ code client gửi lên, mã không đổi', async () => {
    await patch({ name: 'Mới', code: 'HACK' }).expect(200);

    expect(sent()[1]).not.toHaveProperty('code');
  });

  it.each([
    ['tên null', { name: null }],
    ['tín chỉ null', { credits: null }],
    ['tên là số', { name: 123 }],
    ['tên rỗng', { name: '' }],
    ['tên chỉ có khoảng trắng', { name: '   ' }],
    ['tên 201 ký tự', { name: 'a'.repeat(201) }],
    ['tín chỉ 0', { credits: 0 }],
    ['tín chỉ 11', { credits: 11 }],
    ['tín chỉ lẻ', { credits: 1.5 }],
    ['tín chỉ là chuỗi', { credits: '3' }],
  ])('trả 400 khi %s', async (_name, body) => {
    await patch(body).expect(400);

    expect(update).not.toHaveBeenCalled();
  });

  describe('prerequisiteIds', () => {
    const a = '3f2b8c1e-5d4a-4c6b-9e7f-1a2b3c4d5e6f';
    const b = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

    it.each([
      ['hai môn', [a, b]],
      ['mảng rỗng', []],
    ])('chuyển %s xuống service', async (_name, prerequisiteIds) => {
      await patch({ prerequisiteIds }).expect(200);

      expect(sent()[1]).toMatchObject({ prerequisiteIds });
    });

    // Service phân biệt undefined (giữ nguyên) với [] (xóa hết).
    it('không gửi thì service nhận undefined', async () => {
      await patch({ name: 'Mới' }).expect(200);

      expect(sent()[1].prerequisiteIds).toBeUndefined();
    });

    it.each([
      ['null', null],
      ['không phải mảng', a],
      ['có id không phải UUID', [a, 'CS101']],
      ['có id bị lặp', [a, a]],
      ['có phần tử null', [a, null]],
    ])('trả 400 khi %s', async (_name, prerequisiteIds) => {
      await patch({ prerequisiteIds }).expect(400);

      expect(update).not.toHaveBeenCalled();
    });
  });

  it.each([true, false])('chuyển active = %s xuống service', async (active) => {
    await patch({ active }).expect(200);

    expect(sent()[1]).toMatchObject({ active });
  });

  it.each([
    ['null', null],
    ['chuỗi "false"', 'false'],
    ['số 0', 0],
  ])('trả 400 khi active là %s', async (_name, active) => {
    await patch({ active }).expect(400);

    expect(update).not.toHaveBeenCalled();
  });

  it('trả 400 khi id sai định dạng', async () => {
    await patch({ name: 'Mới' }, 'abc').expect(400);

    expect(update).not.toHaveBeenCalled();
  });

  it('chỉ cho giáo vụ', () => {
    expect(
      new Reflector().get(Roles, CoursesController.prototype.update),
    ).toEqual(['ADMIN']);
  });
});
