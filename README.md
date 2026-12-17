# Savat: O‘zbekiston bo‘ylab E-commerce platforma

Next.js 15 (sayt) + NestJS 11 (backend) + PostgreSQL (Drizzle ORM). Monorepo: `apps/web`, `apps/api`.

**To‘liq qo‘llanma (ishga tushirish, ma’lumot joylash, internetga chiqarish, zaxira): [QOLLANMA.md](./QOLLANMA.md)**

## Tez boshlash

```bash
npm install
npm run db:up        # PostgreSQL (Docker kerak)
npm run db:setup     # jadvallar + test mahsulotlar + admin (apps/api/.env dagi ADMIN_* bilan)
npm run dev          # sayt :3000, backend :4000
```
Sayt: http://localhost:3000 · Admin: http://localhost:3000/admin · Swagger: http://localhost:4000/api/docs

`apps/api/.env` faylida admin ma’lumotlari bor: **uni hech kimga yubormang va GitHub'ga yuklamang.**

## Testlar

```bash
npm run test:e2e -w apps/api     # backend: 40 test (alohida toza bazada)
npm run test:e2e -w apps/web     # brauzer: 16 test (sayt ishlab turganda; npx playwright install chromium)
```

## Imkoniyatlar

- **Do‘kon:** promokodlar, faqat haridorlar yozadigan sharhlar va reyting, UZ/RU/EN, Light/Dark/Device rejimi, brend rangini tanlash, qidiruv va filtrlar (URL'da saqlanadi), mahsulot sahifasi, savatcha, 14 hudud va tumanlar bilan checkout, buyurtma kuzatish, kabinet (buyurtmalar, manzillar, sevimlilar), 404 va xatolik sahifalari
- **Admin panel:** statistika va grafiklar, mahsulotlar (rasm yuklash, chegirma, **CSV orqali ommaviy yuklash**), ichma-ich kategoriyalar, buyurtmalar, mijozlar, **kuponlar**, **sharhlar moderatsiyasi**, **yetkazish narxlari va tumanlar**, 7 ta rol, audit jurnali
- **Xavfsizlik:** Argon2id, HttpOnly cookie + rotatsiyalanadigan refresh token, rate limit, narx va ombor serverda, tranzaksiya va qulflash, rolni har so‘rovda bazadan tekshirish, rasm yuklashda haqiqiy fayl turi tekshiruvi, xavfsizlik sarlavhalari
- **PWA:** telefonga o‘rnatiladi, oflayn ekran (shaxsiy sahifalar hech qachon keshlanmaydi)
- **SEO:** sitemap, robots, har mahsulotga title/OpenGraph va JSON-LD
- **Deploy:** serverda bitta buyruq `sudo ./deploy.sh` (Docker, avtomatik HTTPS, admin, kunlik zaxira). Batafsil: QOLLANMA.md, 8-bo‘lim

> **Nega Prisma emas, Drizzle?** Rejada Prisma ko‘rsatilgan edi. Ishlab chiqish muhitimda Prisma'ning dvigatel fayllarini yuklab bo‘lmadi, ya’ni uni sinab ko‘ra olmasdim. Drizzle to‘liq TypeScript, SQL migratsiyali va haqiqiy PostgreSQL'da sinab chiqildi.

Hali yo‘q narsalarning halol ro‘yxati: QOLLANMA.md, 11-bo‘lim.
