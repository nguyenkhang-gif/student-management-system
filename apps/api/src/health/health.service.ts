import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class HealthService {
  constructor(private readonly prismaService: PrismaService) {}

  async checkDatabaseConnection(): Promise<{ status: string }> {
    try {
      await this.prismaService.$queryRaw`SELECT 1`;
      return { status: 'OK' };
    } catch {
      throw new ServiceUnavailableException(`Some services are unavailable`);
    }
  }
}
