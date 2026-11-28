import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '../../common/decorators/throttle.decorator';
import type { Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthGuard } from '../../common/guards/auth.guard';
import type { AuthenticatedRequest, AuthUser } from '../../common/types/auth.types';
import { AuthService } from './auth.service';
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  TokenDto,
} from './dto/auth.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('verify-email')
  verifyEmail(@Body() dto: TokenDto) {
    return this.auth.verifyEmail(dto);
  }

  @Post('login')
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.auth.login(dto, response, request.ip, request.get('user-agent'));
  }

  @Post('forgot-password')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.auth.forgotPassword(dto);
  }

  @Post('reset-password')
  resetPassword(@Body() dto: ResetPasswordDto, @Res({ passthrough: true }) response: Response) {
    return this.auth.resetPassword(dto, response);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@CurrentUser() user: AuthUser, @Req() request: AuthenticatedRequest) {
    const cookies = request.cookies as Record<string, string>;
    return { user: this.auth.serializeUser(user), csrfToken: cookies.gieo_csrf };
  }

  @Post('logout')
  @UseGuards(AuthGuard)
  logout(@Req() request: AuthenticatedRequest, @Res({ passthrough: true }) response: Response) {
    return this.auth.logout(request.authSession.id, response);
  }

  @Get('sessions')
  @UseGuards(AuthGuard)
  sessions(@CurrentUser() user: AuthUser, @Req() request: AuthenticatedRequest) {
    return this.auth.sessions(user, request.authSession.id);
  }

  @Delete('sessions/:id')
  @UseGuards(AuthGuard)
  revokeSession(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.auth.revokeSession(user, id);
  }

  @Patch('password')
  @UseGuards(AuthGuard)
  changePassword(
    @CurrentUser() user: AuthUser,
    @Req() request: AuthenticatedRequest,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.auth.changePassword(user, request.authSession.id, dto);
  }
}
