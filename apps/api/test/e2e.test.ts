/**
 * Backend e2e testlari. Alohida TOZA baza (savat_test) yaratadi, API'ni haqiqiy ishga tushiradi va HTTP orqali tekshiradi.
 * Ishga tushirish:  npm run test:e2e -w apps/api      (PostgreSQL ishlab turishi kerak)
 */
import 'dotenv/config';
import assert from 'node:assert/strict';
import { ChildProcess, execFileSync, spawn } from 'node:child_process';
import { after, before, describe, test } from 'node:test';
import { Pool } from 'pg';

const PORT = 4100;
const BASE = `http://localhost:${PORT}/api`;
const baseUrl = new URL(process.env.DATABASE_URL ?? 'postgresql://savat:savat_dev_password@localhost:5432/savat');
const adminUrl = new URL(baseUrl); adminUrl.pathname = '/postgres';
const testUrl = new URL(baseUrl); testUrl.pathname = '/savat_test';
const ADMIN = { phone: '998900000001', password: 'AdminPass123', email: 'admin@test.uz' };
const env = { ...process.env, DATABASE_URL: testUrl.toString(), NODE_ENV: 'test' };

let server: ChildProcess;

// ---------- yordamchilar
interface Res { status: number; json: any; headers: Headers; cookies: string[] }
async function api(method: string, path: string, opts: { token?: string; body?: unknown; cookie?: string; form?: FormData } = {}): Promise<Res> {
  const headers: Record<string, string> = {};
  if (opts.token) headers.authorization = `Bearer ${opts.token}`;
  if (opts.cookie) headers.cookie = opts.cookie;
  if (opts.body !== undefined) headers['content-type'] = 'application/json';
  const res = await fetch(BASE + path, { method, headers, body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined) });
  const text = await res.text();
  let json: any = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* json emas */ }
  return { status: res.status, json, headers: res.headers, cookies: res.headers.getSetCookie() };
}
const refreshCookie = (r: Res) => r.cookies.find((c) => c.startsWith('savat_rt='))?.split(';')[0];
let seq = 0;
const newPhone = () => `99890${String(Date.now() % 10_000_000).padStart(7, '0').slice(-5)}${String(++seq).padStart(2, '0')}`;

async function register(name: string, password = 'Parol12345') {
  const phone = newPhone();
  const r = await api('POST', '/auth/register', { body: { name, phone, password } });
  assert.equal(r.status, 201, `register ${name}: ${JSON.stringify(r.json)}`);
  return { phone, token: r.json.accessToken as string, id: r.json.user.id as string, cookie: refreshCookie(r)! };
}
const login = async (phone: string, password = 'Parol12345') => (await api('POST', '/auth/login', { body: { phone, password } })).json.accessToken as string;

function png(): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc32 = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type: string, data: Buffer) => { const t = Buffer.concat([Buffer.from(type), data]); const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(t)); return Buffer.concat([len, t, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(1, 0); ihdr.writeUInt32BE(1, 4); ihdr[8] = 8; ihdr[9] = 2;
  const idat = require('node:zlib').deflateSync(Buffer.from([0, 255, 0, 0]));
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}
const csvUpload = (token: string, csv: string, dryRun = false) => { const f = new FormData(); f.append('file', new Blob([csv], { type: 'text/csv' }), 'products.csv'); return api('POST', `/admin/products/import${dryRun ? '?dryRun=true' : ''}`, { token, form: f }); };
const upload = (token: string, bytes: Buffer | string, name: string, type: string) => { const f = new FormData(); f.append('file', new Blob([bytes], { type }), name); return api('POST', '/admin/uploads', { token, form: f }); };

/** Seed ma'lumotlariga qattiq bog'lanmaslik uchun: shartga mos mahsulotni topadi */
async function pick(cond: (p: any) => boolean) {
  const items = (await api('GET', '/products?limit=48')).json.items as any[];
  const found = items.find(cond);
  assert.ok(found, 'shartga mos mahsulot topilmadi');
  return found;
}

const orderBody = (productId: string, quantity: number, phone: string, extra: Record<string, unknown> = {}) => ({
  customerName: 'Test Mijoz', phone, regionId: 'toshkent-shahri', districtId: 'chilonzor', address: 'Test ko‘cha 1', method: 'standard', payment: 'cash', items: [{ productId, quantity }], ...extra,
});

// ---------- tayyorgarlik
before(async () => {
  const pool = new Pool({ connectionString: adminUrl.toString() });
  await pool.query('DROP DATABASE IF EXISTS savat_test WITH (FORCE)');
  await pool.query('CREATE DATABASE savat_test');
  await pool.end();
  const run = (script: string, extra: Record<string, string> = {}) => execFileSync('npx', ['tsx', script], { env: { ...env, ...extra }, stdio: 'pipe' });
  run('src/db/migrate.ts');
  run('src/db/seed.ts');
  run('src/db/create-admin.ts', { ADMIN_PHONE: ADMIN.phone, ADMIN_PASSWORD: ADMIN.password, ADMIN_EMAIL: ADMIN.email, ADMIN_NAME: 'Test Admin' });

  server = spawn('node', ['dist/main.js'], { env: { ...env, PORT: String(PORT), JWT_ACCESS_SECRET: 'test-secret-test-secret-test-secret-123456', ORDER_RATE_LIMIT: '1000', REGISTER_RATE_LIMIT: '1000', LOGIN_RATE_LIMIT: '1000', GLOBAL_RATE_LIMIT: '100000' }, stdio: 'pipe' });
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`${BASE}/health`)).ok) return; } catch { /* hali ishga tushmadi */ } await new Promise((r) => setTimeout(r, 500)); }
  throw new Error('API ishga tushmadi (avval `npm run build -w apps/api` qiling)');
});
after(async () => {
  server?.kill();
  const pool = new Pool({ connectionString: adminUrl.toString() });
  await pool.query('DROP DATABASE IF EXISTS savat_test WITH (FORCE)').catch(() => {});
  await pool.end();
});

