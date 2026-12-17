import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { desc, eq, inArray, sql } from 'drizzle-orm';
import { randomInt } from 'node:crypto';
import { AuthUser } from '../auth/auth.types';
import { DB, Database } from '../db/db.module';
import { orderEvents, orderItems, orders, products } from '../db/schema';
import { CouponsService } from '../coupons/coupons.service';
import { DeliveryService } from '../delivery/delivery.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { Order } from './order.entity';

type FullRow = typeof orders.$inferSelect & { items: (typeof orderItems.$inferSelect)[]; events: (typeof orderEvents.$inferSelect)[] };

export const toOrder = (r: FullRow): Order => ({
  id: r.id,
  status: r.status,
  history: [...r.events].sort((a, b) => a.id - b.id).map((e) => ({ status: e.status, at: e.at.toISOString() })),
  customer: { name: r.customerName, phone: r.phone },
  delivery: { region: r.regionName, district: r.districtName, address: r.address, method: r.method, fee: r.fee, days: [r.daysMin, r.daysMax] },
  payment: { method: r.paymentMethod, status: 'pending' },
  items: r.items.map((i) => ({ productId: i.productId, name: i.name, image: i.image, price: i.price, quantity: i.quantity })),
  subtotal: r.subtotal,
  discount: r.discount,
  couponCode: r.couponCode ?? undefined,
  total: r.total,
  comment: r.comment ?? undefined,
  createdAt: r.createdAt.toISOString(),
});

@Injectable()
export class OrdersService {
  constructor(@Inject(DB) private readonly db: Database, private readonly delivery: DeliveryService, private readonly coupons: CouponsService) {}

  /**
   * Buyurtma bitta tranzaksiyada yaratiladi. Mahsulot qatorlari FOR UPDATE bilan qulflanadi:
   * ikki kishi bir vaqtda oxirgi donani sotib ololmaydi.
   */
  async create(dto: CreateOrderDto, user?: AuthUser): Promise<Order> {
    const wanted = new Map<string, number>();
    dto.items.forEach((i) => wanted.set(i.productId, (wanted.get(i.productId) ?? 0) + i.quantity));
    const ids = [...wanted.keys()].sort(); // bir xil tartibda qulflash: deadlock bo'lmasligi uchun

    const orderId = await this.db.transaction(async (tx) => {
      const rows = await tx.select().from(products).where(inArray(products.id, ids)).orderBy(products.id).for('update');
      if (rows.length !== ids.length || rows.some((r) => !r.isActive)) throw new NotFoundException({ code: 'PRODUCT_NOT_FOUND' });

      for (const p of rows) {
        const qty = wanted.get(p.id)!;
        if (p.stock < qty) throw new ConflictException({ code: 'OUT_OF_STOCK', productId: p.id, available: p.stock });
      }

      // Narx va yetkazish haqi serverda hisoblanadi: frontend yuborgan summaga ishonilmaydi
      const subtotal = rows.reduce((sum, p) => sum + p.price * wanted.get(p.id)!, 0);
      // Kupon bo'lsa: qatorni qulflab tekshiramiz va ishlatilgan sonini oshiramiz (xato bo'lsa buyurtma YARATILMAYDI)
      const applied = dto.couponCode ? await this.coupons.applyInTx(tx, dto.couponCode, subtotal) : null;
      const discount = applied?.discount ?? 0;
      const quote = await this.delivery.quote(dto.regionId, dto.districtId, dto.method, subtotal - discount);

      let id = `SV-${randomInt(10_000_000, 99_999_999)}`;
      while ((await tx.select({ id: orders.id }).from(orders).where(eq(orders.id, id)).limit(1)).length) id = `SV-${randomInt(10_000_000, 99_999_999)}`;

      for (const p of rows) await tx.update(products).set({ stock: sql`${products.stock} - ${wanted.get(p.id)!}` }).where(eq(products.id, p.id));

      await tx.insert(orders).values({
        id, userId: user?.id ?? null, customerName: dto.customerName.trim(), phone: dto.phone,
        regionId: quote.region.id, regionName: quote.region.name, districtName: quote.district.name, address: dto.address.trim(),
        method: dto.method, fee: quote.fee, daysMin: quote.days[0], daysMax: quote.days[1], paymentMethod: 'cash',
        subtotal, discount, couponCode: applied?.code ?? null, total: subtotal - discount + quote.fee, comment: dto.comment?.trim() || null,
      });
      await tx.insert(orderItems).values(rows.map((p) => ({ orderId: id, productId: p.id, name: { uz: p.nameUz, ru: p.nameRu, en: p.nameEn }, image: p.image, price: p.price, quantity: wanted.get(p.id)! })));
      await tx.insert(orderEvents).values({ orderId: id, status: 'PLACED' });
      return id;
    });

    return this.getFull(orderId);
  }

  async getFull(id: string): Promise<Order> {
    const row = await this.db.query.orders.findFirst({ where: eq(orders.id, id), with: { items: true, events: true } });
    if (!row) throw new NotFoundException({ code: 'ORDER_NOT_FOUND' });
    return toOrder(row);
  }

  /** Egasi (token) yoki telefon raqami mos kelsa ko'rsatadi. Aks holda ham "topilmadi" deydi: raqamlarni terib chiqishning oldini oladi. */
  async track(id: string, phone: string | undefined, user?: AuthUser): Promise<Order> {
    const row = await this.db.query.orders.findFirst({ where: eq(orders.id, id), with: { items: true, events: true } });
    const allowed = row && ((user && row.userId === user.id) || (phone && row.phone === phone));
    if (!row || !allowed) throw new NotFoundException({ code: 'ORDER_NOT_FOUND' });
    return toOrder(row);
  }

  async listForUser(userId: string): Promise<Order[]> {
    const rows = await this.db.query.orders.findMany({ where: eq(orders.userId, userId), with: { items: true, events: true }, orderBy: desc(orders.createdAt), limit: 100 });
    return rows.map(toOrder);
  }
}
