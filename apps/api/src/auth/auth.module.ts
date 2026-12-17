import { Global, Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { randomBytes } from 'node:crypto';
import { AuthController } from './auth.controller';
import { AuthGuard, OptionalAuthGuard, RolesGuard } from './auth.guard';
import { AuthService } from './auth.service';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        let secret = config.get<string>('JWT_ACCESS_SECRET');
        if (!secret || secret.length < 32) {
          if (process.env.NODE_ENV === 'production') throw new Error('JWT_ACCESS_SECRET kamida 32 belgidan iborat bo‘lishi shart.');
          secret = randomBytes(48).toString('hex');
          new Logger('Auth').warn('JWT_ACCESS_SECRET berilmagan: vaqtinchalik kalit ishlatilmoqda (qayta ishga tushganda tokenlar bekor bo‘ladi).');
        }
        return { secret, signOptions: { expiresIn: '15m' } };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, AuthGuard, OptionalAuthGuard, RolesGuard],
  exports: [AuthService, AuthGuard, OptionalAuthGuard, RolesGuard, JwtModule],
})
export class AuthModule {}
