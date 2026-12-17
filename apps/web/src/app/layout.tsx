import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/manrope';
import './globals.css';
import { Providers } from '@/components/providers';
import { Chrome } from '@/components/layout/Chrome';
import { siteConfig } from '@/config/site';

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  applicationName: siteConfig.name,
  openGraph: { siteName: siteConfig.name, locale: 'uz_UZ', type: 'website' },
  twitter: { card: 'summary_large_image' },
  appleWebApp: { capable: true, title: siteConfig.name, statusBarStyle: 'black-translucent' },
  title: { default: `${siteConfig.name} — O‘zbekiston bo‘ylab onlayn xarid`, template: `%s | ${siteConfig.name}` },
  description: 'Telefon, noutbuk, uy jihozlari va kiyim-kechak. O‘zbekistonning barcha hududlariga yetkazib berish.',
};

export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: dark)', color: '#080b17' }, { media: '(prefers-color-scheme: light)', color: '#f5f6fb' }] };

// Sahifa yuklanishidan oldin mavzuni qo'yadi (oq yalt etib ko'rinishining oldini oladi)
const themeScript = `(function(){try{var s=(JSON.parse(localStorage.getItem('savat-settings')||'{}')).state||{};var d=document.documentElement;var t=s.theme||'system';if(t==='system')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';d.dataset.theme=t;d.dataset.brand=s.brand||'ocean';if(s.lang)d.lang=s.lang;}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz" data-theme="light" data-brand="ocean" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers>
          <Chrome>{children}</Chrome>
        </Providers>
      </body>
    </html>
  );
}
