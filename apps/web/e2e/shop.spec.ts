import { expect, test } from '@playwright/test';
import { register, uniquePhone } from './helpers';

test.describe('Do‘kon', () => {
  test('bosh sahifa: kategoriyalar va mahsulotlar API dan yuklanadi', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('a[href^="/products?category="]').first()).toBeVisible();
    await expect(page.locator('article').first()).toBeVisible();
  });

  test('mavjud bo‘lmagan sahifa chiroyli 404 ko‘rsatadi', async ({ page }) => {
    const res = await page.goto('/yoq-sahifa');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Bu sahifa topilmadi' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Bosh sahifaga' })).toBeVisible();
  });

  test('filtr holati URL da saqlanadi va sahifa yangilanganda tiklanadi', async ({ page }) => {
    await page.goto('/products?discount=true&sort=price_asc');
    await expect(page.locator('article').first()).toBeVisible();
    const prices = await page.locator('article p.text-lg').allInnerTexts();
    const nums = prices.map((p) => Number(p.replace(/\D/g, '')));
    expect(nums.length).toBeGreaterThan(1);
    expect(nums).toEqual([...nums].sort((a, b) => a - b));
    await page.reload();
    await expect(page.locator('select').first()).toHaveValue('price_asc');
  });

  test('tilni almashtirish matnlarni o‘zgartiradi va eslab qoladi', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Sozlamalar').click();
    await page.getByRole('button', { name: 'RU', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Товары' }).first()).toBeVisible();
    await page.reload();
    await expect(page.getByRole('link', { name: 'Товары' }).first()).toBeVisible();
  });

  test('mehmon sifatida to‘liq xarid: savatcha, checkout, buyurtma, kuzatish', async ({ page }) => {
    await page.goto('/products?inStock=true');
    await page.locator('article h3 a').first().click();
    await page.getByRole('button', { name: /Savatchaga/ }).first().click();
    await page.goto('/checkout');
    await page.getByRole('button', { name: 'Buyurtmani tasdiqlash' }).click();
    await expect(page.locator('form [role=alert]').first()).toBeVisible(); // bo'sh forma xato ko'rsatadi
    const phone = uniquePhone();
    await page.fill('#name', 'Ali Valiyev');
    await page.locator('#phone').fill(phone);
    await page.selectOption('#region', 'samarqand');
    await page.selectOption('#district', 'urgut');
    await page.fill('#address', 'Navoiy ko‘chasi, 12-uy');
    await page.getByRole('button', { name: 'Buyurtmani tasdiqlash' }).click();
    await expect(page).toHaveURL(/\/orders\/SV-\d+/);
    await expect(page.getByText('Buyurtmangiz qabul qilindi')).toBeVisible();
    const id = page.url().match(/SV-\d+/)![0];

    // savatcha tozalandi
    await page.goto('/checkout');
    await expect(page.getByText('Savatchangiz bo‘sh')).toBeVisible();

    // telefon bilan kuzatish
    await page.evaluate(() => sessionStorage.clear());
    await page.goto('/orders');
    await page.fill('#oid', id);
    await page.locator('#ophone').fill(phone);
    await page.getByRole('button', { name: 'Topish' }).click();
    await expect(page.getByRole('heading', { name: id })).toBeVisible();
  });

  test('ro‘yxatdan o‘tish, sevimli, sessiya yangilashdan keyin saqlanadi, chiqish', async ({ page }) => {
    await register(page);
    await page.locator('article button[aria-pressed]').first().click();
    await expect(page.locator('article button[aria-pressed=true]')).toHaveCount(1);
    await page.reload();
    await expect(page.locator('header a[aria-label="Kabinet"]')).toBeVisible(); // HttpOnly cookie orqali tiklandi
    await expect(page.locator('article button[aria-pressed=true]')).toHaveCount(1);
    await page.goto('/account/settings');
    await page.getByRole('button', { name: 'Chiqish' }).click();
    await expect(page.locator('header a[href="/login"]')).toBeVisible();
    await page.goto('/account');
    await expect(page).toHaveURL(/\/login\?next=/);
  });
});
