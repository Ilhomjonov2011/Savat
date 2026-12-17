'use client';

import { useQuery } from '@tanstack/react-query';
import { Banknote, Package, ShoppingBag, Truck, Users, Clock } from 'lucide-react';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Area, AreaChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ErrorState } from '@/components/ui/StatePanel';
import { Skeleton } from '@/components/ui/Skeleton';
import { adminApi } from '@/lib/admin-api';
import { assetUrl } from '@/lib/assets';
import { cn } from '@/lib/cn';
import { formatPrice } from '@/lib/format';
import { uz } from '@/i18n/uz';
import type { OrderStatus } from '@/types/order';
import { cardCls, PageHeader } from './kit';

const STATUS_COLOR: Record<OrderStatus, string> = {
  PLACED: 'var(--primary)', CONFIRMED: '#38bdf8', PREPARING: 'var(--accent)', HANDED_TO_COURIER: '#f59e0b', ON_THE_WAY: '#fb923c', DELIVERED: '#22c55e', CANCELLED: '#94a3b8',
};
const round1 = (x: number) => (x >= 10 ? String(Math.round(x)) : String(Math.round(x * 10) / 10));
const compact = (n: number) => (n >= 1e9 ? `${round1(n / 1e9)} mlrd` : n >= 1e6 ? `${round1(n / 1e6)} mln` : n >= 1e3 ? `${Math.round(n / 1e3)} ming` : String(n));
const shortDay = (d: string) => d.slice(8) + '.' + d.slice(5, 7);
const tooltipStyle = { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 12, color: 'var(--ink)', fontSize: 13 };

function Stat({ icon: Icon, label, value, hint }: { icon: typeof Package; label: string; value: string; hint?: string }) {
  return (
    <div className={cn(cardCls, 'flex items-start gap-4 !p-5')}>
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/12 text-primary"><Icon size={22} /></span>
      <div className="min-w-0"><p className="text-sm text-muted">{label}</p><p className="truncate text-2xl font-extrabold">{value}</p>{hint && <p className="text-xs text-muted">{hint}</p>}</div>
    </div>
  );
}