// ================================================================= TESTLAR
describe('Ommaviy API', () => {
  test('qidiruv bazadan ishlaydi va % belgisi oddiy matn sifatida qaraladi', async () => {
    assert.equal((await api('GET', '/products?q=iphone')).json.total, 1);
    assert.equal((await api('GET', '/products?q=%25')).json.total, 0);
  });
  test('brend filtri va saralash', async () => {
    const r = await api('GET', '/products?brands=apple,samsung&sort=price_desc&limit=2');
    assert.ok(r.json.items[0].price >= r.json.items[1].price);
  });
  test('noto‘g‘ri so‘rov 400, mavjud bo‘lmagan mahsulot 404', async () => {
    assert.equal((await api('GET', '/products?sort=hack')).status, 400);
    assert.equal((await api('GET', '/products/yoq-mahsulot')).status, 404);
  });
  test('14 hudud va tumanlar', async () => {
    const r = await api('GET', '/delivery/regions');
    assert.equal(r.json.regions.length, 14);
    assert.ok(r.json.regions.every((x: any) => x.districts.length > 5));
  });
});

describe('Autentifikatsiya', () => {
  const phone = newPhone();
  let cookie = ''; let token = '';
  test('kuchsiz parol rad etiladi, kuchli bilan ro‘yxatdan o‘tiladi', async () => {
    assert.equal((await api('POST', '/auth/register', { body: { name: 'Ali Vali', phone, password: 'short' } })).status, 400);
    const r = await api('POST', '/auth/register', { body: { name: 'Ali Vali', phone, password: 'Parol12345' } });
    assert.equal(r.status, 201);
    assert.ok(!JSON.stringify(r.json).includes('passwordHash'), 'parol hash qaytmasligi kerak');
    const ck = r.cookies.find((c) => c.startsWith('savat_rt='))!;
    assert.ok(/HttpOnly/i.test(ck) && /SameSite=Lax/i.test(ck) && /Path=\/api\/auth/i.test(ck), 'refresh cookie xavfsiz bo‘lishi kerak: ' + ck);
    cookie = refreshCookie(r)!; token = r.json.accessToken;
  });
  test('takroriy telefon 409, noto‘g‘ri parol 401', async () => {
    assert.equal((await api('POST', '/auth/register', { body: { name: 'X Y', phone, password: 'Parol12345' } })).status, 409);
    assert.equal((await api('POST', '/auth/login', { body: { phone, password: 'boshqa-parol' } })).status, 401);
  });
  test('token bilan /me, tokensiz yoki buzilgan token bilan 401', async () => {
    assert.equal((await api('GET', '/auth/me', { token })).json.phone, phone);
    assert.equal((await api('GET', '/auth/me')).status, 401);
    assert.equal((await api('GET', '/auth/me', { token: 'abc.def.ghi' })).status, 401);
  });
  test('refresh token almashadi, eski token qayta ishlatilsa butun zanjir bekor qilinadi', async () => {
    const r1 = await api('POST', '/auth/refresh', { cookie });
    assert.equal(r1.status, 200);
    const newer = refreshCookie(r1)!;
    assert.notEqual(newer, cookie);
    await new Promise((r) => setTimeout(r, 10_200)); // poyga oynasidan (10 s) chiqib ketish uchun
    assert.equal((await api('POST', '/auth/refresh', { cookie })).status, 401, 'eski token ishlamasligi kerak');
    assert.equal((await api('POST', '/auth/refresh', { cookie: newer })).status, 401, 'zanjirdagi yangi token ham o‘chirilishi kerak');
  });
  test('parolni o‘zgartirish joriy parolni talab qiladi', async () => {
    const t = await login(phone);
    assert.equal((await api('POST', '/account/password', { token: t, body: { current: 'xato', next: 'Yangi12345' } })).status, 401);
    assert.equal((await api('POST', '/account/password', { token: t, body: { current: 'Parol12345', next: 'Yangi12345' } })).status, 204);
    assert.equal((await api('POST', '/auth/login', { body: { phone, password: 'Yangi12345' } })).status, 200);
  });
});

