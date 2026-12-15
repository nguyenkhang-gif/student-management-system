import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { UsersService } from './users.service';
import { Role } from '../generated/prisma/enums';
import { Roles } from '../auth/decorators/roles.decorator';
import { CreateUserDto } from './dto/create-user.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { SetDisabledDto } from './dto/dto/set-disabled.dto';

@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) { }



    @HttpCode(200)
    @Roles(["ADMIN"])
    @Get()
    async get(@Query() query: ListUsersQueryDto) {
        return this.usersService.listUser(query)
    }

    @HttpCode(200)
    @Roles(["ADMIN"])
    @Post()
    async createUser(@Body() data: CreateUserDto) {
        return await this.usersService.createUser(data)
    }

    @HttpCode(204)
    @Roles(["ADMIN"])
    @Patch(':id/disabled')
    async disabled(@Param('id', ParseUUIDPipe) id: string, @Body() body: SetDisabledDto, @CurrentUser() user: { sub: string }) {
        await this.usersService.disabled(id, body.disabled, user.sub)
    }





    @HttpCode(200)
    @Roles(["ADMIN"])
    @Post(':id/reset-password')
    async resetPasswrod(@Param('id', ParseUUIDPipe) id: string) {
       return await this.usersService.resetPassword(id)
    }






}
