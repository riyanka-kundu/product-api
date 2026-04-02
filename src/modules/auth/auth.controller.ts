import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Version,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCookieAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { LoginUser } from '@/common/decorator/login-user.decorator';
import { Public } from '@/common/decorator/public.decorator';
import { AuthService } from '@/modules/auth/auth.service';
import { LoginDto } from '@/modules/auth/dto/login.dto';
import { RefreshTokenDto, RegisterDto } from '@/modules/auth/dto/register.dto';
import { User } from '@/modules/users/entities/user.entity';

@Controller('auth')
@ApiTags('Auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Version('1')
  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Public()
  @Post('login')
  @ApiOperation({ summary: 'Login a user' })
  @HttpCode(HttpStatus.OK)
  @Version('1')
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Get('logout')
  @ApiOperation({ summary: 'Logout a user' })
  @Version('1')
  @ApiBearerAuth()
  logout(@LoginUser() user: User) {
    return this.authService.logout(user);
  }

  @Public()
  @ApiOperation({ summary: 'Refresh a user access token' })
  @ApiCookieAuth('refreshToken')
  @Version('1')
  @Post('refresh')
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto);
  }
}