describe('Buyurtmalar va ombor', () => {
  test('narx serverda hisoblanadi, ombor kamayadi, yetkazish haqi hududga va summaga qarab', async () => {
    const u = await register('Buyurtmachi');
    const rich = await pick((p) => p.price >= 1_000_000 && p.stock >= 6);
    const cheap = await pick((p) => p.price < 1_000_000 && p.stock >= 3);
    const tamper = await api('POST', '/orders', { token: u.token, body: orderBody(rich.id, 1, u.phone, { price: 1, total: 1 }) });
    assert.equal(tamper.status, 400, 'frontend narx yuborishi taqiqlangan (forbidNonWhitelisted)');
    const ok = await api('POST', '/orders', { token: u.token, body: orderBody(rich.id, 1, u.phone) });
    assert.equal(ok.status, 201);
    assert.equal(ok.json.subtotal, rich.price);
    assert.equal(ok.json.delivery.fee, 0, '1 mln dan yuqorida standart yetkazish bepul');
    assert.equal((await api('GET', `/products/${rich.id}`)).json.stock, rich.stock - 1, 'ombor kamayishi kerak');
    const small = await api('POST', '/orders', { token: u.token, body: orderBody(cheap.id, 1, u.phone) });
    assert.equal(small.json.delivery.fee, 20_000, 'Toshkent shahri: 20 000');
    const exp = await api('POST', '/orders', { token: u.token, body: orderBody(rich.id, 1, u.phone, { method: 'express' }) });
    assert.equal(exp.json.delivery.fee, 40_000, 'ekspress = 2 × 20 000');
    assert.equal(exp.json.total, rich.price + 40_000);
  });
  test('qoldiqdan ortiq buyurtma 409', async () => {
    const big = await api('POST', '/orders', { body: orderBody('p001', 20, '998900000009') });
    assert.equal(big.status, 409);
    assert.equal(big.json.code, 'OUT_OF_STOCK');
  });
  test('kuzatish: egasi tokenda, mehmon telefon bilan; begona ko‘ra olmaydi', async () => {
    const u = await register('Egasi');
    const rich = await pick((p) => p.stock >= 3);
    const o = (await api('POST', '/orders', { token: u.token, body: orderBody(rich.id, 1, u.phone) })).json;
    assert.equal((await api('GET', `/orders/${o.id}`, { token: u.token })).status, 200);
    assert.equal((await api('GET', `/orders/${o.id}?phone=${u.phone}`)).status, 200);
    assert.equal((await api('GET', `/orders/${o.id}`)).status, 404);
    assert.equal((await api('GET', `/orders/${o.id}?phone=998900000000`)).status, 404);
    const stranger = await register('Begona');
    assert.equal((await api('GET', `/orders/${o.id}`, { token: stranger.token })).status, 404);
    assert.ok((await api('GET', '/account/orders', { token: u.token })).json.some((x: any) => x.id === o.id));
    assert.equal((await api('GET', '/account/orders', { token: stranger.token })).json.length, 0);
  });
  test('POYGA: omborda 3 dona qolganda 12 kishi bir vaqtda buyurtma bersa, aynan 3 tasi o‘tadi', async () => {
    const admin = await login(ADMIN.phone, ADMIN.password);
    assert.equal((await api('PATCH', '/admin/products/p021', { token: admin, body: { stock: 3 } })).status, 200);
    const results = await Promise.all(Array.from({ length: 12 }, (_, i) => api('POST', '/orders', { body: orderBody('p021', 1, `99891000${String(i).padStart(4, '0')}`) })));
    const codes = results.map((r) => r.status);
    assert.equal(codes.filter((c) => c === 201).length, 3, `kodlar: ${codes}`);
    assert.equal(codes.filter((c) => c === 409).length, 9);
    assert.equal((await api('GET', '/products/p021')).json.stock, 0, 'ombor manfiy bo‘lmasligi kerak');
  });
});

describe('Kuponlar', () => {
  let admin = ''; let item: any;
  before(async () => { admin = await login(ADMIN.phone, ADMIN.password); item = await pick((p) => p.price >= 200_000 && p.price < 1_000_000 && p.stock >= 8); });
  const mkCoupon = (body: Record<string, unknown>) => api('POST', '/admin/coupons', { token: admin, body: { type: 'percent', value: 10, minOrder: 0, isActive: true, ...body } });
  const preview = (code: string, qty = 1) => api('POST', '/coupons/preview', { body: { code, items: [{ productId: item.id, quantity: qty }] } });

  test('foizli kupon: server chegirmani o‘zi hisoblaydi, kod katta-kichik harfga sezgir emas', async () => {
    assert.equal((await mkCoupon({ code: 'yoz10' })).status, 201);
    const r = await preview('Yoz10');
    assert.equal(r.status, 200);
    assert.equal(r.json.discount, Math.floor(item.price * 0.1));
    assert.equal((await mkCoupon({ code: 'YOZ10' })).status, 409, 'bir xil kod ikki marta bo‘lmaydi');
  });
  test('noto‘g‘ri, eskirgan, minimal summadan past va tugagan kuponlar rad etiladi', async () => {
    assert.equal((await preview('YOQ-KOD')).json.code, 'COUPON_INVALID');
    await mkCoupon({ code: 'ESKI', expiresAt: new Date(Date.now() - 86_400_000).toISOString() });
    assert.equal((await preview('ESKI')).json.code, 'COUPON_EXPIRED');
    await mkCoupon({ code: 'KATTA', minOrder: 50_000_000 });
    assert.equal((await preview('KATTA')).json.code, 'COUPON_MIN_ORDER');
    assert.equal((await mkCoupon({ code: 'BAD1', value: 95 })).status, 400, 'foiz 90 dan oshmasin');
  });
  test('buyurtmada kupon qo‘llanadi, ishlatilgan soni oshadi, limit tugagach rad etiladi, bekor qilish kod qaytarmaydi', async () => {
    const created = (await mkCoupon({ code: 'BIR', type: 'fixed', value: 50_000, maxUses: 1 })).json;
    const u = await register('Kuponchi');
    const o = await api('POST', '/orders', { token: u.token, body: orderBody(item.id, 1, u.phone, { couponCode: 'bir' }) });
    assert.equal(o.status, 201);
    assert.equal(o.json.discount, 50_000); assert.equal(o.json.couponCode, 'BIR');
    assert.equal(o.json.total, item.price - 50_000 + o.json.delivery.fee, 'jami = narx - chegirma + yetkazish');
    const second = await api('POST', '/orders', { token: u.token, body: orderBody(item.id, 1, u.phone, { couponCode: 'BIR' }) });
    assert.equal(second.status, 400); assert.equal(second.json.code, 'COUPON_EXHAUSTED');
    const used = (await api('GET', '/admin/coupons', { token: admin })).json.find((c: any) => c.id === created.id);
    assert.equal(used.usedCount, 1);
    assert.equal((await api('DELETE', `/admin/coupons/${created.id}`, { token: admin })).status, 409, 'ishlatilgan kuponni o‘chirib bo‘lmaydi');
    assert.equal((await api('PATCH', `/admin/coupons/${created.id}`, { token: admin, body: { isActive: false } })).json.isActive, false);
  });
  test('POYGA: 1 martalik kuponni 8 kishi bir vaqtda ishlatsa, faqat bittasi o‘tadi', async () => {
    await mkCoupon({ code: 'POYGA', type: 'fixed', value: 10_000, maxUses: 1 });
    const results = await Promise.all(Array.from({ length: 8 }, (_, i) => api('POST', '/orders', { body: orderBody(item.id, 1, `99892000${String(i).padStart(4, '0')}`, { couponCode: 'POYGA' }) })));
    const codes = results.map((r) => r.status);
    assert.equal(codes.filter((c) => c === 201).length, 1, `kodlar: ${codes}`);
  });
  test('kupon huquqi: oddiy mijoz kupon yarata olmaydi; noto‘g‘ri kupon bilan buyurtma YARATILMAYDI va ombor o‘zgarmaydi', async () => {
    const c = await register('Kuponsiz');
    assert.equal((await api('POST', '/admin/coupons', { token: c.token, body: { code: 'HACK', type: 'percent', value: 90, minOrder: 0, isActive: true } })).status, 403);
    const stock = (await api('GET', `/products/${item.id}`)).json.stock;
    const r = await api('POST', '/orders', { token: c.token, body: orderBody(item.id, 1, c.phone, { couponCode: 'YOQ-KOD' }) });
    assert.equal(r.status, 400);
    assert.equal((await api('GET', `/products/${item.id}`)).json.stock, stock);
  });
});

