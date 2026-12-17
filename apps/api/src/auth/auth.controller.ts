import { Body, Controller, Get, HttpCode, HttpException, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AuthGuard, CurrentUser } from './auth.guard';
import { AuthService } from './auth.service';
import { AuthUser, REFRESH_COOKIE, REFRESH_TTL_MS } from './auth.types';
import { LoginDto, RegisterDto } from './dto/auth.dto';

// Sinov uchun muhit o'zgaruvchisi bilan o'zgartiriladi (odatiy: 5 va 8)
const REGISTER_LIMIT = Number(process.env.REGISTER_RATE_LIMIT ?? 5);
const LOGIN_LIMIT = Number(process.env.LOGIN_RATE_LIMIT ?? 8);

const cookieOptions = () => ({
  httpOnly: true, // JavaScript o'qiy olmaydi (XSS'dan himoya)
  // HTTPS'da true. Faqat domensiz HTTP-test rejimida COOKIE_SECURE=false beriladi (aks holda brauzer cookie'ni qabul qilmaydi)
  secure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/api/auth',
  maxAge: REFRESH_TTL_MS,
});

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // Brute-force va spam hisoblarga qarshi qattiq limit
  @Throttle({ default: { limit: REGISTER_LIMIT, ttl: 60_000 } })
  @Post('register')
  async register(@Body() dto: RegisterDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const { user, accessToken, refreshToken } = await this.auth.register(dto, req.headers['user-agent']);
    res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions());
    return { user, accessToken };
  }

  @Throttle({ default: { limit: LOGIN_LIMIT, ttl: 60_000 } })
  @HttpCode(200)
  @Post('login')
  async login(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const { user, accessToken, refreshToken } = await this.auth.login(dto, req.headers['user-agent']);
    res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions());
    return { user, accessToken };
  }

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @Post('refresh')
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    try {
      const { user, accessToken, refreshToken } = await this.auth.refresh(req.cookies?.[REFRESH_COOKIE], req.headers['user-agent']);
      res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions());
      return { user, accessToken };
    } catch (e) {
      // REFRESH_RACE holatida cookie boshqa so'rov tomonidan yangilangan: uni o'chirmaymiz
      const code = e instanceof HttpException ? (e.getResponse() as { code?: string }).code : undefined;
      if (code !== 'REFRESH_RACE') res.clearCookie(REFRESH_COOKIE, { ...cookieOptions(), maxAge: undefined });
      throw e;
    }
  }

  @HttpCode(204)
  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.cookies?.[REFRESH_COOKIE]);
    res.clearCookie(REFRESH_COOKIE, { ...cookieOptions(), maxAge: undefined });
  }

  @UseGuards(AuthGuard)
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }
}
