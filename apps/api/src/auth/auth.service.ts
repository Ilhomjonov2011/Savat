import { ConflictException, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { hash, verify } from '@node-rs/argon2';
import { and, eq, isNull, ne } from 'drizzle-orm';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { ARGON } from './argon';
import { DB, Database } from '../db/db.module';
import { pgCode, UNIQUE_VIOLATION } from '../db/pg-error';
import { sessions, users } from '../db/schema';
import { PublicUser, REFRESH_TTL_MS, Role } from './auth.types';
import { LoginDto, RegisterDto } from './dto/auth.dto';

const REFRESH_RACE_MS = 10_000;
const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

type UserRow = typeof users.$inferSelect;
export const toPublicUser = (u: UserRow): PublicUser => ({ id: u.id, name: u.name, phone: u.phone, email: u.email, role: u.role as Role, createdAt: u.createdAt.toISOString() });

@Injectable()
export class AuthService {
  // Foydalanuvchi topilmaganda ham xuddi shuncha vaqt sarflash uchun (login orqali telefon raqamlarni aniqlab bo'lmasin)
  private dummyHash?: Promise<string>;

  constructor(@Inject(DB) private readonly db: Database, private readonly jwt: JwtService) {}

  async register(dto: RegisterDto, userAgent?: string) {
    const passwordHash = await hash(dto.password, ARGON);
    try {
      const [user] = await this.db.insert(users).values({ name: dto.name.trim(), phone: dto.phone, email: dto.email?.toLowerCase() || null, passwordHash }).returning();
      return this.startSession(user, userAgent);
    } catch (e) {
      // unique constraint (phone yoki email)
      if (pgCode(e) === UNIQUE_VIOLATION) throw new ConflictException({ code: 'ACCOUNT_EXISTS' });
      throw e;
    }
  }

  async login(dto: LoginDto, userAgent?: string) {
    const [user] = await this.db.select().from(users).where(eq(users.phone, dto.phone)).limit(1);
    this.dummyHash ??= hash('dummy-password-for-timing', ARGON);
    const ok = await verify(user?.passwordHash ?? (await this.dummyHash), dto.password).catch(() => false);
    if (!user || !ok) throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS' });
    return this.startSession(user, userAgent);
  }

  /** Refresh token rotatsiyasi: har safar yangi token beriladi, eskisi bekor qilinadi. */
  async refresh(rawToken: string | undefined, userAgent?: string) {
    if (!rawToken) throw new UnauthorizedException({ code: 'NO_SESSION' });
    const [session] = await this.db.select().from(sessions).where(eq(sessions.tokenHash, sha256(rawToken))).limit(1);
    if (!session) throw new UnauthorizedException({ code: 'NO_SESSION' });

    if (session.revokedAt) {
      // Ikki oyna (yoki ikki so'rov) bir vaqtda yangilasa, ikkinchisi ko'pi bilan bir necha soniya kechikadi: bu o'g'irlik emas, poyga.
      // Brauzerda cookie allaqachon yangi token bilan almashgan, shuning uchun mijoz bir ozdan keyin qayta urinadi.
      if (Date.now() - session.revokedAt.getTime() < REFRESH_RACE_MS) throw new UnauthorizedException({ code: 'REFRESH_RACE' });
      // Bekor qilingan token qayta ishlatildi: u o'g'irlangan bo'lishi mumkin. Butun zanjirni o'chiramiz.
      await this.db.update(sessions).set({ revokedAt: new Date() }).where(and(eq(sessions.family, session.family), isNull(sessions.revokedAt)));
      throw new UnauthorizedException({ code: 'SESSION_REUSED' });
    }
    if (session.expiresAt < new Date()) throw new UnauthorizedException({ code: 'SESSION_EXPIRED' });

    const [user] = await this.db.select().from(users).where(eq(users.id, session.userId)).limit(1);
    if (!user) throw new UnauthorizedException({ code: 'NO_SESSION' });

    await this.db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.id, session.id));
    return this.startSession(user, userAgent, session.family);
  }

  async logout(rawToken: string | undefined) {
    if (!rawToken) return;
    await this.db.update(sessions).set({ revokedAt: new Date() }).where(and(eq(sessions.tokenHash, sha256(rawToken)), isNull(sessions.revokedAt)));
  }

  /** Parol o'zgarganda joriy sessiyadan boshqa hammasini yopamiz */
  async revokeOthers(userId: string, keepRawToken?: string) {
    const keep = keepRawToken ? sha256(keepRawToken) : undefined;
    const rows = await this.db.select().from(sessions).where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)));
    const ids = rows.filter((r) => r.tokenHash !== keep).map((r) => r.id);
    for (const id of ids) await this.db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.id, id));
  }

  async me(userId: string) {
    const [user] = await this.db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) throw new UnauthorizedException({ code: 'NO_SESSION' });
    return toPublicUser(user);
  }

  hashPassword(password: string) {
    return hash(password, ARGON);
  }
  verifyPassword(passwordHash: string, password: string) {
    return verify(passwordHash, password).catch(() => false);
  }

  private async startSession(user: UserRow, userAgent?: string, family: string = randomUUID()) {
    const refreshToken = randomBytes(48).toString('base64url');
    await this.db.insert(sessions).values({ userId: user.id, family, tokenHash: sha256(refreshToken), userAgent: userAgent?.slice(0, 250), expiresAt: new Date(Date.now() + REFRESH_TTL_MS) });
    const accessToken = await this.jwt.signAsync({ sub: user.id, role: user.role });
    return { user: toPublicUser(user), accessToken, refreshToken };
  }
}
