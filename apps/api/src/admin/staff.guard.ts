import { CanActivate, createParamDecorator, ExecutionContext, ForbiddenException, Inject, Injectable, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { eq } from 'drizzle-orm';
import type { Request } from 'express';
import type { Role } from '../auth/auth.types';
import { DB, Database } from '../db/db.module';
import { users } from '../db/schema';
import { Permission, ROLE_PERMISSIONS } from './permissions';

export interface Staff { id: string; name: string; role: Role }
export type StaffRequest = Request & { staff?: Staff };

/** Handler uchun kerakli ruxsatlar: ularning BIRORTASI bo'lsa yetarli */
export const Permissions = (...p: Permission[]) => SetMetadata('permissions', p);

/**
 * Admin so'rovlari uchun yagona qo'riqchi:
 * 1) token tekshiriladi, 2) rol HAR SAFAR bazadan o'qiladi (xodim lavozimidan olib tashlansa, token eskirishini kutmaydi), 3) ruxsat tekshiriladi.
 */
@Injectable()
export class StaffGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly reflector: Reflector, @Inject(DB) private readonly db: Database) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<StaffRequest>();
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedException({ code: 'UNAUTHORIZED' });
    let sub: string;
    try {
      sub = this.jwt.verify<{ sub: string }>(header.slice(7)).sub;
    } catch {
      throw new UnauthorizedException({ code: 'INVALID_TOKEN' });
    }
    const [user] = await this.db.select({ id: users.id, name: users.name, role: users.role }).from(users).where(eq(users.id, sub)).limit(1);
    if (!user || user.role === 'CUSTOMER') throw new ForbiddenException({ code: 'NOT_STAFF' });

    const needed = this.reflector.get<Permission[]>('permissions', ctx.getHandler());
    const has = ROLE_PERMISSIONS[user.role as Role];
    if (needed?.length && !needed.some((p) => has.includes(p))) throw new ForbiddenException({ code: 'FORBIDDEN' });
    req.staff = { id: user.id, name: user.name, role: user.role as Role };
    return true;
  }
}

export const CurrentStaff = createParamDecorator((_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<StaffRequest>().staff!);
