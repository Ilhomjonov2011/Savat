import { CanActivate, createParamDecorator, ExecutionContext, ForbiddenException, Injectable, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { AuthUser, Role } from './auth.types';

export type AuthedRequest = Request & { user?: AuthUser };

function readUser(jwt: JwtService, req: AuthedRequest): AuthUser | null {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  try {
    const payload = jwt.verify<{ sub: string; role: Role }>(header.slice(7));
    return { id: payload.sub, role: payload.role };
  } catch {
    throw new UnauthorizedException({ code: 'INVALID_TOKEN' });
  }
}

/** Token majburiy */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}
  canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const user = readUser(this.jwt, req);
    if (!user) throw new UnauthorizedException({ code: 'UNAUTHORIZED' });
    req.user = user;
    return true;
  }
}

/** Token bo'lsa o'qiydi, bo'lmasa mehmon sifatida o'tkazadi (masalan, checkout) */
@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}
  canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    req.user = readUser(this.jwt, req) ?? undefined;
    return true;
  }
}

export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);

/** Admin panel (7-bosqich) uchun: @UseGuards(AuthGuard, RolesGuard) @Roles('ADMIN') */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  canActivate(ctx: ExecutionContext) {
    const roles = this.reflector.get<Role[]>('roles', ctx.getHandler());
    if (!roles?.length) return true;
    const user = ctx.switchToHttp().getRequest<AuthedRequest>().user;
    if (!user || !roles.includes(user.role)) throw new ForbiddenException({ code: 'FORBIDDEN' });
    return true;
  }
}

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<AuthedRequest>().user);
