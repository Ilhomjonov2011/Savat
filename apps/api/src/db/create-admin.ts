// Super Admin yaratish yoki mavjud foydalanuvchini Super Admin qilish.
// Ma'lumotlar .env dan o'qiladi (ADMIN_PHONE, ADMIN_PASSWORD, ADMIN_EMAIL, ADMIN_NAME) yoki buyruq qatoridan:
//   npm run admin:create -- 998901234567 "Ism Familiya"      (parol: ADMIN_PASSWORD muhit o'zgaruvchisi)
// `--reset-password` bilan: mavjud foydalanuvchining parolini ADMIN_PASSWORD ga almashtiradi (parol unutilganda) va barcha sessiyalarini yopadi.
// `--if-configured` bilan: ADMIN_PHONE berilmagan bo'lsa, jim o'tib ketadi (db:setup ichida ishlatiladi).
import 'dotenv/config';
import { hash } from '@node-rs/argon2';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { ARGON } from '../auth/argon';
import { pgCode, UNIQUE_VIOLATION } from './pg-error';
import * as schema from './schema';

async function main() {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const optional = process.argv.includes('--if-configured');
  const resetPassword = process.argv.includes('--reset-password');
  const raw = args[0] ?? process.env.ADMIN_PHONE;
  if (!raw) {
    if (optional) return console.log('ADMIN_PHONE berilmagan: admin yaratish o‘tkazib yuborildi.');
    throw new Error('Telefon raqamni bering: ADMIN_PHONE=... yoki buyruq qatorida.');
  }
  const phone = raw.replace(/\D/g, ''); // "+998 94 105 63 40" -> "998941056340"
  if (!/^998\d{9}$/.test(phone)) throw new Error('Telefon raqam noto‘g‘ri. Namuna: +998 90 123 45 67');
  const name = args[1] ?? process.env.ADMIN_NAME ?? 'Super Admin';
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() || null;
  const password = process.env.ADMIN_PASSWORD;

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool, { schema });
  const [existing] = await db.select().from(schema.users).where(eq(schema.users.phone, phone)).limit(1);

  if (existing) {
    const set: Partial<typeof schema.users.$inferInsert> = { role: 'SUPER_ADMIN', updatedAt: new Date() };
    if (email && !existing.email) set.email = email;
    if (resetPassword) {
      if (!password || password.length < 8) throw new Error('ADMIN_PASSWORD (kamida 8 belgi) berilmagan.');
      set.passwordHash = await hash(password, ARGON);
    }
    await db.update(schema.users).set(set).where(eq(schema.users.id, existing.id));
    if (resetPassword) await db.update(schema.sessions).set({ revokedAt: new Date() }).where(eq(schema.sessions.userId, existing.id)); // eski sessiyalar yopiladi
    console.log(`+${phone} Super Admin qilindi${resetPassword ? ', parol yangilandi va barcha sessiyalar yopildi' : ' (parol o‘zgarmadi)'}.`);
  } else {
    if (!password || password.length < 8) throw new Error('ADMIN_PASSWORD (kamida 8 belgi) berilmagan.');
    await db.insert(schema.users).values({ phone, name, email, passwordHash: await hash(password, ARGON), role: 'SUPER_ADMIN' });
    console.log(`Super Admin yaratildi: +${phone}`);
  }
  await pool.end();
}
main().catch((e) => {
  // Xabarda parol hash'i yoki so'rov parametrlari chiqib ketmasligi uchun faqat aniq sabab ko'rsatiladi
  if (pgCode(e) === UNIQUE_VIOLATION) console.error('Xato: bu email yoki telefon boshqa foydalanuvchida allaqachon bor.');
  else console.error(String(e?.message ?? e).split('\n')[0]);
  process.exit(1);
});
