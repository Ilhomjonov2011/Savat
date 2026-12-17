'use client';

import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import { siteConfig } from '@/config/site';
import { useT } from '@/i18n';
import { InstallButton } from './InstallButton';

export function Footer() {
  const t = useT();
  const link = 'text-muted transition hover:text-primary hover:translate-x-0.5 inline-block';
  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-muted">{t.footer.tagline}</p>
          <InstallButton />
        </div>
        <div className="space-y-3 text-sm">
          <h4 className="font-extrabold">{t.footer.shop}</h4>
          <Link className={link} href="/products">{t.footer.links.products}</Link><br />
          <Link className={link} href="/products?discount=true">{t.footer.links.deals}</Link>
        </div>
        <div className="space-y-3 text-sm">
          <h4 className="font-extrabold">{t.footer.help}</h4>
          <span className="text-muted">{t.footer.links.delivery}</span><br />
          <span className="text-muted">{t.footer.links.returns}</span>
        </div>
        <div className="space-y-3 text-sm">
          <h4 className="font-extrabold">{t.footer.contact}</h4>
          <a className={link} href={`tel:${siteConfig.phone.replace(/\s/g, '')}`}>{siteConfig.phone}</a><br />
          <a className={link} href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>
        </div>
      </div>
      <div className="border-t border-line py-5 text-center text-sm text-muted">© {new Date().getFullYear()} {siteConfig.name}. {t.footer.rights}</div>
    </footer>
  );
}
