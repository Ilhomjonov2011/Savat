// Faqat TEST ma'lumotlari. Production bazasida ishga tushirmang.
import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { sql } from 'drizzle-orm';
import { Pool } from 'pg';
import { categories as cats, products as items } from './seed-data';
import * as schema from './schema';

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('Seed production muhitida ishlamaydi.');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool, { schema });

  await db.insert(schema.categories).values(cats.map((c, i) => ({ id: c.id, nameUz: c.name.uz, nameRu: c.name.ru, nameEn: c.name.en, icon: c.icon, sortOrder: i })))
    .onConflictDoNothing();

  await db.insert(schema.products).values(items.map((p) => ({
    id: p.id, nameUz: p.name.uz, nameRu: p.name.ru, nameEn: p.name.en,
    descriptionUz: p.description.uz, descriptionRu: p.description.ru, descriptionEn: p.description.en,
    type: p.type, categoryId: p.categoryId, brand: p.brand, price: p.price, discountPercent: p.discountPercent, oldPrice: p.oldPrice,
    image: p.image, stock: p.stock, rating: p.rating, reviewsCount: p.reviewsCount, createdAt: new Date(p.createdAt),
  }))).onConflictDoNothing();

  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.products);
  console.log(`Seed tayyor. Bazada ${n} ta mahsulot bor.`);
  await pool.end();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
