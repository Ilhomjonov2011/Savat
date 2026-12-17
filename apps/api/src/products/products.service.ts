import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, desc, eq, gte, ilike, inArray, lte, or, sql, SQL } from 'drizzle-orm';
import { DB, Database } from '../db/db.module';
import { categories, products } from '../db/schema';
import { QueryProductsDto } from './dto/query-products.dto';
import { Product } from './product.entity';

type Row = typeof products.$inferSelect;

/** Baza qatori -> frontend kutayotgan Product shakli */
export const toProduct = (r: Row): Product => ({
  id: r.id,
  name: { uz: r.nameUz, ru: r.nameRu, en: r.nameEn },
  description: { uz: r.descriptionUz, ru: r.descriptionRu, en: r.descriptionEn },
  type: r.type,
  categoryId: r.categoryId,
  brand: r.brand,
  price: r.price,
  hasDiscount: r.discountPercent > 0,
  discountPercent: r.discountPercent,
  oldPrice: r.oldPrice,
  image: r.image,
  stock: r.stock,
  rating: r.rating,
  reviewsCount: r.reviewsCount,
  createdAt: r.createdAt.toISOString(),
});

/** LIKE maxsus belgilarini (%, _) oddiy matnga aylantiradi */
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

@Injectable()
export class ProductsService {
  constructor(@Inject(DB) private readonly db: Database) {}

  async list(query: QueryProductsDto) {
    const { q, category, brands, minPrice, maxPrice, discount, inStock, minRating, sort = 'popular', page = 1, limit = 12 } = query;

    const where: (SQL | undefined)[] = [eq(products.isActive, true)];
    const needle = q?.trim();
    if (needle) {
      const like = `%${escapeLike(needle)}%`;
      where.push(or(ilike(products.nameUz, like), ilike(products.nameRu, like), ilike(products.nameEn, like), ilike(products.brand, like), ilike(products.type, like)));
    }
    if (category) {
      // Kategoriya tanlansa, uning ichki kategoriyalaridagi mahsulotlar ham chiqadi
      const kids = await this.db.select({ id: categories.id }).from(categories).where(eq(categories.parentId, category));
      where.push(inArray(products.categoryId, [category, ...kids.map((k) => k.id)]));
    }
    if (brands) {
      const list = brands.split(',').map((b) => b.trim().toLowerCase()).filter(Boolean);
      if (list.length) where.push(inArray(sql`lower(${products.brand})`, list));
    }
    if (minPrice !== undefined) where.push(gte(products.price, minPrice));
    if (maxPrice !== undefined) where.push(lte(products.price, maxPrice));
    if (discount) where.push(sql`${products.discountPercent} > 0`);
    if (inStock) where.push(sql`${products.stock} > 0`);
    if (minRating !== undefined) where.push(gte(products.rating, minRating));
    const cond = and(...where);

    const order = {
      popular: [desc(products.reviewsCount), asc(products.id)],
      newest: [desc(products.createdAt), asc(products.id)],
      price_asc: [asc(products.price), asc(products.id)],
      price_desc: [desc(products.price), asc(products.id)],
      rating: [desc(products.rating), asc(products.id)],
    }[sort];

    const [rows, [{ total }]] = await Promise.all([
      this.db.select().from(products).where(cond).orderBy(...order).limit(limit).offset((page - 1) * limit),
      this.db.select({ total: sql<number>`count(*)::int` }).from(products).where(cond),
    ]);
    return { items: rows.map(toProduct), total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
  }

  async meta() {
    const [cats, brands, [range]] = await Promise.all([
      this.db
        .select({ c: categories, count: sql<number>`count(${products.id})::int` })
        .from(categories)
        .leftJoin(products, and(eq(products.categoryId, categories.id), eq(products.isActive, true)))
        .groupBy(categories.id)
        .orderBy(asc(categories.sortOrder)),
      this.db.select({ name: products.brand, count: sql<number>`count(*)::int` }).from(products).where(eq(products.isActive, true)).groupBy(products.brand).orderBy(asc(products.brand)),
      this.db.select({ min: sql<number>`coalesce(min(${products.price}), 0)::int`, max: sql<number>`coalesce(max(${products.price}), 0)::int` }).from(products).where(eq(products.isActive, true)),
    ]);
    return {
      categories: cats.map(({ c, count }) => ({ id: c.id, name: { uz: c.nameUz, ru: c.nameRu, en: c.nameEn }, icon: c.icon, count })),
      brands,
      priceRange: { min: range.min, max: range.max },
    };
  }

  async get(id: string) {
    const [row] = await this.db.select().from(products).where(and(eq(products.id, id), eq(products.isActive, true))).limit(1);
    if (!row) throw new NotFoundException('Mahsulot topilmadi');
    return toProduct(row);
  }

  async getMany(ids: string[]) {
    if (!ids.length) return [];
    const rows = await this.db.select().from(products).where(inArray(products.id, ids));
    return rows.map(toProduct);
  }
}
