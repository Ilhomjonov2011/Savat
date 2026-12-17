import { expect, test } from '@playwright/test';

// Service worker faqat production build'da (npm run build && npm start) ro'yxatdan o'tadi.
test.describe('PWA va SEO', () => {
  test('manifest, robots va sitemap mavjud', async ({ request }) => {
    const m = await (await request.get('/manifest.webmanifest')).json();
    expect(m.display).toBe('standalone');
    expect(m.icons.length).toBe(3);
    const robots = await (await request.get('/robots.txt')).text();
    expect(robots).toContain('Disallow: /admin');
    expect(robots).toContain('Sitemap:');
    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).toContain('<loc>');
  });

  test('mahsulot sahifasida strukturaviy ma’lumot (JSON-LD) bor', async ({ page, request }) => {
    const api = process.env.PLAYWRIGHT_API_URL ?? 'http://localhost:4000/api';
    const { items } = await (await request.get(`${api}/products?limit=1`)).json();
    await page.goto(`/products/${items[0].id}`);
    const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').first().innerText());
    expect(ld['@type']).toBe('Product');
    expect(ld.offers.priceCurrency).toBe('UZS');
  });

  test('internet uzilsa: ko‘rilgan sahifa ochiladi, ko‘rilmagani oflayn ekranga o‘tadi', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium');
    await page.goto('/');
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true)); // service worker faollashguncha kutamiz
    await page.goto('/products');
    await page.reload();
    await context.setOffline(true);
    await page.goto('/products');
    await expect(page.locator('header')).toBeVisible();
    await page.goto('/hech-qachon-ochilmagan-sahifa');
    await expect(page).toHaveURL(/\/offline/);
    await expect(page.getByText('Internet aloqasi yo‘q')).toBeVisible();
    await context.setOffline(false);
  });
});
