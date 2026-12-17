import { expect, type Page } from '@playwright/test';

export const uniquePhone = () => `9${String(Date.now()).slice(-8)}`; // 9 raqam (+998 dan keyin)

export async function register(page: Page, name = 'Test Foydalanuvchi', next = '/products') {
  const phone = uniquePhone();
  await page.goto(`/register?next=${encodeURIComponent(next)}`);
  await page.fill('#name', name);
  await page.locator('#phone').fill(phone);
  await page.fill('#password', 'Parol12345');
  await page.locator('form button[type=submit]').click();
  await expect(page.locator('header a[aria-label="Kabinet"]')).toBeVisible();
  return phone;
}
