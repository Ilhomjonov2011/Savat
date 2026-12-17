import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, ilike, or, sql, SQL } from 'drizzle-orm';
import { randomInt } from 'node:crypto';
import { DB, Database } from '../db/db.module';
import { pgCode, FOREIGN_KEY_VIOLATION } from '../db/pg-error';
import { categories, products } from '../db/schema';
import { toProduct } from '../products/products.service';
import { AuditService } from './audit.service';
import { ProductInputDto, ProductsQueryDto, UpdateProductDto } from './dto/admin.dto';
import type { Staff } from './staff.guard';

type Row = typeof products.$inferSelect;
const present = (r: Row) => ({ ...toProduct(r), isActive: r.isActive, regularPrice: r.oldPrice ?? r.price });
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** Chegirmadan keyingi narx va "eski narx" serverda hisoblanadi: admin faqat oddiy narx va foizni kiritadi */
function pricing(regular: number, discount: number) {
  return discount > 0 ? { price: Math.round(regular * (1 - discount / 100)), oldPrice: regular, discountPercent: discount } : { price: regular, oldPrice: null, discountPercent: 0 };
}

@Injectable()
export class AdminProductsService {
  constructor(@Inject(DB) private readonly db: Database, private readonly audit: AuditService) {}

  async list(q: ProductsQueryDto) {
    const { page = 1, limit = 15 } = q;
    const where: (SQL | undefined)[] = [];
    if (q.q?.trim()) {
      const like = `%${escapeLike(q.q.trim())}%`;
      where.push(or(ilike(products.nameUz, like), ilike(products.nameRu, like), ilike(products.nameEn, like), ilike(products.brand, like), ilike(products.id, like)));
    }
    if (q.category) where.push(eq(products.categoryId, q.category));
    if (q.status === 'active') where.push(eq(products.isActive, true));
    if (q.status === 'archived') where.push(eq(products.isActive, false));
    if (q.status === 'low') where.push(and(eq(products.isActive, true), sql`${products.stock} <= 5`));
    const cond = and(...where);
    const [rows, [{ total }]] = await Promise.all([
      this.db.select().from(products).where(cond).orderBy(desc(products.createdAt), products.id).limit(limit).offset((page - 1) * limit),
      this.db.select({ total: sql<number>`count(*)::int` }).from(products).where(cond),
    ]);
    return { items: rows.map(present), total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
  }

  async get(id: string) {
    const [row] = await this.db.select().from(products).where(eq(products.id, id)).limit(1);
    if (!row) throw new NotFoundException({ code: 'PRODUCT_NOT_FOUND' });
    return present(row);
  }

  private async assertCategory(id: string) {
    const [c] = await this.db.select({ id: categories.id }).from(categories).where(eq(categories.id, id)).limit(1);
    if (!c) throw new BadRequestException({ code: 'INVALID_CATEGORY' });
  }

  async create(dto: ProductInputDto, staff: Staff) {
    await this.assertCategory(dto.categoryId);
    const id = `p${Date.now().toString(36)}${randomInt(1296).toString(36).padStart(2, '0')}`;
    const [row] = await this.db.insert(products).values({
      id, nameUz: dto.nameUz.trim(), nameRu: dto.nameRu.trim(), nameEn: dto.nameEn.trim(),
      descriptionUz: dto.descriptionUz.trim(), descriptionRu: dto.descriptionRu.trim(), descriptionEn: dto.descriptionEn.trim(),
      type: dto.type.trim().toLowerCase(), categoryId: dto.categoryId, brand: dto.brand.trim(), ...pricing(dto.price, dto.discountPercent),
      image: dto.image, stock: dto.stock, isActive: dto.isActive,
    }).returning();
    await this.audit.log(staff, 'product.create', 'product', id, { name: dto.nameUz, price: row.price });
    return present(row);
  }

  async update(id: string, dto: UpdateProductDto, staff: Staff) {
    const current = await this.get(id);
    if (dto.categoryId) await this.assertCategory(dto.categoryId);
    const set: Partial<typeof products.$inferInsert> = {};
    (['nameUz', 'nameRu', 'nameEn', 'descriptionUz', 'descriptionRu', 'descriptionEn', 'brand'] as const).forEach((k) => { if (dto[k] !== undefined) set[k] = dto[k]!.trim(); });
    if (dto.type !== undefined) set.type = dto.type.trim().toLowerCase();
    if (dto.categoryId !== undefined) set.categoryId = dto.categoryId;
    if (dto.image !== undefined) set.image = dto.image;
    if (dto.stock !== undefined) set.stock = dto.stock;
    if (dto.isActive !== undefined) set.isActive = dto.isActive;
    if (dto.price !== undefined || dto.discountPercent !== undefined) Object.assign(set, pricing(dto.price ?? current.regularPrice, dto.discountPercent ?? current.discountPercent));
    if (!Object.keys(set).length) return current;
    const [row] = await this.db.update(products).set(set).where(eq(products.id, id)).returning();
    await this.audit.log(staff, 'product.update', 'product', id, { fields: Object.keys(dto) });
    return present(row);
  }

  async remove(id: string, staff: Staff) {
    const product = await this.get(id);
    try {
      await this.db.delete(products).where(eq(products.id, id));
    } catch (e) {
      // Buyurtmalarda ishlatilgan mahsulotni o'chirib bo'lmaydi (tarix buzilmasligi uchun): arxivlash tavsiya etiladi
      if (pgCode(e) === FOREIGN_KEY_VIOLATION) throw new ConflictException({ code: 'PRODUCT_IN_USE' });
      throw e;
    }
    await this.audit.log(staff, 'product.delete', 'product', id, { name: product.name.uz });
  }
}
