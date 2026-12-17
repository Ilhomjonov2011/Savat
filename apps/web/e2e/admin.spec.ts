import { expect, test } from '@playwright/test';
import { register } from './helpers';

const phone = process.env.E2E_ADMIN_PHONE?.replace(/\D/g, '').replace(/^998/, '');
const password = process.env.E2E_ADMIN_PASSWORD;

test.describe('Admin panel', () => {
  test('mehmon /admin ga kirsa, login sahifasiga yo‘naltiriladi', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/login\?next=%2Fadmin/);
  });

  test('oddiy mijoz admin panelni ko‘ra olmaydi', async ({ page }) => {
    await register(page, 'Oddiy Mijoz', '/admin');
    await expect(page.getByText('Ruxsat yo‘q')).toBeVisible();
  });

  test('admin: boshqaruv paneli, mahsulot formasi tekshiruvi, kategoriyalar', async ({ page }) => {
    test.skip(!phone || !password, 'E2E_ADMIN_PHONE va E2E_ADMIN_PASSWORD berilmagan');
    await page.goto('/login?next=/admin');
    await page.locator('#phone').fill(phone!);
    await page.fill('#password', password!);
    await page.locator('form button[type=submit]').click();
    await expect(page.getByRole('heading', { name: 'Boshqaruv paneli' })).toBeVisible();
    await expect(page.locator('.recharts-surface').first()).toBeVisible();
    await expect(page.locator('header a[href="/products"]')).toHaveCount(0); // admin o'z maketiga ega

    await page.goto('/admin/products/new');
    await page.getByRole('button', { name: 'Saqlash' }).click();
    expect(await page.locator('form [role=alert]').count()).toBeGreaterThanOrEqual(8);

    await page.goto('/admin/categories');
    await expect(page.getByRole('button', { name: 'Kategoriya qo‘shish' })).toBeVisible();
    await page.goto('/admin/orders');
    await expect(page.getByRole('heading', { name: 'Buyurtmalar' })).toBeVisible();
  });
});
