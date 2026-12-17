'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Search, ShoppingCart, User, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from '@/components/ui/Logo';
import { useT } from '@/i18n';
import { cn } from '@/lib/cn';
import { useAuth } from '@/store/auth';
import { selectCount, useCart } from '@/store/cart';
import { SettingsMenu } from './SettingsMenu';

export function Header() {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState('');
  const count = useCart(selectCount);
  const user = useAuth((s) => s.user);
  const authStatus = useAuth((s) => s.status);
  const setCartOpen = useCart((s) => s.setOpen);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => setMenu(false), [pathname]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(q.trim() ? `/products?q=${encodeURIComponent(q.trim())}` : '/products');
    setMenu(false);
  };

  const nav = [
    { href: '/', label: t.nav.home },
    { href: '/products', label: t.nav.products },
    { href: '/products?discount=true', label: t.nav.deals },
    { href: '/orders', label: t.nav.track },
  ];

  const search = (
    <form onSubmit={submit} className="group relative w-full">
      <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted transition group-focus-within:text-primary" />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.header.search} aria-label={t.header.searchBtn} className="h-11 w-full rounded-xl border border-line bg-surface-2 pl-10 pr-3 text-sm outline-none transition placeholder:text-muted focus:border-primary focus:bg-surface focus:ring-4 focus:ring-primary/15" />
    </form>
  );

  return (
    <header className={cn('sticky top-0 z-40 border-b transition-all duration-300', scrolled ? 'border-line bg-bg/80 shadow-card backdrop-blur-xl' : 'border-transparent bg-bg')}>
      <div className={cn('mx-auto flex max-w-7xl items-center gap-3 px-4 transition-all duration-300 sm:px-6', scrolled ? 'h-16' : 'h-20')}>
        <Logo size={scrolled ? 34 : 40} />
        <nav className="ml-6 hidden items-center gap-1 lg:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="relative rounded-lg px-3 py-2 text-sm font-semibold text-muted transition hover:text-ink after:absolute after:inset-x-3 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:rounded after:bg-primary after:transition hover:after:scale-x-100">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="mx-2 hidden max-w-md flex-1 md:block">{search}</div>
        <div className="ml-auto flex items-center gap-1">
          <SettingsMenu />
          {authStatus !== 'loading' && (user ? (
            <Link href="/account" aria-label={t.header.account} title={user.name} className="grid size-10 place-items-center rounded-xl transition hover:bg-surface-2">
              <span className="grid size-8 place-items-center rounded-full bg-primary text-sm font-extrabold text-on-primary">{user.name.trim().charAt(0).toUpperCase()}</span>
            </Link>
          ) : (
            <Link href="/login" className="flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-bold transition hover:bg-surface-2 hover:text-primary">
              <User size={19} /><span className="hidden sm:inline">{t.header.login}</span>
            </Link>
          ))}
          <button onClick={() => setCartOpen(true)} aria-label={t.header.cart} className="group relative grid size-10 place-items-center rounded-xl transition hover:bg-surface-2 hover:text-primary">
            <ShoppingCart size={20} className="transition group-hover:-rotate-12" />
            <AnimatePresence>
              {count > 0 && (
                <motion.span key={count} initial={{ scale: 0.4 }} animate={{ scale: 1 }} className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-extrabold text-white">
                  {count}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
          <button onClick={() => setMenu((m) => !m)} aria-label={t.header.menu} className="grid size-10 place-items-center rounded-xl hover:bg-surface-2 lg:hidden">
            {menu ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menu && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-line bg-bg lg:hidden">
            <div className="space-y-3 p-4">
              <div className="md:hidden">{search}</div>
              {nav.map((n) => (
                <Link key={n.href} href={n.href} className="block rounded-xl px-3 py-3 font-bold hover:bg-surface-2">
                  {n.label}
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
