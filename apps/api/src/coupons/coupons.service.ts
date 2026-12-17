import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { eq, inArray } from 'drizzle-orm';
import { DB, Database, Tx } from '../db/db.module';
import { coupons, products } from '../db/schema';

type Coupon = typeof coupons.$inferSelect;

/** Kuponni tekshiradi va chegirma summasini qaytaradi. Chegirma hech qachon buyurtma summasidan oshmaydi. */
export function evaluateCoupon(c: Coupon | undefined, subtotal: number, now = new Date()): number {
  if (!c || !c.isActive) throw new BadRequestException({ code: 'COUPON_INVALID' });
  if (c.expiresAt && c.expiresAt < now) throw new BadRequestException({ code: 'COUPON_EXPIRED' });
  if (c.maxUses !== null && c.usedCount >= c.maxUses) throw new BadRequestException({ code: 'COUPON_EXHAUSTED' });
  if (subtotal < c.minOrder) throw new BadRequestException({ code: 'COUPON_MIN_ORDER', minOrder: c.minOrder });
  const raw = c.type === 'percent' ? Math.floor((subtotal * c.value) / 100) : c.value;
  return Math.min(raw, subtotal);
}

export const normalizeCode = (code: string) => code.trim().toUpperCase();

@Injectable()
export class CouponsService {
  constructor(@Inject(DB) private readonly db: Database) {}

  /** Checkout'da "Qo'llash" tugmasi uchun. Summani mijozdan olmaymiz: mahsulot narxidan o'zimiz hisoblaymiz. */
  async preview(code: string, items: { productId: string; quantity: number }[]) {
    const ids = [...new Set(items.map((i) => i.productId))];
    const rows = await this.db.select({ id: products.id, price: products.price, isActive: products.isActive }).from(products).where(inArray(products.id, ids));
    const price = new Map(rows.filter((r) => r.isActive).map((r) => [r.id, r.price]));
    if (price.size !== ids.length) throw new BadRequestException({ code: 'PRODUCT_NOT_FOUND' });
    const subtotal = items.reduce((s, i) => s + price.get(i.productId)! * i.quantity, 0);
    const [c] = await this.db.select().from(coupons).where(eq(coupons.code, normalizeCode(code))).limit(1);
    return { code: normalizeCode(code), subtotal, discount: evaluateCoupon(c, subtotal) };
  }

  /** Buyurtma tranzaksiyasi ichida: qatorni qulflaydi, tekshiradi, ishlatilgan sonini oshiradi. */
  async applyInTx(tx: Tx, code: string, subtotal: number) {
    const [c] = await tx.select().from(coupons).where(eq(coupons.code, normalizeCode(code))).for('update');
    const discount = evaluateCoupon(c, subtotal);
    await tx.update(coupons).set({ usedCount: c.usedCount + 1 }).where(eq(coupons.id, c.id));
    return { code: c.code, discount };
  }
}
