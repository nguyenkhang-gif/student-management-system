import {
    ArgumentsHost,
    BadRequestException,
    Logger,
    UnauthorizedException,
} from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
    const json = jest.fn();
    const status = jest.fn(() => ({ json }));
    const host = {
        switchToHttp: () => ({ getResponse: () => ({ status }) }),
    } as unknown as ArgumentsHost;
    const filter = new AllExceptionsFilter();

    beforeEach(() => {
        json.mockClear();
        status.mockClear();
    });

    it('giữ nguyên status và message của HttpException', () => {
        filter.catch(new UnauthorizedException('Invalid token'), host);

        expect(status).toHaveBeenCalledWith(401);
        expect(json).toHaveBeenCalledWith({
            statusCode: 401,
            message: 'Invalid token',
        });
    });

    it('đưa các lỗi validation vào errors', () => {
        filter.catch(new BadRequestException(['email must be an email']), host);

        expect(status).toHaveBeenCalledWith(400);
        expect(json).toHaveBeenCalledWith({
            statusCode: 400,
            message: 'Validation failed',
            errors: ['email must be an email'],
        });
    });

    it('giấu chi tiết lỗi ngoài dự kiến nhưng có ghi log', () => {
        const log = jest.spyOn(Logger.prototype, 'error').mockImplementation();

        filter.catch(new Error('secret db info'), host);

        expect(status).toHaveBeenCalledWith(500);
        expect(json).toHaveBeenCalledWith({
            statusCode: 500,
            message: 'Internal server error',
        });
        expect(log).toHaveBeenCalledWith(expect.stringContaining('secret db info'));
        log.mockRestore();
    });
});