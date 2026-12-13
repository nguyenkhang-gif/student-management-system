import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
    constructor(private readonly healthService: HealthService) { }

    @Get()
    async checkDatabaseConnection(): Promise<{ status: string }> {
        return this.healthService.checkDatabaseConnection();
    }
}
