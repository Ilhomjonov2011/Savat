import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Savat: O‘zbekiston bo‘ylab onlayn xarid',
    short_name: 'Savat',
    description: 'Telefon, noutbuk, uy jihozlari va kiyim-kechak. O‘zbekistonning barcha hududlariga yetkazib berish.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#080b17',
    theme_color: '#080b17',
    lang: 'uz',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