describe('Sharhlar', () => {
  let admin = ''; let item: any;
  before(async () => { admin = await login(ADMIN.phone, ADMIN.password); item = await pick((p) => p.stock >= 6 && p.price < 1_000_000); });

  test('mahsulotni olmagan mijoz sharh yoza olmaydi; yetkazib berilgach yozadi; ikkinchi marta yozib bo‘lmaydi', async () => {
    const u = await register('Sharhchi Mijoz');
    assert.equal((await api('POST', `/products/${item.id}/reviews`, { token: u.token, body: { rating: 5, text: 'Juda yaxshi' } })).status, 403, 'sotib olmagan yozolmaydi');
    assert.equal((await api('POST', `/products/${item.id}/reviews`, { body: { rating: 5, text: 'Anonim' } })).status, 401);
    const o = (await api('POST', '/orders', { token: u.token, body: orderBody(item.id, 1, u.phone) })).json;
    assert.equal((await api('POST', `/products/${item.id}/reviews`, { token: u.token, body: { rating: 5, text: 'Hali yetkazilmagan' } })).status, 403, 'yetkazilmagan buyurtma hisobga olinmaydi');
    for (const s of ['CONFIRMED', 'PREPARING', 'HANDED_TO_COURIER', 'ON_THE_WAY', 'DELIVERED']) await api('PATCH', `/admin/orders/${o.id}/status`, { token: admin, body: { status: s } });
    assert.equal((await api('GET', `/products/${item.id}/reviews/me`, { token: u.token })).json.canReview, true);
    assert.equal((await api('POST', `/products/${item.id}/reviews`, { token: u.token, body: { rating: 6, text: 'Noto‘g‘ri baho' } })).status, 400);
    assert.equal((await api('POST', `/products/${item.id}/reviews`, { token: u.token, body: { rating: 4, text: 'Yaxshi mahsulot, tavsiya qilaman' } })).status, 201);
    assert.equal((await api('POST', `/products/${item.id}/reviews`, { token: u.token, body: { rating: 1, text: 'Ikkinchi marta' } })).status, 409);

    const list = (await api('GET', `/products/${item.id}/reviews`)).json;
    assert.equal(list.summary.total, 1); assert.equal(list.summary.average, 4);
    assert.equal(list.items[0].author, 'Sharhchi M.', 'to‘liq ism ko‘rsatilmaydi');
    const prod = (await api('GET', `/products/${item.id}`)).json;
    assert.equal(prod.rating, 4); assert.equal(prod.reviewsCount, 1, 'mahsulot reytingi sharhlardan hisoblanadi');
  });
  test('admin sharhni yashirsa, ommaviy ro‘yxatdan va reytingdan chiqadi; mijoz boshqa roldagi xodimga ruxsat yo‘q', async () => {
    const all = (await api('GET', '/admin/reviews', { token: admin })).json;
    assert.ok(all.total >= 1);
    const r = all.items.find((x: any) => x.productId === item.id);
    assert.equal((await api('PATCH', `/admin/reviews/${r.id}/status`, { token: admin, body: { status: 'hidden' } })).status, 200);
    assert.equal((await api('GET', `/products/${item.id}/reviews`)).json.summary.total, 0);
    assert.equal((await api('GET', `/products/${item.id}`)).json.reviewsCount, 0);
    await api('PATCH', `/admin/reviews/${r.id}/status`, { token: admin, body: { status: 'visible' } });
    assert.equal((await api('GET', `/products/${item.id}`)).json.reviewsCount, 1);
    const c = await register('Oddiy Sharh');
    assert.equal((await api('GET', '/admin/reviews', { token: c.token })).status, 403);
    const pm = await register('Mahsulot Sharh'); await api('POST', '/admin/staff', { token: admin, body: { phone: pm.phone, role: 'PRODUCT_MANAGER' } });
    assert.equal((await api('GET', '/admin/reviews', { token: await login(pm.phone) })).status, 403, 'Mahsulot menejeri sharhlarni moderatsiya qila olmaydi');
  });
});

