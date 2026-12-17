import { Inject, Injectable } from '@nestjs/common';
import { desc, sql } from 'drizzle-orm';
import { DB, Database } from '../db/db.module';
import { auditLogs } from '../db/schema';
import type { Staff } from './staff.guard';

@Injectable()
export class AuditService {
  constructor(@Inject(DB) private readonly db: Database) {}

  log(actor: Staff, action: string, entity: string, entityId?: string, meta?: Record<string, unknown>) {
    return this.db.insert(auditLogs).values({ actorId: actor.id, actorName: actor.name, action, entity, entityId, meta });
  }

  async list(page = 1, limit = 30) {
    const [rows, [{ total }]] = await Promise.all([
      this.db.select().from(auditLogs).orderBy(desc(auditLogs.at)).limit(limit).offset((page - 1) * limit),
      this.db.select({ total: sql<number>`count(*)::int` }).from(auditLogs),
    ]);
    return { items: rows.map((r) => ({ id: r.id, actor: r.actorName, action: r.action, entity: r.entity, entityId: r.entityId, meta: r.meta, at: r.at.toISOString() })), total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
  }
}
