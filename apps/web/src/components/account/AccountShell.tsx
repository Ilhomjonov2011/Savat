'use client';

import { Heart, LayoutDashboard, LogOut, MapPin, Package, Settings } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useLogout } from '@/components/auth/useLogout';
import { Skeleton } from '@/components/ui/Skeleton';
import { useT } from '@/i18n';
import { cn } from '@/lib/cn';
import { useAuth } from '@/store/auth';

export function AccountShell({ children }: { children: React.ReactNode }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const { status, user } = useAuth();
  const logout = useLogout();

  // Himoyalangan sahifa: kirmagan bo'lsa login'ga yuboramiz va qaytib shu yerga keladi
  useEffect(() => { if (status === 'guest') router.replace(`/login?next=${encodeURIComponent(pathname)}`); }, [status, pathname, router]);

  if (status !== 'authed' || !user) return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6"><Skeleton className="h-96" /></div>;

  const nav = [
    { href: '/account', label: t.account.nav.overview, icon: LayoutDashboard },
    { href: '/account/orders', label: t.account.nav.orders, icon: Package },
    { href: '/account/addresses', label: t.account.nav.addresses, icon: MapPin },
    { href: '/account/favorites', label: t.account.nav.favorites, icon: Heart },
    { href: '/account/settings', label: t.account.nav.settings, icon: Settings },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="grid items-start gap-8 lg:grid-cols-[17rem_1fr]">
        <aside className="rounded-3xl border border-line bg-surface p-4 lg:sticky lg:top-24">
          <div className="mb-4 flex items-center gap-3 border-b border-line pb-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-lg font-extrabold text-on-primary">{user.name.trim().charAt(0).toUpperCase()}</span>
            <div className="min-w-0"><p className="truncate font-extrabold">{user.name}</p><p className="truncate text-sm text-muted">+{user.phone}</p></div>
          </div>
          <nav className="flex gap-1 overflow-x-auto no-scrollbar lg:flex-col">
            {nav.map(({ href, label, icon: Icon }) => {
              const active = href === '/account' ? pathname === href : pathname.startsWith(href);
              return (
                <Link key={href} href={href} className={cn('flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition', active ? 'bg-primary/12 text-primary' : 'text-muted hover:bg-surface-2 hover:text-ink')}>
                  <Icon size={18} />{label}
                </Link>
              );
            })}
            <button onClick={logout} className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-muted transition hover:bg-accent/12 hover:text-accent lg:mt-2 lg:border-t lg:border-line lg:pt-4">
              <LogOut size={18} />{t.auth.logout}
            </button>
          </nav>
        </aside>
        <section className="min-w-0">{children}</section>
      </div>
    </div>
  );
}
