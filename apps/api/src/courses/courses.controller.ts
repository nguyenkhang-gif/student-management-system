import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { CoursesService } from './courses.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { CreateCourseDto } from './dto/create-course.dto';
import { ListCoursesQueryDto } from './dto/list-course.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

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
  @Roles(["ADMIN", "LECTURER","STUDENT"])
  @Get()
  async get(@Query() query: ListCoursesQueryDto, @CurrentUser() user) {
    return await this.coursesService.list(query, user)
  }
}
