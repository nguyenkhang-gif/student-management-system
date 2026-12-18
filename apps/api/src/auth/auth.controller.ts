import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { LoginDto } from './dto/login.dto';
import { AuthService } from './auth.service';
import { Public } from './decorators/public.decorator';
import { AllowPasswordChangePending } from './decorators/allow-password-change-pending.decorator';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CurrentUser } from './decorators/current-user.decorator';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { Roles } from './decorators/roles.decorator';

@Controller('auth')
export class AuthController {

    constructor(private readonly authService: AuthService) { }



    @HttpCode(200)
    @Roles(["ADMIN", "LECTURER","STUDENT"])
    @AllowPasswordChangePending()
    @Get('me')
    async check(@CurrentUser() user: any) {
        // Implement your login logic here

        return user;
    }

    @Public()
    @HttpCode(200)
    @Post('login')
    async login(@Body() body: LoginDto): Promise<{ accessToken: string; refreshToken: string }> {
        // Implement your login logic here
        const result = await this.authService.login(body);

        return result;
    }

    @Roles(['ADMIN', 'LECTURER', 'STUDENT'])
    @AllowPasswordChangePending()
    @HttpCode(204)
    @Post('change-password')
    async changePassword(@CurrentUser() user: { sub: string }, @Body() body: ChangePasswordDto) {
        // Implement your login logic here
        await this.authService.changePassword(body, user.sub);
    }

    @Public()
    @HttpCode(200)
    @Post('refresh')
    async refresh(@Body() body: RefreshTokenDto) {
        return await this.authService.refresh(body.refreshToken)
    }

    @Public()
    @HttpCode(204)
    @Post('logout')
    async logout(@Body() body: RefreshTokenDto) {
        return await this.authService.logout(body.refreshToken)
    }


}
