'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Search } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { OrderStatusBadge } from '@/components/account/OrderStatusBadge';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/StatePanel';
import { Skeleton } from '@/components/ui/Skeleton';
import { adminApi } from '@/lib/admin-api';
import { assetUrl } from '@/lib/assets';
import { cn } from '@/lib/cn';
import { formatDays } from '@/lib/delivery';
import { formatPrice } from '@/lib/format';
import { uz } from '@/i18n/uz';
import type { OrderStatus } from '@/types/order';
import { useAdmin } from './AdminContext';
import { cardCls, ConfirmDialog, dateTime, inputCls, PageHeader, Pager, TableCard, TableMessage, TableSkeleton, tdCls, thCls, useDebounced } from './kit';
import { errorText, NEXT_STATUS } from './labels';

const STATUSES: OrderStatus[] = ['PLACED', 'CONFIRMED', 'PREPARING', 'HANDED_TO_COURIER', 'ON_THE_WAY', 'DELIVERED', 'CANCELLED'];
const FLOW = STATUSES.slice(0, 6);

export function OrdersTable() {
  const params = useSearchParams();
  const initial = params.get('status') as OrderStatus | null;
  // Holat filtri manzildan o'qiladi (?status=PLACED): havolani boshqaga yuborsa ham saqlanadi
  const [status, setStatus] = useState<OrderStatus | ''>(initial && STATUSES.includes(initial) ? initial : '');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounced(search);
  const userId = params.get('userId') ?? undefined;
  const list = useQuery({ queryKey: ['admin', 'orders', status, q, page, userId], queryFn: () => adminApi.orders({ status, q, userId, page, limit: 12 }), refetchInterval: 30_000 });

  return (
    <div>
      <PageHeader title="Buyurtmalar" text={userId ? 'Tanlangan mijozning buyurtmalari' : 'Yangi buyurtmalar har 30 soniyada avtomatik yangilanadi'} actions={userId && <Link href="/admin/orders" className="text-sm font-bold text-primary hover:underline">Filtrni tozalash</Link>} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Raqam, ism yoki telefon bo‘yicha qidirish" className={cn(inputCls, 'border-line pl-10')} /></div>
      </div>
      <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1">
        {([['', 'Hammasi'], ...STATUSES.map((s) => [s, uz.order.statuses[s]])] as [OrderStatus | '', string][]).map(([s, label]) => (
          <button key={s || 'all'} onClick={() => { setStatus(s); setPage(1); }} className={cn('shrink-0 rounded-full border px-4 py-1.5 text-sm font-bold transition', status === s ? 'border-primary bg-primary text-on-primary' : 'border-line text-muted hover:border-primary hover:text-ink')}>{label}</button>
        ))}
      </div>
      <TableCard>
        {list.isLoading ? <TableSkeleton /> : list.isError ? <TableMessage>Yuklab bo‘lmadi.</TableMessage> : list.data!.items.length === 0 ? <TableMessage>Buyurtma topilmadi</TableMessage> : (
          <table className="w-full min-w-[820px]">
            <thead className="border-b border-line bg-surface-2/50"><tr><th className={thCls}>Raqam</th><th className={thCls}>Mijoz</th><th className={thCls}>Hudud</th><th className={thCls}>Mahsulot</th><th className={thCls}>Summa</th><th className={thCls}>Holati</th><th className={thCls}>Sana</th></tr></thead>
            <tbody className="divide-y divide-line">
              {list.data!.items.map((o) => (
                <tr key={o.id} className="transition hover:bg-surface-2/40">
                  <td className={tdCls}><Link href={`/admin/orders/${o.id}`} className="font-extrabold text-primary hover:underline">{o.id}</Link></td>
                  <td className={tdCls}><p className="font-bold">{o.customerName}</p><p className="text-xs text-muted">+{o.phone}</p></td>
                  <td className={tdCls}>{o.region}{o.method === 'express' && <span className="ml-1 text-xs font-bold text-accent">⚡</span>}</td>
                  <td className={tdCls}>{o.itemsCount} dona</td>
                  <td className={cn(tdCls, 'font-bold')}>{formatPrice(o.total, 'uz')}</td>
                  <td className={tdCls}><OrderStatusBadge status={o.status} label={uz.order.statuses[o.status]} /></td>
                  <td className={cn(tdCls, 'text-muted')}>{dateTime(o.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {list.data && list.data.total > 0 && <Pager page={list.data.page} pages={list.data.pages} total={list.data.total} onChange={setPage} />}
      </TableCard>
    </div>
  );
}

export function OrderDetail({ id }: { id: string }) {
  const { can } = useAdmin();
  const qc = useQueryClient();
  const [cancelOpen, setCancelOpen] = useState(false);
  const q = useQuery({ queryKey: ['admin', 'order', id], queryFn: () => adminApi.order(id) });

  const change = useMutation({
    mutationFn: (s: OrderStatus) => adminApi.setStatus(id, s),
    onSuccess: (o) => { qc.setQueryData(['admin', 'order', id], o); qc.invalidateQueries({ queryKey: ['admin', 'orders'] }); qc.invalidateQueries({ queryKey: ['admin', 'stats'] }); toast.success(`Holat: ${uz.order.statuses[o.status]}`); setCancelOpen(false); },
    onError: (e) => { toast.error(errorText(e)); setCancelOpen(false); qc.invalidateQueries({ queryKey: ['admin', 'order', id] }); },
  });

  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />;
  if (!q.data) return <Skeleton className="h-96 rounded-3xl" />;
  const o = q.data;
  const next = NEXT_STATUS[o.status];
  const canNext = next && (can('orders:write') || (can('orders:deliver') && (next.to === 'ON_THE_WAY' || next.to === 'DELIVERED')));
  const canCancel = can('orders:write') && o.status !== 'DELIVERED' && o.status !== 'CANCELLED';
  const current = FLOW.indexOf(o.status);

  return (
    <div>
      <Breadcrumbs items={[{ label: 'Buyurtmalar', href: '/admin/orders' }, { label: o.id }]} />
      <PageHeader title={o.id} text={`Berilgan: ${dateTime(o.createdAt)}`} actions={<OrderStatusBadge status={o.status} label={uz.order.statuses[o.status]} />} />

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <section className={cardCls}>
            <h2 className="mb-5 text-lg">Holatlar tarixi</h2>
            {o.status === 'CANCELLED' ? <p className="font-bold text-accent">Buyurtma bekor qilingan. Mahsulotlar omborga qaytarilgan.</p> : (
              <ol>
                {FLOW.map((s, i) => {
                  const done = i <= current; const at = o.history.find((h) => h.status === s)?.at;
                  return (
                    <li key={s} className="relative flex gap-4 pb-5 last:pb-0">
                      {i < FLOW.length - 1 && <span className={cn('absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5', i < current ? 'bg-primary' : 'bg-line')} />}
                      <span className={cn('relative grid size-8 shrink-0 place-items-center rounded-full border-2', done ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface')}>{done ? <Check size={16} strokeWidth={3} /> : <span className="size-2 rounded-full bg-line" />}</span>
                      <div className="pt-1"><p className={cn('font-bold', !done && 'text-muted')}>{uz.order.statuses[s]}</p>{at && <p className="text-xs text-muted">{dateTime(at)}</p>}</div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
          <section className={cardCls}>
            <h2 className="mb-4 text-lg">Mahsulotlar</h2>
            <ul className="divide-y divide-line">
              {o.items.map((i) => (
                <li key={i.productId} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={assetUrl(i.image)} alt="" className="size-14 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1"><p className="truncate font-bold">{i.name.uz}</p><p className="text-sm text-muted">{i.quantity} × {formatPrice(i.price, 'uz')}</p></div>
                  <strong>{formatPrice(i.price * i.quantity, 'uz')}</strong>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="space-y-6">
          {(canNext || canCancel) && (
            <section className={cardCls}>
              <h2 className="mb-3 text-lg">Amallar</h2>
              <div className="space-y-2">
                {canNext && <Button size="lg" className="w-full" disabled={change.isPending} onClick={() => change.mutate(next!.to)}>{next!.label}</Button>}
                {canCancel && <Button size="lg" variant="outline" className="w-full hover:!border-accent hover:!text-accent" onClick={() => setCancelOpen(true)}>Buyurtmani bekor qilish</Button>}
              </div>
            </section>
          )}
          <section className={cn(cardCls, 'space-y-2 text-sm')}>
            <h2 className="mb-2 text-lg">Mijoz va yetkazish</h2>
            <p className="font-bold">{o.customer.name}</p><a href={`tel:+${o.customer.phone}`} className="text-primary hover:underline">+{o.customer.phone}</a>
            <p className="pt-2 font-bold">{o.delivery.region.uz}, {o.delivery.district}</p><p className="text-muted">{o.delivery.address}</p>
            <p className="pt-2 text-muted">Turi: <strong className="text-ink">{o.delivery.method === 'express' ? 'Ekspress ⚡' : 'Standart'}</strong></p>
            <p className="text-muted">Muddat: <strong className="text-ink">{formatDays(o.delivery.days)} kun</strong></p>
            <p className="text-muted">To‘lov: <strong className="text-ink">Naqd, yetkazilganda</strong></p>
            {o.comment && <p className="rounded-xl bg-surface-2 p-3 text-muted">Izoh: {o.comment}</p>}
          </section>
          <section className={cn(cardCls, 'space-y-2 text-sm')}>
            <div className="flex justify-between"><span className="text-muted">Mahsulotlar</span><strong>{formatPrice(o.subtotal, 'uz')}</strong></div>
            {o.discount > 0 && <div className="flex justify-between"><span className="text-muted">Promokod ({o.couponCode})</span><strong className="text-accent">−{formatPrice(o.discount, 'uz')}</strong></div>}
            <div className="flex justify-between"><span className="text-muted">Yetkazish</span><strong>{o.delivery.fee ? formatPrice(o.delivery.fee, 'uz') : 'Bepul'}</strong></div>
            <div className="flex items-end justify-between border-t border-line pt-3"><span className="font-bold">Jami</span><strong className="text-2xl">{formatPrice(o.total, 'uz')}</strong></div>
          </section>
        </aside>
      </div>
      <ConfirmDialog open={cancelOpen} onClose={() => setCancelOpen(false)} title="Buyurtmani bekor qilish" text="Buyurtma bekor qilinadi va mahsulotlar omborga qaytariladi. Bu amalni qaytarib bo‘lmaydi." confirmLabel="Bekor qilish" danger pending={change.isPending} onConfirm={() => change.mutate('CANCELLED')} />
    </div>
  );
}