describe('Yetkazish sozlamalari', () => {
  let admin = '';
  before(async () => { admin = await login(ADMIN.phone, ADMIN.password); });

  test('admin narxni o‘zgartirsa, yangi buyurtma yangi narxda; eski buyurtma narxi o‘zgarmaydi; keyin tiklanadi', async () => {
    const cheap = await pick((p) => p.price < 900_000 && p.stock >= 5);
    const u = await register('Yetkazish Test');
    const first = (await api('POST', '/orders', { token: u.token, body: orderBody(cheap.id, 1, u.phone) })).json;
    assert.equal(first.delivery.fee, 20_000);
    const upd = await api('PATCH', '/admin/delivery/regions/toshkent-shahri', { token: admin, body: { fee: 35_000, daysMin: 1, daysMax: 2 } });
    assert.equal(upd.status, 200);
    assert.equal(upd.json.regions.find((r: any) => r.id === 'toshkent-shahri').fee, 35_000);
    const second = (await api('POST', '/orders', { token: u.token, body: orderBody(cheap.id, 1, u.phone) })).json;
    assert.equal(second.delivery.fee, 35_000, 'yangi buyurtma yangi narxda');
    assert.deepEqual(second.delivery.days, [1, 2]);
    assert.equal((await api('GET', `/orders/${first.id}`, { token: u.token })).json.delivery.fee, 20_000, 'eski buyurtma narxi o‘zgarmaydi');
    assert.equal((await api('GET', '/delivery/regions')).json.regions.find((r: any) => r.id === 'toshkent-shahri').fee, 35_000, 'ommaviy API ham yangi narxni beradi');
    await api('PATCH', '/admin/delivery/regions/toshkent-shahri', { token: admin, body: { fee: 20_000, daysMin: 1, daysMax: 1 } });
  });
  test('bepul yetkazish chegarasi va ekspress koeffitsienti o‘zgaradi', async () => {
    const rich = await pick((p) => p.price >= 1_000_000 && p.stock >= 5);
    const u = await register('Chegara Test');
    assert.equal((await api('PATCH', '/admin/delivery/settings', { token: admin, body: { freeFrom: 50_000_000 } })).status, 200);
    const r = await api('POST', '/orders', { token: u.token, body: orderBody(rich.id, 1, u.phone) });
    assert.equal(r.json.delivery.fee, 20_000, 'chegara oshirilgach, 1 mln dan yuqori ham pullik');
    assert.equal((await api('PATCH', '/admin/delivery/settings', { token: admin, body: { freeFrom: 1_000_000, expressMultiplier: 3 } })).status, 200);
    const e = await api('POST', '/orders', { token: u.token, body: orderBody(rich.id, 1, u.phone, { method: 'express' }) });
    assert.equal(e.json.delivery.fee, 60_000, 'ekspress 3 baravar');
    await api('PATCH', '/admin/delivery/settings', { token: admin, body: { expressMultiplier: 2 } });
  });
  test('tuman qo‘shish va o‘chirish; noto‘g‘ri qiymatlar rad etiladi; huquq tekshiriladi', async () => {
    const add = await api('POST', '/admin/delivery/regions/jizzax/districts', { token: admin, body: { name: 'Yangi Tuman' } });
    assert.equal(add.status, 201);
    assert.ok(add.json.regions.find((r: any) => r.id === 'jizzax').districts.some((d: any) => d.id === 'yangi-tuman'));
    assert.equal((await api('POST', '/admin/delivery/regions/jizzax/districts', { token: admin, body: { name: 'Yangi Tuman' } })).status, 409, 'takroriy tuman');
    const u = await register('Yangi Tuman Mijoz');
    const cheap = await pick((p) => p.stock >= 5);
    assert.equal((await api('POST', '/orders', { token: u.token, body: orderBody(cheap.id, 1, u.phone, { regionId: 'jizzax', districtId: 'yangi-tuman' }) })).status, 201, 'yangi tumanga buyurtma berish mumkin');
    assert.equal((await api('DELETE', '/admin/delivery/regions/jizzax/districts/yangi-tuman', { token: admin })).status, 200);
    assert.equal((await api('POST', '/orders', { token: u.token, body: orderBody(cheap.id, 1, u.phone, { regionId: 'jizzax', districtId: 'yangi-tuman' }) })).status, 400, 'o‘chirilgan tumanga buyurtma bo‘lmaydi');
    assert.equal((await api('PATCH', '/admin/delivery/regions/jizzax', { token: admin, body: { daysMin: 5, daysMax: 2 } })).status, 400);
    assert.equal((await api('PATCH', '/admin/delivery/regions/jizzax', { token: admin, body: { fee: -1 } })).status, 400);
    assert.equal((await api('PATCH', '/admin/delivery/regions/yoq', { token: admin, body: { fee: 1000 } })).status, 404);
    const pm = await register('Yetkazish Menejer'); await api('POST', '/admin/staff', { token: admin, body: { phone: pm.phone, role: 'MANAGER' } });
    assert.equal((await api('PATCH', '/admin/delivery/regions/jizzax', { token: await login(pm.phone), body: { fee: 1000 } })).status, 403, 'Menejer yetkazish narxini o‘zgartira olmaydi');
    assert.equal((await api('PATCH', '/admin/delivery/regions/jizzax', { token: u.token, body: { fee: 1000 } })).status, 403);
  });
});

