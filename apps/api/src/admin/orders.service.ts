import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, ilike, or, sql, SQL } from 'drizzle-orm';
import { DB, Database } from '../db/db.module';
import { orderEvents, orderItems, orders, products } from '../db/schema';
import { OrderStatus } from '../orders/order.entity';
import { OrdersService } from '../orders/orders.service';
import { AuditService } from './audit.service';
import { OrdersQueryDto } from './dto/admin.dto';
import { Permission, ROLE_PERMISSIONS } from './permissions';
import type { Staff } from './staff.guard';

const FLOW: OrderStatus[] = ['PLACED', 'CONFIRMED', 'PREPARING', 'HANDED_TO_COURIER', 'ON_THE_WAY', 'DELIVERED'];
const COURIER_STATUSES: OrderStatus[] = ['ON_THE_WAY', 'DELIVERED'];
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** Holat faqat bir pog'ona oldinga yuradi; bekor qilish yetkazilmagan har qanday buyurtmada mumkin */
export function canTransition(from: OrderStatus, to: OrderStatus) {
  if (to === 'CANCELLED') return from !== 'DELIVERED' && from !== 'CANCELLED';
  const i = FLOW.indexOf(from);
  return i >= 0 && FLOW[i + 1] === to;
}

@Injectable()
export class AdminOrdersService {
  constructor(@Inject(DB) private readonly db: Database, private readonly orders: OrdersService, private readonly audit: AuditService) {}

  async list(q: OrdersQueryDto) {
    const { page = 1, limit = 15 } = q;
    const where: (SQL | undefined)[] = [];
    if (q.status) where.push(eq(orders.status, q.status));
    if (q.userId && /^[0-9a-f-]{36}$/i.test(q.userId)) where.push(eq(orders.userId, q.userId));
    if (q.q?.trim()) {
      const like = `%${escapeLike(q.q.trim())}%`;
      where.push(or(ilike(orders.id, like), ilike(orders.phone, like), ilike(orders.customerName, like)));
    }
    const cond = and(...where);
    const [rows, [{ total }]] = await Promise.all([
      this.db
        .select({
          id: orders.id, status: orders.status, customerName: orders.customerName, phone: orders.phone, region: sql<string>`${orders.regionName}->>'uz'`,
          total: orders.total, createdAt: orders.createdAt, method: orders.method,
          // Ichki so'rovda ustunlar aniq jadval nomi bilan yoziladi (aks holda 'id' noaniq bo'lib qoladi)
          itemsCount: sql<number>`(select coalesce(sum(oi.quantity), 0)::int from order_items oi where oi.order_id = orders.id)`,
        })
        .from(orders).where(cond).orderBy(desc(orders.createdAt)).limit(limit).offset((page - 1) * limit),
      this.db.select({ total: sql<number>`count(*)::int` }).from(orders).where(cond),
    ]);
    return { items: rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })), total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
  }

  get(id: string) {
    return this.orders.getFull(id);
  }

  /** Holatni o'zgartirish. Bekor qilinsa, mahsulotlar omborga qaytariladi. Hammasi bitta tranzaksiyada. */
  async changeStatus(id: string, to: OrderStatus, staff: Staff) {
    const perms: Permission[] = ROLE_PERMISSIONS[staff.role];
    const courierOnly = !perms.includes('orders:write');
    if (courierOnly && !COURIER_STATUSES.includes(to)) throw new ForbiddenException({ code: 'FORBIDDEN' });

    await this.db.transaction(async (tx) => {
      const [order] = await tx.select().from(orders).where(eq(orders.id, id)).for('update'); // ikki xodim bir vaqtda o'zgartirmasin
      if (!order) throw new NotFoundException({ code: 'ORDER_NOT_FOUND' });
      if (!canTransition(order.status, to)) throw new ConflictException({ code: 'INVALID_TRANSITION', from: order.status, to });

      if (to === 'CANCELLED') {
        const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, id));
        for (const i of items) await tx.update(products).set({ stock: sql`${products.stock} + ${i.quantity}` }).where(eq(products.id, i.productId));
      }
      await tx.update(orders).set({ status: to }).where(eq(orders.id, id));
      await tx.insert(orderEvents).values({ orderId: id, status: to });
      await this.audit.log(staff, 'order.status', 'order', id, { from: order.status, to });
    });
    return this.orders.getFull(id);
  }
}
