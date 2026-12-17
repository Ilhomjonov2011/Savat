'use client';

import { assetUrl } from '@/lib/assets';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Check, PackageSearch, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { Button, buttonClass } from '@/components/ui/Button';
import { PhoneField } from '@/components/ui/PhoneField';
import { ErrorState } from '@/components/ui/StatePanel';
import { Skeleton } from '@/components/ui/Skeleton';
import { useT } from '@/i18n';
import { ApiError, ordersApi } from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatDays } from '@/lib/delivery';
import { formatPrice } from '@/lib/format';
import { useAuth } from '@/store/auth';
import { useSettings } from '@/store/settings';
import type { OrderStatus } from '@/types/order';

export const LAST_ORDER_KEY = 'savat-last-order';
const STEPS: OrderStatus[] = ['PLACED', 'CONFIRMED', 'PREPARING', 'HANDED_TO_COURIER', 'ON_THE_WAY', 'DELIVERED'];

export function OrderView({ id }: { id: string }) {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const [phone, setPhone] = useState<string | null | undefined>(undefined); // undefined = hali o'qilmagan
  const [fresh, setFresh] = useState(false);
  const [draft, setDraft] = useState('');
  const authStatus = useAuth((s) => s.status);
  const authed = authStatus === 'authed';

  useEffect(() => {
    try {
      const v = JSON.parse(sessionStorage.getItem(LAST_ORDER_KEY) ?? 'null');
      if (v?.id === id) { setPhone(v.phone); setFresh(!!v.fresh); } else setPhone(null);
    } catch { setPhone(null); }
  }, [id]);

  const q = useQuery({ queryKey: ['order', id, phone, authed], queryFn: () => ordersApi.track(id, phone ?? undefined), enabled: authed || !!phone, retry: false, refetchInterval: 20_000 });

  const submitPhone = (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.length !== 9) return;
    const full = `998${draft}`;
    sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify({ id, phone: full }));
    setPhone(full);
  };

  const crumbs = <Breadcrumbs items={[{ label: t.detail.home, href: '/' }, { label: t.nav.track, href: '/orders' }, { label: id }]} />;
  const notFound = q.isError && q.error instanceof ApiError && q.error.status === 404;

  if (phone === undefined || authStatus === 'loading' || ((authed || phone) && q.isLoading)) return <div className="mx-auto max-w-4xl px-4 py-10"><Skeleton className="h-96" /></div>;

  if ((!phone && !authed) || notFound) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        {crumbs}
        <form onSubmit={submitPhone} className="space-y-4 rounded-3xl border border-line bg-surface p-6">
          <span className="grid size-14 place-items-center rounded-2xl bg-primary/12 text-primary"><PackageSearch size={26} /></span>
          <h1 className="text-2xl">{t.order.title} {id}</h1>
          <p className="text-muted">{notFound ? t.order.notFound : t.order.enterPhone}</p>
          <PhoneField value={draft} onChange={setDraft} invalid={notFound} />
          <Button type="submit" size="lg" className="w-full" disabled={draft.length !== 9}>{t.order.find}</Button>
        </form>
      </div>
    );
  }

  if (q.isError || !q.data) return <div className="mx-auto max-w-3xl px-4 py-16"><ErrorState kind={q.error instanceof ApiError ? q.error.message : undefined} onRetry={() => q.refetch()} /></div>;

  const o = q.data;
  const cancelled = o.status === 'CANCELLED';
  const current = STEPS.indexOf(o.status);
  const card = 'rounded-3xl border border-line bg-surface p-5 sm:p-6';
  const locale = lang === 'uz' ? 'uz-UZ' : lang === 'ru' ? 'ru-RU' : 'en-GB';

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {crumbs}

      {fresh && (
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="mb-6 flex items-center gap-4 rounded-3xl border border-primary/40 bg-primary/10 p-5">
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.15 }} className="grid size-14 shrink-0 place-items-center rounded-full bg-primary text-on-primary"><Check size={28} strokeWidth={3} /></motion.span>
          <div><h2 className="text-xl">{t.order.thanks}</h2><p className="text-muted">{t.order.thanksText}</p></div>
        </motion.div>
      )}

      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{t.order.number}</p>
          <h1 className="text-3xl">{o.id}</h1>
        </div>
        <p className="text-sm text-muted">{t.order.placedAt}: {new Date(o.createdAt).toLocaleString(locale)}</p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <section className={card}>
            <h2 className="mb-5 text-xl">{t.order.status}</h2>
            {cancelled ? (
              <p className="flex items-center gap-2 font-bold text-accent"><XCircle size={20} />{t.order.statuses.CANCELLED}</p>
            ) : (
              <ol className="space-y-0">
                {STEPS.map((s, i) => {
                  const done = i <= current;
                  const at = o.history.find((h) => h.status === s)?.at;
                  return (
                    <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
                      {i < STEPS.length - 1 && <span className={cn('absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5', i < current ? 'bg-primary' : 'bg-line')} />}
                      <span className={cn('relative grid size-8 shrink-0 place-items-center rounded-full border-2 transition', done ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface text-muted', i === current && 'glow')}>
                        {done ? <Check size={16} strokeWidth={3} /> : <span className="size-2 rounded-full bg-line" />}
                      </span>
                      <div className="pt-1">
                        <p className={cn('font-bold', !done && 'text-muted')}>{t.order.statuses[s]}</p>
                        {at && <p className="text-xs text-muted">{new Date(at).toLocaleString(locale)}</p>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section className={card}>
            <h2 className="mb-4 text-xl">{t.order.items}</h2>
            <ul className="divide-y divide-line">
              {o.items.map((i) => (
                <li key={i.productId} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={assetUrl(i.image)} alt="" className="size-16 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1"><Link href={`/products/${i.productId}`} className="block truncate font-bold hover:text-primary">{i.name[lang]}</Link><p className="text-sm text-muted">{i.quantity} × {formatPrice(i.price, lang)}</p></div>
                  <strong>{formatPrice(i.price * i.quantity, lang)}</strong>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="space-y-6">
          <section className={cn(card, 'space-y-3 text-sm')}>
            <h2 className="text-xl">{t.order.delivery}</h2>
            <p className="text-muted">{t.order.customer}</p>
            <p className="-mt-2 font-bold">{o.customer.name} · +{o.customer.phone}</p>
            <p className="font-bold">{o.delivery.region[lang]}, {o.delivery.district}<br /><span className="font-normal text-muted">{o.delivery.address}</span></p>
            <p className="text-muted">{t.order.eta}: <strong className="text-ink">{formatDays(o.delivery.days)} {t.order.days}</strong></p>
            <p className="text-muted">{t.order.payment}: <strong className="text-ink">{t.order.cashPending}</strong></p>
          </section>
          <section className={cn(card, 'space-y-2 text-sm')}>
            <div className="flex justify-between"><span className="text-muted">{t.checkout.subtotal}</span><strong>{formatPrice(o.subtotal, lang)}</strong></div>
            {o.discount > 0 && <div className="flex justify-between"><span className="text-muted">{t.checkout.discount}{o.couponCode ? ` (${o.couponCode})` : ''}</span><strong className="text-accent">−{formatPrice(o.discount, lang)}</strong></div>}
            <div className="flex justify-between"><span className="text-muted">{t.checkout.deliveryFee}</span><strong>{o.delivery.fee === 0 ? t.checkout.free : formatPrice(o.delivery.fee, lang)}</strong></div>
            <div className="flex items-end justify-between border-t border-line pt-3"><span className="font-bold">{t.checkout.total}</span><strong className="text-2xl">{formatPrice(o.total, lang)}</strong></div>
          </section>
          <Link href="/products" className={buttonClass('outline', 'lg', 'w-full')}>{t.order.continueShopping}</Link>
        </aside>
      </div>
    </div>
  );
}
