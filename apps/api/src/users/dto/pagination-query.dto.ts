import { Transform } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

const toPositiveInt = (defaultValue: number) => ({ value }: { value: unknown }) => {
    if (value === undefined || value === null || value === '') {
        return defaultValue;
    }
    const parsed = Number(value);
    return Number.isNaN(parsed) ? defaultValue : Math.trunc(parsed);
};

export class PaginationQueryDto {
    @IsOptional()
    @Transform(toPositiveInt(1))
    @IsInt()
    @Min(1)
    page: number = 1;

    @IsOptional()
    @Transform(toPositiveInt(10))
    @IsInt()
    @Min(1)
    @Max(100)
    limit: number = 10;
}