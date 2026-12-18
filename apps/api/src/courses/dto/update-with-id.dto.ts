import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min, ValidateIf } from 'class-validator';
const ifSent = ValidateIf((_, value) => value !== undefined);



export class UpdateCourseDto {
    @ifSent
    @Transform(({ value }: { value: unknown }) =>
        typeof value === 'string' ? value.trim() : value,
    )
    @MaxLength(200)
    @IsString()
    @IsNotEmpty()  
    name!: string

    @ifSent
    @IsInt()
    @Min(1)
    @Max(10)
    credits!: number;
}