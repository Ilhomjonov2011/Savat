import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { uniquePhone } from './helpers';

const API = process.env.PLAYWRIGHT_API_URL ?? 'http://localhost:4000/api';
const adminPhone = process.env.E2E_ADMIN_PHONE?.replace(/\D/g, '');
const adminPassword = process.env.E2E_ADMIN_PASSWORD;
test.skip(!adminPhone || !adminPassword, 'E2E_ADMIN_PHONE va E2E_ADMIN_PASSWORD kerak');

async function adminToken(request: APIRequestContext) {
  const r = await request.post(`${API}/auth/login`, { data: { phone: adminPhone, password: adminPassword } });
  return (await r.json()).accessToken as string;
}
const auth = (t: string) => ({ authorization: `Bearer ${t}` });

async function uiLogin(page: Page, phone: string, password: string, next = '/') {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.locator('#phone').fill(phone.replace(/^998/, ''));
  await page.fill('#password', password);
  await page.locator('form button[type=submit]').click();
}

test.describe('Yangi imkoniyatlar', () => {
  test('admin: CSV orqali ommaviy yuklash (tekshirish, xato qatorlar, yuklash)', async ({ page, request }) => {
    const brand = `E2EBrand${Date.now()}`;
    const header = 'nameUz,nameRu,nameEn,descriptionUz,descriptionRu,descriptionEn,type,categoryId,brand,price,discountPercent,stock,image,isActive';
    const row = (n: string) => `${n},${n},${n},Tavsif,Описание,Desc,laptop,Noutbuklar,${brand},1500000,10,5,,true`;
    await uiLogin(page, adminPhone!, adminPassword!, '/admin/products/import');
    await expect(page.getByRole('heading', { name: 'CSV orqali ommaviy yuklash' })).toBeVisible();

    // 1) xatoli fayl: hech narsa yuklanmaydi, qator raqami ko‘rsatiladi
    await page.setInputFiles('input[type=file]', { name: 'xato.csv', mimeType: 'text/csv', buffer: Buffer.from([header, row('E2E Bir'), 'Xato,Xato,Xato,t,t,t,x,yoq,B,-5,200,5,,true'].join('\n')) });
    await page.getByRole('button', { name: 'Tekshirish' }).click();
    await expect(page.getByText('1 ta qatorda xato bor')).toBeVisible();
    await expect(page.getByText('3-qator:')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Yuklash' })).toBeDisabled();

    // 2) to‘g‘ri fayl
    await page.setInputFiles('input[type=file]', { name: 'togri.csv', mimeType: 'text/csv', buffer: Buffer.from([header, row('E2E Bir'), row('E2E Ikki')].join('\n')) });
    await page.getByRole('button', { name: 'Tekshirish' }).click();
    await expect(page.getByText('2 ta mahsulot yuklashga tayyor')).toBeVisible();
    await page.getByRole('button', { name: 'Yuklash', exact: true }).click();
    await expect(page.getByText('2 ta mahsulot qo‘shildi.')).toBeVisible();

    // tozalash
    const token = await adminToken(request);
    const list = await (await request.get(`${API}/admin/products?q=${brand}`, { headers: auth(token) })).json();
    expect(list.total).toBe(2);
    for (const p of list.items) await request.delete(`${API}/admin/products/${p.id}`, { headers: auth(token) });
  });

  test('promokod: checkout’da chegirma ko‘rinadi va buyurtmada saqlanadi', async ({ page, request }) => {
    const token = await adminToken(request);
    const code = `E2E${Date.now().toString(36).toUpperCase()}`;
    expect((await request.post(`${API}/admin/coupons`, { headers: auth(token), data: { code, type: 'percent', value: 10, minOrder: 0, isActive: true } })).status()).toBe(201);

    await page.goto('/products?inStock=true');
    await page.locator('article h3 a').first().click();
    await page.getByRole('button', { name: /Savatchaga/ }).first().click();
    await page.goto('/checkout');
    await page.getByPlaceholder('Kodni kiriting').fill('YOQ-KOD');
    await page.getByRole('button', { name: 'Qo‘llash' }).click();
    await expect(page.getByText('Bunday promokod yo‘q')).toBeVisible();

    await page.getByPlaceholder('Kodni kiriting').fill(code.toLowerCase());
    await page.getByRole('button', { name: 'Qo‘llash' }).click();
    await expect(page.getByText('Chegirma', { exact: true })).toBeVisible();
    await page.fill('#name', 'Kupon Sinov');
    await page.locator('#phone').fill(uniquePhone());
    await page.selectOption('#region', 'samarqand');
    await page.selectOption('#district', 'urgut');
    await page.fill('#address', 'Navoiy ko‘chasi, 12-uy');
    await page.getByRole('button', { name: 'Buyurtmani tasdiqlash' }).click();
    await expect(page).toHaveURL(/\/orders\/SV-\d+/);
    await expect(page.getByText(`Chegirma (${code})`)).toBeVisible();

    const coupon = (await (await request.get(`${API}/admin/coupons`, { headers: auth(token) })).json()).find((c: { code: string }) => c.code === code);
    expect(coupon.usedCount).toBe(1);
    await request.patch(`${API}/admin/coupons/${coupon.id}`, { headers: auth(token), data: { isActive: false } });
  });

  test('sharh: faqat yetkazib berilgan mahsulotga yoziladi va mahsulot sahifasida ko‘rinadi', async ({ page, request }) => {
    const token = await adminToken(request);
    const cleanup = async () => {
      // test yiqilsa ham qoldiq sharhlar qolmasligi uchun doim bajariladi
      const all = await (await request.get(`${API}/admin/reviews?limit=100`, { headers: auth(token) })).json();
      for (const r of all.items.filter((x: { author: string }) => x.author === 'Sharh Sinovchi')) await request.delete(`${API}/admin/reviews/${r.id}`, { headers: auth(token) });
    };
    await cleanup();
    try {
      const phone = `998${uniquePhone()}`;
      const reg = await request.post(`${API}/auth/register`, { data: { name: 'Sharh Sinovchi', phone, password: 'Parol12345' } });
      const user = await reg.json();
      const item = (await (await request.get(`${API}/products?inStock=true&limit=1&sort=newest`)).json()).items[0];

      await uiLogin(page, phone, 'Parol12345', `/products/${item.id}`);
      await expect(page.getByText('Sharhni faqat mahsulotni olgan mijozlar qoldira oladi.')).toBeVisible();

      const order = await (await request.post(`${API}/orders`, { headers: auth(user.accessToken), data: { customerName: 'Sharh Sinovchi', phone, regionId: 'toshkent-shahri', districtId: 'chilonzor', address: 'Test ko‘cha 1', method: 'standard', payment: 'cash', items: [{ productId: item.id, quantity: 1 }] } })).json();
      for (const s of ['CONFIRMED', 'PREPARING', 'HANDED_TO_COURIER', 'ON_THE_WAY', 'DELIVERED']) await request.patch(`${API}/admin/orders/${order.id}/status`, { headers: auth(token), data: { status: s } });

      await page.reload();
      await expect(page.getByRole('heading', { name: 'Sharh qoldiring' })).toBeVisible();
      await page.getByRole('radio', { name: '5' }).click();
      await page.getByPlaceholder(/Mahsulot haqida fikringiz/).fill('Sifati juda yaxshi, tavsiya qilaman!');
      await page.getByRole('button', { name: 'Sharhni yuborish' }).click();
      // sharh ro‘yxatda (li ichida) va "Sizning sharhingiz" blokida ko‘rinadi
      await expect(page.locator('li').getByText('Sifati juda yaxshi, tavsiya qilaman!')).toBeVisible();
      await expect(page.locator('li').getByText('Sharh S.')).toBeVisible(); // to‘liq ism emas, qisqartirilgan
      await expect(page.getByText('Sizning sharhingiz')).toBeVisible();
    } finally {
      await cleanup();
    }
  });

  test('admin: yetkazish narxini o‘zgartirish saqlanadi va do‘kon API sida ko‘rinadi', async ({ page, request }) => {
    await uiLogin(page, adminPhone!, adminPassword!, '/admin/delivery');
    await expect(page.getByRole('heading', { name: 'Yetkazish sozlamalari' })).toBeVisible();
    const fee = page.getByLabel('Jizzax viloyati: narx');
    const original = await fee.inputValue();
    await fee.fill('44000');
    const row = page.locator('li').filter({ has: page.getByLabel('Jizzax viloyati: narx') });
    await row.getByRole('button', { name: 'Saqlash' }).click();
    await expect(page.getByText('Jizzax viloyati: saqlandi')).toBeVisible();
    const regions = (await (await request.get(`${API}/delivery/regions`)).json()).regions;
    expect(regions.find((r: { id: string; fee: number }) => r.id === 'jizzax').fee).toBe(44000);
    await page.reload();
    await expect(page.getByLabel('Jizzax viloyati: narx')).toHaveValue('44000');
    // asl holatga qaytaramiz
    await page.getByLabel('Jizzax viloyati: narx').fill(original);
    await page.locator('li').filter({ has: page.getByLabel('Jizzax viloyati: narx') }).getByRole('button', { name: 'Saqlash' }).click();
    await expect(page.getByText('Jizzax viloyati: saqlandi')).toBeVisible();
  });
});
