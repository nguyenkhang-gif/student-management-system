import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { CoursesService } from './courses.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { CreateCourseDto } from './dto/create-course.dto';
import { ListCoursesQueryDto } from './dto/list-course.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { GetCourseWithId } from './dto/get-with-id.dto';
import { UpdateCourseDto } from './dto/update-with-id.dto';

@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) { }



  @HttpCode(201)
  @Roles(["ADMIN"])
  @Post()
  async createCourse(@Body() data: CreateCourseDto) {
    return await this.coursesService.create(data)
  }

  @HttpCode(200)
  @Roles(["ADMIN", "LECTURER", "STUDENT"])
  @Get()
  async get(@Query() query: ListCoursesQueryDto, @CurrentUser() user) {
    return await this.coursesService.list(query, user)
  }

  @HttpCode(200)
  @Roles(["ADMIN", "LECTURER", "STUDENT"])
  @Get(":id")
  async getWithId(@Param() { id }: GetCourseWithId, @CurrentUser() user) {
    console.log("mail")
    return await this.coursesService.getWithId(id, user)
  }

  @HttpCode(200)
  @Roles(["ADMIN"])
  @Patch(":id")
  async update(@Param() { id }: GetCourseWithId, @Body() data: UpdateCourseDto) {
    return this.coursesService.update(id, data)
  }

  @HttpCode(200)
  @Roles(["ADMIN"])
  @Post("")
  async updateWithId(@Param() { id }: GetCourseWithId, @Body() data: UpdateCourseDto) {
    return this.coursesService.update(id, data)
  }
}
