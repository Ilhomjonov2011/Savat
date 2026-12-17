import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, desc, eq, ilike, ne, or, sql, SQL } from 'drizzle-orm';
import type { Role } from '../auth/auth.types';
import { DB, Database } from '../db/db.module';
import { orders, users } from '../db/schema';
import { AuditService } from './audit.service';
import { PageQueryDto } from './dto/admin.dto';
import type { Staff } from './staff.guard';

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

@Injectable()
export class PeopleService {
  constructor(@Inject(DB) private readonly db: Database, private readonly audit: AuditService) {}

  async customers(q: PageQueryDto) {
    const { page = 1, limit = 15 } = q;
    const where: (SQL | undefined)[] = [eq(users.role, 'CUSTOMER')];
    if (q.q?.trim()) {
      const like = `%${escapeLike(q.q.trim())}%`;
      where.push(or(ilike(users.name, like), ilike(users.phone, like), ilike(users.email, like)));
    }
    const cond = and(...where);
    const [rows, [{ total }]] = await Promise.all([
      this.db
        .select({
          id: users.id, name: users.name, phone: users.phone, email: users.email, createdAt: users.createdAt,
          ordersCount: sql<number>`count(${orders.id})::int`,
          spent: sql<number>`coalesce(sum(${orders.total}) filter (where ${orders.status} <> 'CANCELLED'), 0)::int`,
        })
        .from(users).leftJoin(orders, eq(orders.userId, users.id)).where(cond).groupBy(users.id).orderBy(desc(users.createdAt)).limit(limit).offset((page - 1) * limit),
      this.db.select({ total: sql<number>`count(*)::int` }).from(users).where(cond),
    ]);
    return { items: rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })), total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
  }

  async staff() {
    const rows = await this.db.select({ id: users.id, name: users.name, phone: users.phone, role: users.role, createdAt: users.createdAt }).from(users).where(ne(users.role, 'CUSTOMER')).orderBy(asc(users.createdAt));
    return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
  }

  /** Ro'yxatdan o'tgan foydalanuvchini telefon raqami bo'yicha xodim qiladi */
  async addStaff(phone: string, role: Role, actor: Staff) {
    const [user] = await this.db.select().from(users).where(eq(users.phone, phone)).limit(1);
    if (!user) throw new NotFoundException({ code: 'USER_NOT_FOUND' });
    return this.setRole(user.id, role, actor);
  }

  async setRole(id: string, role: Role, actor: Staff) {
    if (id === actor.id) throw new BadRequestException({ code: 'SELF_ROLE' }); // o'zingizni tushira olmaysiz
    const [target] = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    if (!target) throw new NotFoundException({ code: 'USER_NOT_FOUND' });
    if (target.role === 'SUPER_ADMIN' && role !== 'SUPER_ADMIN') {
      const [{ n }] = await this.db.select({ n: sql<number>`count(*)::int` }).from(users).where(eq(users.role, 'SUPER_ADMIN'));
      if (n <= 1) throw new ConflictException({ code: 'LAST_SUPER_ADMIN' });
    }
    if (actor.role !== 'SUPER_ADMIN') throw new ForbiddenException({ code: 'FORBIDDEN' });
    await this.db.update(users).set({ role, updatedAt: new Date() }).where(eq(users.id, id));
    await this.audit.log(actor, 'staff.role', 'user', id, { name: target.name, from: target.role, to: role });
    return { id, name: target.name, phone: target.phone, role, createdAt: target.createdAt.toISOString() };
  }
}
