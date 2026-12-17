import type { NextConfig } from 'next';
import path from 'node:path';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' }, // boshqa saytlar ichiga iframe qilib joylashtirishdan himoya (clickjacking)
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
];

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  output: 'standalone', // Docker uchun: faqat kerakli fayllar bilan kichik server
  outputFileTracingRoot: path.join(__dirname, '../../'), // monorepo ildizi
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // Service worker faylini brauzer uzoq keshlamasligi kerak: yangilanish darhol yetib borsin
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }, { key: 'Service-Worker-Allowed', value: '/' }] },
    ];
  },
};

export default config;
