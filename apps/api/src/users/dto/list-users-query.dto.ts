import { IsEnum, IsOptional, IsString } from "class-validator";
import { PaginationQueryDto } from "./pagination-query.dto";
import { Role } from "../../generated/prisma/enums";
import { Transform } from "class-transformer";

export class ListUsersQueryDto extends PaginationQueryDto {
    @IsOptional()
    @IsEnum(Role)
    role?: Role;

    @IsOptional()
    @Transform(({ value }: { value: unknown }) =>
        typeof value === 'string' ? value.trim() : value,
    )
    @IsString()
    search?: string;
}