import { Transform } from 'class-transformer';
import { ArrayUnique, IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsNumber, IsString, IsUUID, Matches, Max, MaxLength, Min, ValidateIf } from 'class-validator';
const ifSent = ValidateIf((_, value) => value !== undefined);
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

    @ValidateIf((_, value) => value !== undefined)
    @IsArray()
    @ArrayUnique()
    @IsUUID('4', { each: true })
    prerequisiteIds?: string[]

    @IsInt()
    @Min(1)
    @Max(10)
    credits!: number;
}