describe('Kabinet', () => {
  test('manzillar: qo‘shish, noto‘g‘ri hudud rad etiladi, o‘chirish', async () => {
    const u = await register('Manzilli');
    const a = await api('POST', '/account/addresses', { token: u.token, body: { label: 'Uy', regionId: 'samarqand', districtId: 'urgut', street: 'Navoiy 12' } });
    assert.equal(a.status, 201); assert.equal(a.json.districtName, 'Urgut');
    assert.equal((await api('POST', '/account/addresses', { token: u.token, body: { label: 'X', regionId: 'yoq', districtId: 'urgut', street: '12345' } })).status, 400);
    assert.equal((await api('DELETE', '/account/addresses/not-a-uuid', { token: u.token })).status, 404);
    assert.equal((await api('DELETE', `/account/addresses/${a.json.id}`, { token: u.token })).status, 204);
  });
  test('sevimlilar: qayta qo‘shish xato bermaydi, mavjud bo‘lmagan mahsulot 404', async () => {
    const u = await register('Sevimli');
    assert.equal((await api('PUT', '/account/favorites/p001', { token: u.token })).status, 204);
    assert.equal((await api('PUT', '/account/favorites/p001', { token: u.token })).status, 204);
    assert.deepEqual((await api('GET', '/account/favorites/ids', { token: u.token })).json.ids, ['p001']);
    assert.equal((await api('PUT', '/account/favorites/yoq', { token: u.token })).status, 404);
  });
  test('kabinet endpointlari tokensiz yopiq', async () => {
    assert.equal((await api('GET', '/account/orders')).status, 401);
  });
});

