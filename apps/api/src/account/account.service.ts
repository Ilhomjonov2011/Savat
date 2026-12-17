import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { and, desc, eq } from 'drizzle-orm';
import { AuthService, toPublicUser } from '../auth/auth.service';
import { DB, Database } from '../db/db.module';
import { FOREIGN_KEY_VIOLATION, pgCode, UNIQUE_VIOLATION } from '../db/pg-error';
import { addresses, favorites, products, users } from '../db/schema';
import { DeliveryService } from '../delivery/delivery.service';
import { toProduct } from '../products/products.service';
import { ChangePasswordDto, CreateAddressDto, UpdateProfileDto } from './dto/account.dto';

const MAX_ADDRESSES = 10;

@Injectable()
export class AccountService {
  constructor(@Inject(DB) private readonly db: Database, private readonly auth: AuthService, private readonly delivery: DeliveryService) {}

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    try {
      const [user] = await this.db.update(users).set({ ...(dto.name && { name: dto.name.trim() }), ...(dto.email !== undefined && { email: dto.email.toLowerCase() }), updatedAt: new Date() }).where(eq(users.id, userId)).returning();
      return toPublicUser(user);
    } catch (e) {
      if (pgCode(e) === UNIQUE_VIOLATION) throw new ConflictException({ code: 'EMAIL_TAKEN' });
      throw e;
    }
  }

  async changePassword(userId: string, dto: ChangePasswordDto, currentRefreshToken?: string) {
    const [user] = await this.db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user || !(await this.auth.verifyPassword(user.passwordHash, dto.current))) throw new UnauthorizedException({ code: 'WRONG_PASSWORD' });
    await this.db.update(users).set({ passwordHash: await this.auth.hashPassword(dto.next), updatedAt: new Date() }).where(eq(users.id, userId));
    await this.auth.revokeOthers(userId, currentRefreshToken);
  }

  // ----- manzillar
  private async present(a: typeof addresses.$inferSelect) {
    // Admin keyinroq tumanni olib tashlagan bo'lishi mumkin: saqlangan manzil baribir ko'rinadi
    const q = await this.delivery.quote(a.regionId, a.districtId, 'standard', 0).catch(() => null);
    return { id: a.id, label: a.label, regionId: a.regionId, districtId: a.districtId, street: a.street, regionName: q?.region.name ?? { uz: a.regionId, ru: a.regionId, en: a.regionId }, districtName: q?.district.name ?? a.districtId };
  }

  async listAddresses(userId: string) {
    const rows = await this.db.select().from(addresses).where(eq(addresses.userId, userId)).orderBy(desc(addresses.createdAt));
    return Promise.all(rows.map((a) => this.present(a)));
  }

  async addAddress(userId: string, dto: CreateAddressDto) {
    await this.delivery.quote(dto.regionId, dto.districtId, 'standard', 0); // noto'g'ri viloyat/tuman bo'lsa 400
    const existing = await this.db.select({ id: addresses.id }).from(addresses).where(eq(addresses.userId, userId));
    if (existing.length >= MAX_ADDRESSES) throw new BadRequestException({ code: 'TOO_MANY_ADDRESSES' });
    const [row] = await this.db.insert(addresses).values({ userId, label: dto.label.trim(), regionId: dto.regionId, districtId: dto.districtId, street: dto.street.trim() }).returning();
    return this.present(row);
  }

  async removeAddress(userId: string, id: string) {
    // uuid formatiga mos kelmasa baza xato bermasligi uchun oldindan tekshiramiz
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new NotFoundException();
    const res = await this.db.delete(addresses).where(and(eq(addresses.id, id), eq(addresses.userId, userId))).returning({ id: addresses.id });
    if (!res.length) throw new NotFoundException();
  }

  // ----- sevimlilar
  async favoriteIds(userId: string) {
    const rows = await this.db.select({ id: favorites.productId }).from(favorites).where(eq(favorites.userId, userId));
    return { ids: rows.map((r) => r.id) };
  }

  async favoriteProducts(userId: string) {
    const rows = await this.db.select({ p: products }).from(favorites).innerJoin(products, eq(products.id, favorites.productId)).where(and(eq(favorites.userId, userId), eq(products.isActive, true))).orderBy(desc(favorites.createdAt));
    return rows.map((r) => toProduct(r.p));
  }

  async addFavorite(userId: string, productId: string) {
    try {
      await this.db.insert(favorites).values({ userId, productId }).onConflictDoNothing();
    } catch (e) {
      if (pgCode(e) === FOREIGN_KEY_VIOLATION) throw new NotFoundException('Mahsulot topilmadi');
      throw e;
    }
  }

  async removeFavorite(userId: string, productId: string) {
    await this.db.delete(favorites).where(and(eq(favorites.userId, userId), eq(favorites.productId, productId)));
  }
}
