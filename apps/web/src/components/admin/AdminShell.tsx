'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, FolderTree, LayoutDashboard, Menu, Package, MessageSquare, ScrollText, ShieldCheck, ShoppingBag, Ticket, Truck, Users, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Logo } from '@/components/ui/Logo';
import { Skeleton } from '@/components/ui/Skeleton';
import { SettingsMenu } from '@/components/layout/SettingsMenu';
import { ApiError } from '@/lib/api';
import { adminApi } from '@/lib/admin-api';
import { cn } from '@/lib/cn';
import { useAuth } from '@/store/auth';
import type { Permission } from '@/types/admin';
import { AdminCtx, Forbidden } from './AdminContext';
import { ROLE_LABELS } from './labels';

const NAV: { href: string; label: string; icon: typeof Package; perm: Permission }[] = [
  { href: '/admin', label: 'Boshqaruv paneli', icon: LayoutDashboard, perm: 'dashboard:view' },
  { href: '/admin/orders', label: 'Buyurtmalar', icon: ShoppingBag, perm: 'orders:read' },
  { href: '/admin/products', label: 'Mahsulotlar', icon: Package, perm: 'products:read' },
  { href: '/admin/categories', label: 'Kategoriyalar', icon: FolderTree, perm: 'products:read' },
  { href: '/admin/customers', label: 'Mijozlar', icon: Users, perm: 'customers:read' },
  { href: '/admin/coupons', label: 'Kuponlar', icon: Ticket, perm: 'coupons:manage' },
  { href: '/admin/reviews', label: 'Sharhlar', icon: MessageSquare, perm: 'reviews:moderate' },
  { href: '/admin/delivery', label: 'Yetkazish', icon: Truck, perm: 'delivery:manage' },
  { href: '/admin/staff', label: 'Xodimlar', icon: ShieldCheck, perm: 'staff:manage' },
  { href: '/admin/audit', label: 'Audit jurnali', icon: ScrollText, perm: 'staff:manage' },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const status = useAuth((s) => s.status);
  const [open, setOpen] = useState(false);

  useEffect(() => { if (status === 'guest') router.replace(`/login?next=${encodeURIComponent(pathname)}`); }, [status, pathname, router]);
  useEffect(() => setOpen(false), [pathname]);

  const meQ = useQuery({ queryKey: ['admin', 'me'], queryFn: adminApi.me, enabled: status === 'authed', retry: false, staleTime: 60_000 });
  const me = meQ.data;
  const items = useMemo(() => (me ? NAV.filter((n) => me.permissions.includes(n.perm)) : []), [me]);

  // Dashboard huquqi yo'q xodim (masalan, kuryer) birinchi ruxsat etilgan bo'limga o'tadi
  useEffect(() => { if (me && pathname === '/admin' && !me.permissions.includes('dashboard:view') && items[0]) router.replace(items[0].href); }, [me, pathname, items, router]);

  if (status !== 'authed' || meQ.isLoading) return <div className="p-8"><Skeleton className="h-[80vh]" /></div>;
  if (meQ.isError || !me) {
    const notStaff = meQ.error instanceof ApiError && meQ.error.status === 403;
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div className="space-y-4">
          {notStaff ? <Forbidden /> : <p className="text-muted">Admin ma’lumotlarini yuklab bo‘lmadi.</p>}
          <Link href="/" className="font-bold text-primary hover:underline">Do‘konga qaytish</Link>
        </div>
      </div>
    );
  }

  const can = (p: Permission) => me.permissions.includes(p);
  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5"><Logo size={32} /><button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Yopish"><X size={20} /></button></div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === '/admin' ? pathname === href : pathname.startsWith(href);
          return (
            <Link key={href} href={href} className={cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition', active ? 'bg-primary/12 text-primary' : 'text-muted hover:bg-surface-2 hover:text-ink')}>
              <Icon size={18} />{label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-line p-3">
        <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-muted transition hover:bg-surface-2 hover:text-ink"><ArrowLeft size={18} />Do‘konga qaytish</Link>
      </div>
    </div>
  );

  return (
    <AdminCtx.Provider value={{ me, can }}>
      <div className="min-h-screen bg-bg">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-surface lg:block">{sidebar}</aside>
        {open && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />}
        <aside className={cn('fixed inset-y-0 left-0 z-50 w-72 border-r border-line bg-surface transition-transform duration-300 lg:hidden', open ? 'translate-x-0' : '-translate-x-full')}>{sidebar}</aside>

        <div className="lg:pl-64">
          <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-bg/80 px-4 backdrop-blur-xl sm:px-6">
            <button onClick={() => setOpen(true)} aria-label="Menyu" className="grid size-10 place-items-center rounded-xl hover:bg-surface-2 lg:hidden"><Menu size={22} /></button>
            <div className="ml-auto flex items-center gap-2">
              <SettingsMenu />
              <div className="flex items-center gap-2 rounded-xl border border-line bg-surface py-1 pl-1 pr-3">
                <span className="grid size-8 place-items-center rounded-lg bg-primary text-sm font-extrabold text-on-primary">{me.name.trim().charAt(0).toUpperCase()}</span>
                <span className="hidden text-sm leading-tight sm:block"><strong className="block">{me.name}</strong><span className="text-xs text-muted">{ROLE_LABELS[me.role]}</span></span>
              </div>
            </div>
          </header>
          <main className="p-4 sm:p-6">{children}</main>
        </div>
      </div>
    </AdminCtx.Provider>
  );
}