export function Dashboard() {
  const q = useQuery({ queryKey: ['admin', 'stats'], queryFn: adminApi.stats, refetchInterval: 60_000 });
  const [metric, setMetric] = useState<'revenue' | 'orders'>('revenue');

  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />;
  if (!q.data) return <div className="space-y-4"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-24 rounded-3xl" />)}</div><Skeleton className="h-80 rounded-3xl" /></div>;

  const { totals: t, daily, topProducts, regions, statuses } = q.data;
  const periodRevenue = daily.reduce((s, d) => s + d.revenue, 0);
  const periodOrders = daily.reduce((s, d) => s + d.orders, 0);

  return (
    <div>
      <PageHeader title="Boshqaruv paneli" text="Oxirgi 30 kunlik ko‘rsatkichlar" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Stat icon={Banknote} label="Umumiy daromad" value={formatPrice(t.revenue, 'uz')} hint="Bekor qilinganlarsiz" />
        <Stat icon={ShoppingBag} label="Buyurtmalar" value={String(t.orders)} hint={`${periodOrders} tasi oxirgi 30 kunda`} />
        <Stat icon={Clock} label="Kutilayotgan" value={String(t.pending)} hint="Yangi, tasdiqlangan, tayyorlanayotgan" />
        <Stat icon={Truck} label="Yo‘lda" value={String(t.inDelivery)} hint="Kuryerda yoki yo‘lda" />
        <Stat icon={Users} label="Mijozlar" value={String(t.customers)} />
        <Stat icon={Package} label="Faol mahsulotlar" value={String(t.products)} hint={t.lowStock ? `${t.lowStock} tasida zaxira kam (5 va undan kam)` : 'Zaxira yetarli'} />
      </div>

      <section className={cn(cardCls, 'mt-6')}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg">Kunlik savdo</h2><p className="text-sm text-muted">{metric === 'revenue' ? formatPrice(periodRevenue, 'uz') : `${periodOrders} ta buyurtma`} · oxirgi 30 kun</p></div>
          <div className="flex rounded-xl border border-line p-1">
            {([['revenue', 'Daromad'], ['orders', 'Buyurtmalar']] as const).map(([k, l]) => (
              <button key={k} onClick={() => setMetric(k)} className={cn('rounded-lg px-3 py-1.5 text-sm font-bold transition', metric === k ? 'bg-primary text-on-primary' : 'text-muted hover:text-ink')}>{l}</button>
            ))}
          </div>
        </div>
        <div className="h-72" role="img" aria-label="Kunlik savdo grafigi">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={daily} margin={{ left: 0, right: 8, top: 8 }}>
              <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" stopOpacity={0.45} /><stop offset="100%" stopColor="var(--primary)" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="day" tickFormatter={shortDay} tick={{ fill: 'var(--muted)', fontSize: 12 }} tickLine={false} axisLine={false} interval={4} />
              <YAxis tickFormatter={metric === 'revenue' ? compact : undefined} allowDecimals={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} tickLine={false} axisLine={false} width={metric === 'revenue' ? 72 : 32} />
              <Tooltip contentStyle={tooltipStyle} labelFormatter={(d) => String(d)} formatter={(v: number) => [metric === 'revenue' ? formatPrice(v, 'uz') : v, metric === 'revenue' ? 'Daromad' : 'Buyurtma']} />
              <Area type="monotone" dataKey={metric} stroke="var(--primary)" strokeWidth={2.5} fill="url(#g)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className={cardCls}>
          <h2 className="mb-4 text-lg">Eng ko‘p sotilgan mahsulotlar</h2>
          {topProducts.length === 0 ? <p className="py-8 text-center text-muted">Hali sotuv yo‘q</p> : (
            <ul className="space-y-3">
              {topProducts.map((p, i) => (
                <li key={p.id} className="flex items-center gap-3">
                  <span className="w-5 text-center text-sm font-extrabold text-muted">{i + 1}</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={assetUrl(p.image)} alt="" className="size-11 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1"><p className="truncate font-bold">{p.name}</p><p className="text-sm text-muted">{formatPrice(p.revenue, 'uz')}</p></div>
                  <strong className="text-lg">{p.qty} <span className="text-xs font-semibold text-muted">dona</span></strong>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={cardCls}>
          <h2 className="mb-4 text-lg">Buyurtmalar holati</h2>
          {statuses.length === 0 ? <p className="py-8 text-center text-muted">Hali buyurtma yo‘q</p> : (
            <div className="flex flex-wrap items-center gap-6">
              <div className="size-44 shrink-0" role="img" aria-label="Holatlar diagrammasi">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart><Pie data={statuses} dataKey="count" nameKey="status" innerRadius={48} outerRadius={78} paddingAngle={2} stroke="none">{statuses.map((s) => <Cell key={s.status} fill={STATUS_COLOR[s.status]} />)}</Pie><Tooltip contentStyle={tooltipStyle} formatter={(v: number, _n, p) => [v, uz.order.statuses[p.payload.status as OrderStatus]]} /></PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="min-w-40 flex-1 space-y-2 text-sm">
                {statuses.map((s) => <li key={s.status} className="flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: STATUS_COLOR[s.status] }} /><span className="flex-1">{uz.order.statuses[s.status]}</span><strong>{s.count}</strong></li>)}
              </ul>
            </div>
          )}
        </section>
      </div>

      <section className={cn(cardCls, 'mt-6')}>
        <h2 className="mb-4 text-lg">Hududlar bo‘yicha buyurtmalar</h2>
        {regions.length === 0 ? <p className="py-8 text-center text-muted">Hali buyurtma yo‘q</p> : (
          <div className="h-72" role="img" aria-label="Hududlar bo‘yicha buyurtmalar">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regions} layout="vertical" margin={{ left: 8, right: 16 }}>
                <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="region" width={130} tick={{ fill: 'var(--ink)', fontSize: 12 }} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: 'var(--surface-2)' }} contentStyle={tooltipStyle} formatter={(v: number, _n, p) => [`${v} ta · ${formatPrice(p.payload.revenue, 'uz')}`, 'Buyurtma']} />
                <Bar dataKey="orders" fill="var(--accent)" radius={[0, 8, 8, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
