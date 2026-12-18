import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsNumber, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
export class CreateCourseDto {
    @Transform(({ value }: { value: unknown }) =>
        typeof value === 'string' ? value.trim().toUpperCase() : value,
    )
    @IsString()
    @Matches(/^[A-Z0-9-]{2,20}$/)
    code!: string;

    @Transform(({ value }: { value: unknown }) =>
        typeof value === 'string' ? value.trim() : value,
    )
    @MaxLength(200)
    @IsString()
    @IsNotEmpty()
    name!: string

    @IsInt()
    @Min(1)
    @Max(10)
    credits!: number;
}
