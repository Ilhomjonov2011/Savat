import { defineConfig } from '@playwright/test';

// Ishga tushirish: avval sayt va API ishlab turishi kerak (npm run dev), keyin:
//   npm run test:e2e -w apps/web
// Admin testlari uchun: E2E_ADMIN_PHONE va E2E_ADMIN_PASSWORD muhit o'zgaruvchilari.
export default defineConfig({
  testDir: './e2e',
  workers: 1, // API rate limit bor, shuning uchun ketma-ket
  retries: 0,
  timeout: 45_000,
  reporter: [['list']],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000',
    viewport: { width: 1280, height: 860 },
    colorScheme: 'dark',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
    trace: 'retain-on-failure',
  },
});
