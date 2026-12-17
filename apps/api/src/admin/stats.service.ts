import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, gte, ne, sql } from 'drizzle-orm';
import { DB, Database } from '../db/db.module';
import { orderItems, orders, products, users } from '../db/schema';

const TZ = 'Asia/Tashkent';

@Injectable()
export class StatsService {
  constructor(@Inject(DB) private readonly db: Database) {}

  async dashboard(days = 30) {
    const since = new Date(Date.now() - days * 86_400_000);
    const live = ne(orders.status, 'CANCELLED'); // bekor qilingan buyurtmalar savdoga kirmaydi

    const [[totals], [cust], [prod], daily, top, regions, statuses] = await Promise.all([
      this.db.select({
        revenue: sql<number>`coalesce(sum(${orders.total}) filter (where ${orders.status} <> 'CANCELLED'), 0)::bigint::float8`,
        orders: sql<number>`count(*)::int`,
        pending: sql<number>`count(*) filter (where ${orders.status} in ('PLACED','CONFIRMED','PREPARING'))::int`,
        inDelivery: sql<number>`count(*) filter (where ${orders.status} in ('HANDED_TO_COURIER','ON_THE_WAY'))::int`,
      }).from(orders),
      this.db.select({ n: sql<number>`count(*)::int` }).from(users).where(eq(users.role, 'CUSTOMER')),
      this.db.select({ n: sql<number>`count(*) filter (where ${products.isActive})::int`, low: sql<number>`count(*) filter (where ${products.isActive} and ${products.stock} <= 5)::int` }).from(products),
      this.db.select({
        day: sql<string>`to_char(date_trunc('day', ${orders.createdAt} at time zone ${TZ}), 'YYYY-MM-DD')`,
        orders: sql<number>`count(*)::int`,
        revenue: sql<number>`coalesce(sum(${orders.total}) filter (where ${orders.status} <> 'CANCELLED'), 0)::bigint::float8`,
      }).from(orders).where(gte(orders.createdAt, since)).groupBy(sql`1`).orderBy(sql`1`),
      this.db.select({ id: products.id, name: products.nameUz, image: products.image, qty: sql<number>`sum(${orderItems.quantity})::int`, revenue: sql<number>`sum(${orderItems.price} * ${orderItems.quantity})::bigint::float8` })
        .from(orderItems).innerJoin(orders, eq(orders.id, orderItems.orderId)).innerJoin(products, eq(products.id, orderItems.productId)).where(live).groupBy(products.id).orderBy(desc(sql`sum(${orderItems.quantity})`)).limit(5),
      this.db.select({ region: sql<string>`${orders.regionName}->>'uz'`, orders: sql<number>`count(*)::int`, revenue: sql<number>`coalesce(sum(${orders.total}), 0)::bigint::float8` })
        .from(orders).where(live).groupBy(sql`1`).orderBy(desc(sql`count(*)`)).limit(8),
      this.db.select({ status: orders.status, count: sql<number>`count(*)::int` }).from(orders).groupBy(orders.status),
    ]);

    // Buyurtma bo'lmagan kunlarni 0 bilan to'ldiramiz (grafik uzluksiz chiqishi uchun)
    const map = new Map(daily.map((d) => [d.day, d]));
    const series = Array.from({ length: days }, (_, i) => {
      const d = new Date(Date.now() - (days - 1 - i) * 86_400_000);
      const key = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d); // YYYY-MM-DD
      const row = map.get(key);
      return { day: key, orders: row?.orders ?? 0, revenue: row?.revenue ?? 0 };
    });

    return {
      totals: { revenue: totals.revenue, orders: totals.orders, pending: totals.pending, inDelivery: totals.inDelivery, customers: cust.n, products: prod.n, lowStock: prod.low },
      daily: series,
      topProducts: top,
      regions,
      statuses,
    };
  }
}
