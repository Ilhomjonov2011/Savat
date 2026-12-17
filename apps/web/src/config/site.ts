// Brend nomini shu yerda o'zgartirsangiz, butun saytda o'zgaradi.
export const siteConfig = {
  name: 'Savat',
  domain: 'savat.uz',
  /** Sayt manzili: sitemap, Open Graph va canonical uchun. Production'da NEXT_PUBLIC_SITE_URL ni to'g'ri yozing. */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, ''),
  logo: '/img/logo-mark.png',
  phone: '+998 71 200 00 00',
  email: 'hello@savat.uz',
  /** Brauzerdan chaqiriladigan API manzili */
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api',
};

/** Server tomonda (sitemap, SEO) API ga ichki tarmoq orqali murojaat qilish uchun (Docker'da http://api:4000/api) */
export const serverApiUrl = process.env.API_INTERNAL_URL ?? siteConfig.apiUrl;
