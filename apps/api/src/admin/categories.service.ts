import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { asc, eq, sql } from 'drizzle-orm';
import { DB, Database } from '../db/db.module';
import { categories, products } from '../db/schema';
import { AuditService } from './audit.service';
import { CategoryInputDto, UpdateCategoryDto } from './dto/admin.dto';
import type { Staff } from './staff.guard';

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'category';

@Injectable()
export class AdminCategoriesService {
  constructor(@Inject(DB) private readonly db: Database, private readonly audit: AuditService) {}

  async list() {
    const rows = await this.db
      .select({ c: categories, count: sql<number>`count(${products.id})::int` })
      .from(categories)
      .leftJoin(products, eq(products.categoryId, categories.id))
      .groupBy(categories.id)
      .orderBy(asc(categories.sortOrder), asc(categories.id));
    return rows.map(({ c, count }) => ({ id: c.id, name: { uz: c.nameUz, ru: c.nameRu, en: c.nameEn }, icon: c.icon, parentId: c.parentId, sortOrder: c.sortOrder, count }));
  }

  private async find(id: string) {
    const [c] = await this.db.select().from(categories).where(eq(categories.id, id)).limit(1);
    if (!c) throw new NotFoundException({ code: 'CATEGORY_NOT_FOUND' });
    return c;
  }

  /** Kategoriya o'zining ichki kategoriyasiga ota bo'lib qolmasin (sikl) */
  private async assertParent(id: string | null, parentId?: string | null) {
    if (!parentId) return;
    if (parentId === id) throw new BadRequestException({ code: 'INVALID_PARENT' });
    let cursor: string | null = parentId;
    for (let i = 0; i < 20 && cursor; i++) {
      const c: typeof categories.$inferSelect | null = await this.find(cursor).catch(() => null);
      if (!c) throw new BadRequestException({ code: 'INVALID_PARENT' });
      if (c.id === id) throw new BadRequestException({ code: 'INVALID_PARENT' });
      cursor = c.parentId;
    }
  }

  async create(dto: CategoryInputDto, staff: Staff) {
    await this.assertParent(null, dto.parentId);
    let id = slugify(dto.nameEn);
    for (let n = 2; (await this.db.select({ id: categories.id }).from(categories).where(eq(categories.id, id)).limit(1)).length; n++) id = `${slugify(dto.nameEn)}-${n}`;
    const [{ max }] = await this.db.select({ max: sql<number>`coalesce(max(${categories.sortOrder}), 0)::int` }).from(categories);
    await this.db.insert(categories).values({ id, nameUz: dto.nameUz.trim(), nameRu: dto.nameRu.trim(), nameEn: dto.nameEn.trim(), icon: dto.icon, parentId: dto.parentId || null, sortOrder: max + 1 });
    await this.audit.log(staff, 'category.create', 'category', id, { name: dto.nameUz });
    return (await this.list()).find((c) => c.id === id)!;
  }

  async update(id: string, dto: UpdateCategoryDto, staff: Staff) {
    await this.find(id);
    if (dto.parentId !== undefined) await this.assertParent(id, dto.parentId);
    const set: Partial<typeof categories.$inferInsert> = {};
    if (dto.nameUz) set.nameUz = dto.nameUz.trim();
    if (dto.nameRu) set.nameRu = dto.nameRu.trim();
    if (dto.nameEn) set.nameEn = dto.nameEn.trim();
    if (dto.icon !== undefined) set.icon = dto.icon;
    if (dto.parentId !== undefined) set.parentId = dto.parentId || null;
    if (Object.keys(set).length) await this.db.update(categories).set(set).where(eq(categories.id, id));
    await this.audit.log(staff, 'category.update', 'category', id, { fields: Object.keys(dto) });
    return (await this.list()).find((c) => c.id === id)!;
  }

  async remove(id: string, staff: Staff) {
    await this.find(id);
    const [{ n }] = await this.db.select({ n: sql<number>`count(*)::int` }).from(products).where(eq(products.categoryId, id));
    const [{ k }] = await this.db.select({ k: sql<number>`count(*)::int` }).from(categories).where(eq(categories.parentId, id));
    if (n > 0 || k > 0) throw new ConflictException({ code: 'CATEGORY_NOT_EMPTY' });
    await this.db.delete(categories).where(eq(categories.id, id));
    await this.audit.log(staff, 'category.delete', 'category', id);
  }
}
