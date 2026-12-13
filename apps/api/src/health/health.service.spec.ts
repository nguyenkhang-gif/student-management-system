import { Test, TestingModule } from '@nestjs/testing';
import { HealthService } from './health.service';
import { PrismaService } from '../prisma/prisma.service';
import { ServiceUnavailableException } from '@nestjs/common/exceptions';

describe('HealthService', () => {
  let service: HealthService;
  let prismaMock: { $queryRaw: jest.Mock };

  beforeEach(async () => {
    prismaMock = {
      $queryRaw: jest.fn().mockResolvedValue([{ result: 1 }]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HealthService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile();

    service = module.get<HealthService>(HealthService);
  });

  it('trả về trạng thái ok khi query PostgreSQL thành công', async () => {
    prismaMock.$queryRaw.mockResolvedValueOnce([{ '?column?': 1 }]);

    const result = await service.checkDatabaseConnection();

    expect(result).toEqual({ status: 'OK' });
    expect(prismaMock.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it('ném ServiceUnavailableException (503) khi query PostgreSQL lỗi', async () => {
    prismaMock.$queryRaw.mockRejectedValueOnce(
      new Error(
        'Connection refused postgresql://postgres:secret@localhost:5432/app_dev',
      ),
    );

    await expect(service.checkDatabaseConnection()).rejects.toThrow(
      ServiceUnavailableException,
    );
    expect(prismaMock.$queryRaw).toHaveBeenCalledTimes(1);
  });
});
