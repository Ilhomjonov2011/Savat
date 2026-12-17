import { ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, sql } from 'drizzle-orm';
import { DB, Database, Tx } from '../db/db.module';
import { FOREIGN_KEY_VIOLATION, pgCode, UNIQUE_VIOLATION } from '../db/pg-error';
import { orderItems, orders, products, reviews, users } from '../db/schema';

/** "Jasurbek Ilhomjonov" -> "Jasurbek I." (to'liq ismni ommaga ko'rsatmaymiz) */
export const publicName = (full: string) => {
  const [first, ...rest] = full.trim().split(/\s+/);
  return rest.length ? `${first} ${rest[rest.length - 1][0]}.` : first;
};

@Injectable()
export class ReviewsService {
  constructor(@Inject(DB) private readonly db: Database) {}

  /** Mahsulot reytingi va sharhlar sonini ko'rinadigan sharhlardan qayta hisoblaydi */
  async recompute(productId: string, db: Database | Tx = this.db) {
    const [agg] = await db.select({ avg: sql<number>`coalesce(avg(${reviews.rating}), 0)::float8`, n: sql<number>`count(*)::int` }).from(reviews).where(and(eq(reviews.productId, productId), eq(reviews.status, 'visible')));
    await db.update(products).set({ rating: Math.round(agg.avg * 10) / 10, reviewsCount: agg.n }).where(eq(products.id, productId));
  }

  async list(productId: string, page = 1, limit = 10) {
    const cond = and(eq(reviews.productId, productId), eq(reviews.status, 'visible'));
    const [rows, dist] = await Promise.all([
      this.db.select({ id: reviews.id, rating: reviews.rating, text: reviews.text, createdAt: reviews.createdAt, name: users.name }).from(reviews).innerJoin(users, eq(users.id, reviews.userId)).where(cond).orderBy(desc(reviews.createdAt)).limit(limit).offset((page - 1) * limit),
      this.db.select({ rating: reviews.rating, n: sql<number>`count(*)::int` }).from(reviews).where(cond).groupBy(reviews.rating),
    ]);
    const counts = [1, 2, 3, 4, 5].map((r) => ({ rating: r, count: dist.find((d) => d.rating === r)?.n ?? 0 }));
    const total = counts.reduce((s, c) => s + c.count, 0);
    const average = total ? Math.round((counts.reduce((s, c) => s + c.rating * c.count, 0) / total) * 10) / 10 : 0;
    return { items: rows.map((r) => ({ id: r.id, rating: r.rating, text: r.text, author: publicName(r.name), createdAt: r.createdAt.toISOString() })), summary: { average, total, counts }, page, pages: Math.max(1, Math.ceil(total / limit)) };
  }

  /** Mijoz shu mahsulotni olganmi (yetkazib berilgan buyurtma) va sharh yozganmi? */
  async mine(productId: string, userId: string) {
    const [bought] = await this.db.select({ id: orders.id }).from(orders).innerJoin(orderItems, eq(orderItems.orderId, orders.id)).where(and(eq(orders.userId, userId), eq(orders.status, 'DELIVERED'), eq(orderItems.productId, productId))).limit(1);
    const [review] = await this.db.select().from(reviews).where(and(eq(reviews.userId, userId), eq(reviews.productId, productId))).limit(1);
    return { canReview: !!bought && !review, purchased: !!bought, review: review ? { id: review.id, rating: review.rating, text: review.text, status: review.status } : null };
  }

  async create(productId: string, userId: string, rating: number, text: string) {
    const state = await this.mine(productId, userId);
    if (!state.purchased) throw new ForbiddenException({ code: 'NOT_PURCHASED' });
    if (state.review) throw new ConflictException({ code: 'ALREADY_REVIEWED' });
    try {
      await this.db.transaction(async (tx) => {
        await tx.insert(reviews).values({ productId, userId, rating, text: text.trim() });
        await this.recompute(productId, tx);
      });
    } catch (e) {
      if (pgCode(e) === UNIQUE_VIOLATION) throw new ConflictException({ code: 'ALREADY_REVIEWED' }); // ikki so'rov bir vaqtda kelsa
      if (pgCode(e) === FOREIGN_KEY_VIOLATION) throw new NotFoundException();
      throw e;
    }
    return this.mine(productId, userId);
  }
}
