import { IsBoolean, IsOptional, IsString } from "class-validator";
import { PaginationQueryDto } from "../../users/dto/pagination-query.dto";
import { Transform } from "class-transformer";

export class ListCoursesQueryDto extends PaginationQueryDto {
    @IsOptional()
    @Transform(({ value }: { value: unknown }) => {
        if (value === 'true' || value === true) return true;
        if (value === 'false' || value === false) return false;
        return value; // giữ nguyên 0, "0", 1, "abc"... để @IsBoolean() đánh rớt -> 400
    })
    @IsBoolean({ message: 'active must be a boolean' })
    active!: boolean

    @IsBoolean()
    @IsOptional()
    name!: boolean



    @IsOptional()
    @Transform(({ value }: { value: unknown }) =>
        typeof value === 'string' ? value.trim() : value,
    )
    @IsString()
    search?: string;
}