import { IsUUID } from "class-validator";


export class GetCourseWithId {
    @IsUUID()
    id!: string
}