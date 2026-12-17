import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { desc, eq } from 'drizzle-orm';
import { DB, Database } from '../db/db.module';
import { products, reviews, users } from '../db/schema';
import { ReviewsService } from '../reviews/reviews.service';
import { AuditService } from './audit.service';
import { ReviewsQueryDto } from './dto/admin.dto';
import type { Staff } from './staff.guard';
import { sql } from 'drizzle-orm';

@Injectable()
export class AdminReviewsService {
  constructor(@Inject(DB) private readonly db: Database, private readonly reviewsService: ReviewsService, private readonly audit: AuditService) {}

  async list(q: ReviewsQueryDto) {
    const { page = 1, limit = 15 } = q;
    const cond = q.status ? eq(reviews.status, q.status) : undefined;
    const [rows, [{ total }]] = await Promise.all([
      this.db.select({ id: reviews.id, rating: reviews.rating, text: reviews.text, status: reviews.status, createdAt: reviews.createdAt, productId: products.id, product: products.nameUz, author: users.name, phone: users.phone })
        .from(reviews).innerJoin(products, eq(products.id, reviews.productId)).innerJoin(users, eq(users.id, reviews.userId)).where(cond).orderBy(desc(reviews.createdAt)).limit(limit).offset((page - 1) * limit),
      this.db.select({ total: sql<number>`count(*)::int` }).from(reviews).where(cond),
    ]);
    return { items: rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })), total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
  }

  async setStatus(id: number, status: 'visible' | 'hidden', staff: Staff) {
    const [r] = await this.db.update(reviews).set({ status }).where(eq(reviews.id, id)).returning();
    if (!r) throw new NotFoundException({ code: 'REVIEW_NOT_FOUND' });
    await this.reviewsService.recompute(r.productId);
    await this.audit.log(staff, 'review.status', 'review', String(id), { status, product: r.productId });
    return { id, status };
  }

  async remove(id: number, staff: Staff) {
    const [r] = await this.db.delete(reviews).where(eq(reviews.id, id)).returning();
    if (!r) throw new NotFoundException({ code: 'REVIEW_NOT_FOUND' });
    await this.reviewsService.recompute(r.productId);
    await this.audit.log(staff, 'review.delete', 'review', String(id), { product: r.productId });
  }
}
