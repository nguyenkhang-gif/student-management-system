import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from "@nestjs/common";
import type { Response } from 'express';



interface ErrorBody {
    statusCode: number;
    message: string;
    errors?: string[];
}


@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
    private readonly logger = new Logger(AllExceptionsFilter.name)

    catch(exception: unknown, host: ArgumentsHost) {
        const response = host.switchToHttp().getResponse<Response>();
        const body = this.toBody(exception)

        response.status(body.statusCode).json(body);
    }


    private toBody(exception: unknown): ErrorBody {
        if (!(exception instanceof HttpException)) {
            // Lỗi ngoài dự kiến: chi tiết chỉ nằm trong log, không gửi cho client
            this.logger.error(
                exception instanceof Error ? exception.stack : exception,
            );
            return {
                statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
                message: 'Internal server error',
            };
        }
        const statusCode = exception.getStatus();
        const detail = exception.getResponse();

        // ValidationPipe trả message là một mảng
        if (
            typeof detail === 'object' &&
            'message' in detail &&
            Array.isArray(detail.message)
        ) {
            return {
                statusCode,
                message: 'Validation failed',
                errors: detail.message as string[],
            };
        }

        return { statusCode, message: exception.message };
    }
}