describe('Admin panel', () => {
  let admin = '';
  before(async () => { admin = await login(ADMIN.phone, ADMIN.password); });

  test('oddiy mijoz admin endpointlariga kira olmaydi', async () => {
    const c = await register('Oddiy');
    for (const p of ['/admin/stats', '/admin/products', '/admin/orders', '/admin/customers']) assert.equal((await api('GET', p, { token: c.token })).status, 403, p);
    assert.equal((await api('GET', '/admin/stats')).status, 401);
  });
  test('statistika', async () => {
    const r = await api('GET', '/admin/stats', { token: admin });
    assert.equal(r.json.daily.length, 30);
    assert.equal(r.json.totals.products, 24);
  });
  test('kategoriya: ichki kategoriya, sikl taqiqlanadi, to‘la kategoriya o‘chmaydi', async () => {
    const r = await api('POST', '/admin/categories', { token: admin, body: { nameUz: 'Planshetlar', nameRu: 'Планшеты', nameEn: 'Tablets', icon: '📲', parentId: 'phones' } });
    assert.equal(r.status, 201); assert.equal(r.json.id, 'tablets');
    assert.equal((await api('PATCH', '/admin/categories/phones', { token: admin, body: { parentId: 'tablets' } })).status, 400);
    assert.equal((await api('PATCH', '/admin/categories/tablets', { token: admin, body: { parentId: 'tablets' } })).status, 400);
    assert.equal((await api('DELETE', '/admin/categories/phones', { token: admin })).status, 409);
  });

  const P = { nameUz: 'Test planshet', nameRu: 'Тест', nameEn: 'Test tablet', descriptionUz: 'Tavsif', descriptionRu: 'Описание', descriptionEn: 'Desc', type: 'Tablet', categoryId: 'tablets', brand: 'TestBrand', price: 1_000_000, discountPercent: 20, stock: 4, image: '/img/products/p001.svg', isActive: true };
  let pid = '';
  test('mahsulot: chegirmali narx serverda hisoblanadi', async () => {
    const r = await api('POST', '/admin/products', { token: admin, body: P });
    assert.equal(r.status, 201); assert.equal(r.json.price, 800_000); assert.equal(r.json.oldPrice, 1_000_000);
    pid = r.json.id;
    assert.equal((await api('GET', `/products/${pid}`)).status, 200);
    const noDisc = await api('PATCH', `/admin/products/${pid}`, { token: admin, body: { discountPercent: 0 } });
    assert.equal(noDisc.json.price, 1_000_000); assert.equal(noDisc.json.oldPrice, null);
  });
  test('mahsulot: noto‘g‘ri ma’lumot rad etiladi (narx, rasm manzili, kategoriya)', async () => {
    assert.equal((await api('POST', '/admin/products', { token: admin, body: { ...P, price: -5 } })).status, 400);
    assert.equal((await api('POST', '/admin/products', { token: admin, body: { ...P, image: 'javascript:alert(1)' } })).status, 400);
    assert.equal((await api('POST', '/admin/products', { token: admin, body: { ...P, categoryId: 'yoq' } })).status, 400);
  });
  test('ichki kategoriya mahsuloti ota kategoriya filtrida ham chiqadi; arxivlangani do‘kondan yo‘qoladi', async () => {
    assert.ok((await api('GET', '/products?category=phones&limit=48')).json.items.some((p: any) => p.id === pid));
    await api('PATCH', `/admin/products/${pid}`, { token: admin, body: { isActive: false } });
    assert.equal((await api('GET', `/products/${pid}`)).status, 404);
    assert.ok(!(await api('GET', '/products?q=Test+planshet')).json.items.some((p: any) => p.id === pid));
    await api('PATCH', `/admin/products/${pid}`, { token: admin, body: { isActive: true, stock: 4 } });
  });
  test('rasm yuklash: haqiqiy PNG ok; soxta PNG, SVG va 2 MB dan katta fayl rad etiladi', async () => {
    const ok = await upload(admin, png(), 'a.png', 'image/png');
    assert.equal(ok.status, 201);
    const served = await fetch(`http://localhost:${PORT}${ok.json.url}`);
    assert.equal(served.headers.get('content-type'), 'image/png');
    assert.equal(served.headers.get('x-content-type-options'), 'nosniff');
    assert.equal((await upload(admin, '<svg onload=alert(1)>', 'x.png', 'image/png')).status, 400, 'kengaytma emas, ichidagi baytlar tekshiriladi');
    assert.equal((await upload(admin, '<svg xmlns="http://www.w3.org/2000/svg"/>', 'x.svg', 'image/svg+xml')).status, 400);
    assert.equal((await upload(admin, Buffer.concat([png(), Buffer.alloc(3 * 1024 * 1024)]), 'big.png', 'image/png')).status, 413);
  });

  test('CSV import: tekshiruv, xatolar qator raqami bilan, to‘g‘ri bo‘lsa hammasi yoziladi, bittasi xato bo‘lsa hech biri', async () => {
    const head = 'nameUz,nameRu,nameEn,descriptionUz,descriptionRu,descriptionEn,type,categoryId,brand,price,discountPercent,stock,image,isActive';
    const good = (n: string) => `${n},${n},${n},"Tavsif, vergul bilan",Описание,Desc,laptop,Noutbuklar,CsvBrand,"3 000 000",10,5,,true`;
    const bad = `Xato,Xato,Xato,t,t,t,x,yoq-kategoriya,B,-5,200,5,javascript:alert(1),true`;
    const before = (await api('GET', '/admin/products?q=CsvBrand', { token: admin })).json.total;

    const dry = await csvUpload(admin, [head, good('CSV Bir'), good('CSV Ikki')].join('\n'), true);
    assert.equal(dry.json.ok, true); assert.equal(dry.json.valid, 2); assert.equal(dry.json.imported, 0);
    assert.equal((await api('GET', '/admin/products?q=CsvBrand', { token: admin })).json.total, before, 'dryRun hech narsa yozmasligi kerak');

    const mixed = await csvUpload(admin, [head, good('CSV Uch'), bad].join('\n'));
    assert.equal(mixed.json.ok, false);
    assert.equal(mixed.json.errors[0].row, 3, 'xato 3-qatorda (1-sarlavha)');
    assert.ok(mixed.json.errors[0].errors.length >= 3);
    assert.equal((await api('GET', '/admin/products?q=CsvBrand', { token: admin })).json.total, before, 'xato bo‘lsa, to‘g‘ri qatorlar ham yozilmaydi');

    const ok = await csvUpload(admin, '\uFEFF' + [head.replaceAll(',', ';'), good('CSV To‘rt').replaceAll('","', '"|"').replace(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/g, ';').replace('|', ',')].join('\r\n'));
    assert.equal(ok.json.ok, true, JSON.stringify(ok.json));
    const list = (await api('GET', '/admin/products?q=CsvBrand', { token: admin })).json;
    assert.equal(list.total, before + 1);
    const p = list.items[0];
    assert.equal(p.price, 2_700_000, '3 000 000 dan 10% chegirma'); assert.equal(p.categoryId, 'laptops', 'kategoriya nomi bilan topildi'); assert.equal(p.image, '/img/placeholder.svg');
    assert.equal((await csvUpload(admin, 'a,b\n1,2')).status, 400, 'ustunlar yetishmasa 400');
    const c = await register('Oddiy CSV'); assert.equal((await csvUpload(c.token, [head, good('X')].join('\n'))).status, 403);
    assert.equal((await csvUpload(admin, [head, ...Array.from({ length: 501 }, (_, i) => good('Ko‘p' + i))].join('\n'))).status, 400, '500 qatordan ko‘p rad etiladi');
  });
  test('buyurtma holatlari: sakrab bo‘lmaydi, kuryer cheklangan, bekor qilinsa ombor qaytadi', async () => {
    const c = await register('Mijoz Holat');
    const mk = async (id: string) => (await api('POST', '/orders', { token: c.token, body: orderBody(id, 2, c.phone) })).json.id as string;
    const oid = await mk(pid);
    const set = (id: string, status: string, token = admin) => api('PATCH', `/admin/orders/${id}/status`, { token, body: { status } });
    assert.equal((await set(oid, 'ON_THE_WAY')).status, 409, 'PLACED -> ON_THE_WAY mumkin emas');
    for (const s of ['CONFIRMED', 'PREPARING', 'HANDED_TO_COURIER']) assert.equal((await set(oid, s)).status, 200);

    const courier = await register('Kuryer');
    assert.equal((await api('POST', '/admin/staff', { token: admin, body: { phone: courier.phone, role: 'COURIER' } })).status, 201);
    const ct = await login(courier.phone);
    assert.equal((await api('GET', '/admin/products', { token: ct })).status, 403, 'kuryer mahsulotlarni ko‘rmaydi');
    assert.equal((await api('GET', '/admin/orders', { token: ct })).status, 200);
    assert.equal((await set(oid, 'CANCELLED', ct)).status, 403, 'kuryer bekor qila olmaydi');
    assert.equal((await set(oid, 'ON_THE_WAY', ct)).status, 200);
    assert.equal((await set(oid, 'DELIVERED', ct)).status, 200);
    assert.equal((await set(oid, 'CANCELLED')).status, 409, 'yetkazilgan buyurtma bekor bo‘lmaydi');

    const o2 = await mk('p001');
    const stock0 = (await api('GET', '/products/p001')).json.stock;
    assert.equal((await set(o2, 'CANCELLED')).status, 200);
    assert.equal((await api('GET', '/products/p001')).json.stock, stock0 + 2, 'bekor qilinganda 2 dona omborga qaytishi kerak');
    assert.equal((await set(o2, 'CANCELLED')).status, 409, 'ikki marta bekor qilib bo‘lmaydi (ombor ikki marta qaytmaydi)');
  });
  test('buyurtmalarda ishlatilgan mahsulotni o‘chirib bo‘lmaydi, ishlatilmaganini mumkin', async () => {
    const r = await api('DELETE', `/admin/products/${pid}`, { token: admin });
    assert.equal(r.status, 409); assert.equal(r.json.code, 'PRODUCT_IN_USE');
    const tmp = (await api('POST', '/admin/products', { token: admin, body: { ...P, nameUz: 'Vaqtincha' } })).json.id;
    assert.equal((await api('DELETE', `/admin/products/${tmp}`, { token: admin })).status, 204);
  });

  test('rollar: har biri faqat o‘ziga tegishlini qila oladi', async () => {
    const pm = await register('Mahsulot Menejer'); const sup = await register('Operator'); const adm = await register('Oddiy Admin');
    for (const [u, role] of [[pm, 'PRODUCT_MANAGER'], [sup, 'SUPPORT'], [adm, 'ADMIN']] as const) assert.equal((await api('POST', '/admin/staff', { token: admin, body: { phone: u.phone, role } })).status, 201);
    const [pt, st, at] = await Promise.all([login(pm.phone), login(sup.phone), login(adm.phone)]);
    assert.equal((await api('POST', '/admin/products', { token: pt, body: P })).status, 201);
    assert.equal((await api('GET', '/admin/orders', { token: pt })).status, 403);
    assert.equal((await api('GET', '/admin/stats', { token: pt })).status, 403);
    assert.equal((await api('GET', '/admin/customers', { token: st })).status, 200);
    assert.equal((await api('PATCH', '/admin/orders/SV-00000000/status', { token: st, body: { status: 'CONFIRMED' } })).status, 403);
    assert.equal((await api('GET', '/admin/stats', { token: at })).status, 200);
    assert.equal((await api('GET', '/admin/staff', { token: at })).status, 403, 'Admin xodimlarni boshqara olmaydi');
    // lavozimdan olinsa, ESKI token bilan ham darhol kirish yopiladi
    assert.equal((await api('PATCH', `/admin/staff/${adm.id}`, { token: admin, body: { role: 'CUSTOMER' } })).status, 200);
    assert.equal((await api('GET', '/admin/stats', { token: at })).status, 403);
  });
  test('xodim qoidalari: o‘z rolingni o‘zgartirib bo‘lmaydi, oxirgi Super Admin olib tashlanmaydi', async () => {
    const me = (await api('GET', '/admin/me', { token: admin })).json;
    assert.ok(me.permissions.includes('staff:manage'));
    assert.equal((await api('PATCH', `/admin/staff/${me.id}`, { token: admin, body: { role: 'ADMIN' } })).status, 400);
    const second = await register('Ikkinchi Super');
    await api('POST', '/admin/staff', { token: admin, body: { phone: second.phone, role: 'SUPER_ADMIN' } });
    const t2 = await login(second.phone);
    assert.equal((await api('PATCH', `/admin/staff/${me.id}`, { token: t2, body: { role: 'ADMIN' } })).status, 200);
    // endi t2 yagona Super Admin; boshqa Super Admin o'zi bo'lmasa, uni tushirish mumkin emas
    const third = await register('Uchinchi');
    await api('POST', '/admin/staff', { token: t2, body: { phone: third.phone, role: 'ADMIN' } });
    const me2 = (await api('GET', '/admin/me', { token: t2 })).json;
    assert.equal((await api('PATCH', `/admin/staff/${me2.id}`, { token: t2, body: { role: 'ADMIN' } })).status, 400, 'o‘zini tushira olmaydi');
    await api('PATCH', `/admin/staff/${me.id}`, { token: t2, body: { role: 'SUPER_ADMIN' } }); // birinchisini qayta tiklaymiz
  });
  test('mijozlar ro‘yxati va audit jurnali', async () => {
    const c = await api('GET', '/admin/customers?q=Mijoz', { token: admin });
    assert.ok(c.json.total >= 1 && c.json.items[0].ordersCount >= 1);
    const actions = new Set((await api('GET', '/admin/audit', { token: admin })).json.items.map((i: any) => i.action));
    for (const a of ['product.create', 'order.status', 'staff.role', 'category.create']) assert.ok(actions.has(a), `audit: ${a}`);
  });
});

describe('Himoya', () => {
  test('qidiruv endpointida rate limit ishlaydi (daqiqasiga 60 ta, undan ortig‘i 429)', async () => {
    const codes = await Promise.all(Array.from({ length: 75 }, () => api('GET', '/products?limit=1').then((r) => r.status)));
    assert.ok(codes.includes(429), 'limit oshganda 429 qaytishi kerak');
    assert.ok(codes.filter((c) => c === 200).length >= 15);
  });
});
