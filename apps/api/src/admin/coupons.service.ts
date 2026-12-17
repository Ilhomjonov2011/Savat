import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { desc, eq } from 'drizzle-orm';
import { normalizeCode } from '../coupons/coupons.service';
import { DB, Database } from '../db/db.module';
import { FOREIGN_KEY_VIOLATION, pgCode, UNIQUE_VIOLATION } from '../db/pg-error';
import { coupons } from '../db/schema';
import { AuditService } from './audit.service';
import { CouponInputDto, UpdateCouponDto } from './dto/admin.dto';
import type { Staff } from './staff.guard';

const present = (c: typeof coupons.$inferSelect) => ({ id: c.id, code: c.code, type: c.type, value: c.value, minOrder: c.minOrder, maxUses: c.maxUses, usedCount: c.usedCount, expiresAt: c.expiresAt?.toISOString() ?? null, isActive: c.isActive, createdAt: c.createdAt.toISOString() });

@Injectable()
export class AdminCouponsService {
  constructor(@Inject(DB) private readonly db: Database, private readonly audit: AuditService) {}

  async list() {
    return (await this.db.select().from(coupons).orderBy(desc(coupons.createdAt))).map(present);
  }

  private check(type: string, value: number) {
    if (type === 'percent' && (value < 1 || value > 90)) throw new BadRequestException({ code: 'INVALID_PERCENT' });
  }

  async create(dto: CouponInputDto, staff: Staff) {
    this.check(dto.type, dto.value);
    try {
      const [c] = await this.db.insert(coupons).values({ code: normalizeCode(dto.code), type: dto.type, value: dto.value, minOrder: dto.minOrder, maxUses: dto.maxUses ?? null, expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null, isActive: dto.isActive }).returning();
      await this.audit.log(staff, 'coupon.create', 'coupon', c.code, { type: c.type, value: c.value });
      return present(c);
    } catch (e) {
      if (pgCode(e) === UNIQUE_VIOLATION) throw new ConflictException({ code: 'COUPON_EXISTS' });
      throw e;
    }
  }

  async update(id: number, dto: UpdateCouponDto, staff: Staff) {
    const [cur] = await this.db.select().from(coupons).where(eq(coupons.id, id)).limit(1);
    if (!cur) throw new NotFoundException({ code: 'COUPON_NOT_FOUND' });
    this.check(dto.type ?? cur.type, dto.value ?? cur.value);
    const set: Partial<typeof coupons.$inferInsert> = {};
    if (dto.type !== undefined) set.type = dto.type;
    if (dto.value !== undefined) set.value = dto.value;
    if (dto.minOrder !== undefined) set.minOrder = dto.minOrder;
    if (dto.maxUses !== undefined) set.maxUses = dto.maxUses;
    if (dto.expiresAt !== undefined) set.expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : null;
    if (dto.isActive !== undefined) set.isActive = dto.isActive;
    if (!Object.keys(set).length) return present(cur);
    const [c] = await this.db.update(coupons).set(set).where(eq(coupons.id, id)).returning();
    await this.audit.log(staff, 'coupon.update', 'coupon', c.code, { fields: Object.keys(dto) });
    return present(c);
  }

  async remove(id: number, staff: Staff) {
    const [cur] = await this.db.select().from(coupons).where(eq(coupons.id, id)).limit(1);
    if (!cur) throw new NotFoundException({ code: 'COUPON_NOT_FOUND' });
    if (cur.usedCount > 0) throw new ConflictException({ code: 'COUPON_USED' }); // tarix uchun: ishlatilgan kuponni faqat o'chirib qo'yish (faolsizlantirish) mumkin
    try {
      await this.db.delete(coupons).where(eq(coupons.id, id));
    } catch (e) {
      if (pgCode(e) === FOREIGN_KEY_VIOLATION) throw new ConflictException({ code: 'COUPON_USED' });
      throw e;
    }
    await this.audit.log(staff, 'coupon.delete', 'coupon', cur.code);
  }
}
