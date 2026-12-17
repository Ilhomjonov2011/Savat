'use client';

import { assetUrl } from '@/lib/assets';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart, Loader2, MapPin, Package, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { ProductCard, ProductCardSkeleton } from '@/components/products/ProductCard';
import { Button, buttonClass } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/StatePanel';
import { useT } from '@/i18n';
import { accountApi, ApiError, deliveryApi } from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatPrice } from '@/lib/format';
import { useAuth } from '@/store/auth';
import { useSettings } from '@/store/settings';
import { OrderStatusBadge } from './OrderStatusBadge';

const card = 'rounded-3xl border border-line bg-surface p-5 sm:p-6';
const field = 'h-12 w-full rounded-xl border bg-surface-2 px-4 outline-none transition focus:border-primary focus:bg-surface focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60';
const label = 'mb-1.5 block text-sm font-bold';
const err = (m?: string) => m && <p role="alert" className="mt-1.5 text-sm font-semibold text-accent">{m}</p>;

function Empty({ icon: Icon, title, text, href, cta }: { icon: typeof Package; title: string; text: string; href?: string; cta?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-line px-6 py-16 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-surface-2 text-muted"><Icon size={28} /></span>
      <h2 className="text-xl">{title}</h2>
      <p className="max-w-sm text-muted">{text}</p>
      {href && cta && <Link href={href} className={buttonClass('primary', 'md', 'mt-2')}>{cta}</Link>}
    </div>
  );
}

const useOrders = () => useQuery({ queryKey: ['account', 'orders'], queryFn: accountApi.orders });

// ---------------------------------------------------------------- Umumiy
export function Overview() {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const user = useAuth((s) => s.user)!;
  const orders = useOrders();
  const favs = useQuery({ queryKey: ['account', 'favorite-ids'], queryFn: accountApi.favoriteIds });
  const addrs = useQuery({ queryKey: ['account', 'addresses'], queryFn: accountApi.addresses });
  const latest = orders.data?.[0];

  const stats = [
    { label: t.account.stats.orders, value: orders.data?.length, href: '/account/orders', icon: Package },
    { label: t.account.stats.favorites, value: favs.data?.ids.length, href: '/account/favorites', icon: Heart },
    { label: t.account.stats.addresses, value: addrs.data?.length, href: '/account/addresses', icon: MapPin },
  ];

  return (
    <div className="space-y-6">
      <div><h1 className="text-3xl">{t.account.hello}, {user.name.split(' ')[0]}!</h1><p className="mt-1 text-muted">{t.account.overviewText}</p></div>
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ label: l, value, href, icon: Icon }) => (
          <Link key={href} href={href} className="group rounded-3xl border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-primary hover:shadow-card">
            <span className="grid size-11 place-items-center rounded-2xl bg-primary/12 text-primary transition group-hover:scale-110"><Icon size={20} /></span>
            <p className="mt-4 text-3xl font-extrabold">{value ?? '–'}</p>
            <p className="text-sm text-muted">{l}</p>
          </Link>
        ))}
      </div>
      {latest && (
        <section className={card}>
          <h2 className="mb-3 text-xl">{t.account.latest}</h2>
          <Link href={`/orders/${latest.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line p-4 transition hover:border-primary">
            <div><p className="font-extrabold">{latest.id}</p><p className="text-sm text-muted">{latest.items.length} {t.account.orders.itemsCount} · {formatPrice(latest.total, lang)}</p></div>
            <OrderStatusBadge status={latest.status} label={t.order.statuses[latest.status]} />
          </Link>
        </section>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Buyurtmalar
export function OrdersList() {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const q = useOrders();
  const locale = lang === 'uz' ? 'uz-UZ' : lang === 'ru' ? 'ru-RU' : 'en-GB';

  if (q.isError) return <ErrorState kind={q.error instanceof ApiError ? q.error.message : undefined} onRetry={() => q.refetch()} />;
  return (
    <div className="space-y-5">
      <h1 className="text-3xl">{t.account.orders.title}</h1>
      {!q.data ? <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 rounded-3xl" />)}</div>
        : q.data.length === 0 ? <Empty icon={Package} title={t.account.orders.empty} text={t.account.orders.emptyText} href="/products" cta={t.cart.browse} />
        : q.data.map((o) => (
          <Link key={o.id} href={`/orders/${o.id}`} className="group block rounded-3xl border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-primary hover:shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><p className="text-lg font-extrabold">{o.id}</p><p className="text-sm text-muted">{new Date(o.createdAt).toLocaleDateString(locale)}</p></div>
              <OrderStatusBadge status={o.status} label={t.order.statuses[o.status]} />
            </div>
            <div className="mt-4 flex items-center justify-between gap-4">
              <div className="flex -space-x-2">
                {o.items.slice(0, 4).map((i) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={i.productId} src={assetUrl(i.image)} alt="" className="size-12 rounded-xl border-2 border-surface object-cover" />)}
              </div>
              <div className="text-right"><p className="text-sm text-muted">{o.items.reduce((n, i) => n + i.quantity, 0)} {t.account.orders.itemsCount}</p><p className="text-lg font-extrabold">{formatPrice(o.total, lang)}</p></div>
            </div>
          </Link>
        ))}
    </div>
  );
}

// ---------------------------------------------------------------- Manzillar
export function Addresses() {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['account', 'addresses'], queryFn: accountApi.addresses });
  const info = useQuery({ queryKey: ['delivery'], queryFn: deliveryApi.regions, staleTime: 10 * 60_000 });
  const [open, setOpen] = useState(false);

  const schema = useMemo(() => z.object({ label: z.string().trim().min(1, t.account.addresses.labelError).max(40), regionId: z.string().min(1, t.checkout.errors.region), districtId: z.string().min(1, t.checkout.errors.district), street: z.string().trim().min(5, t.checkout.errors.address).max(200) }), [t]);
  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { label: '', regionId: '', districtId: '', street: '' } });
  const region = info.data?.regions.find((r) => r.id === watch('regionId'));

  const add = useMutation({
    mutationFn: accountApi.addAddress,
    onSuccess: () => { toast.success(t.account.addresses.saved); qc.invalidateQueries({ queryKey: ['account', 'addresses'] }); reset(); setOpen(false); },
    onError: () => toast.error(t.auth.errors.generic),
  });
  const remove = useMutation({
    mutationFn: accountApi.removeAddress,
    onSuccess: () => { toast.success(t.account.addresses.removed); qc.invalidateQueries({ queryKey: ['account', 'addresses'] }); },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">{t.account.addresses.title}</h1>
        {(list.data?.length ?? 0) < 10 && <Button variant={open ? 'outline' : 'primary'} onClick={() => setOpen((o) => !o)}><Plus size={18} />{t.account.addresses.add}</Button>}
      </div>

      {open && (
        <form onSubmit={handleSubmit((v) => add.mutate(v))} noValidate className={cn(card, 'grid gap-4 sm:grid-cols-2')}>
          <div className="sm:col-span-2"><label className={label} htmlFor="al">{t.account.addresses.label}</label><input id="al" placeholder={t.account.addresses.labelPh} {...register('label')} className={cn(field, errors.label ? 'border-accent' : 'border-line')} />{err(errors.label?.message)}</div>
          <div><label className={label} htmlFor="ar">{t.checkout.region}</label>
            <select id="ar" {...register('regionId', { onChange: () => setValue('districtId', '') })} className={cn(field, errors.regionId ? 'border-accent' : 'border-line')}><option value="">{t.checkout.regionPh}</option>{info.data?.regions.map((r) => <option key={r.id} value={r.id}>{r.name[lang]}</option>)}</select>{err(errors.regionId?.message)}</div>
          <div><label className={label} htmlFor="ad">{t.checkout.district}</label>
            <select id="ad" disabled={!region} {...register('districtId')} className={cn(field, errors.districtId ? 'border-accent' : 'border-line')}><option value="">{region ? t.checkout.districtPh2 : t.checkout.districtPh}</option>{region?.districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>{err(errors.districtId?.message)}</div>
          <div className="sm:col-span-2"><label className={label} htmlFor="as">{t.checkout.street}</label><input id="as" placeholder={t.checkout.streetPh} {...register('street')} className={cn(field, errors.street ? 'border-accent' : 'border-line')} />{err(errors.street?.message)}</div>
          <div className="sm:col-span-2"><Button type="submit" size="lg" disabled={add.isPending}>{add.isPending && <Loader2 size={18} className="animate-spin" />}{t.account.addresses.save}</Button></div>
        </form>
      )}

      {list.isError ? <ErrorState onRetry={() => list.refetch()} />
        : !list.data ? <Skeleton className="h-28 rounded-3xl" />
        : list.data.length === 0 && !open ? <Empty icon={MapPin} title={t.account.addresses.empty} text={t.account.addresses.emptyText} />
        : <ul className="grid gap-4 sm:grid-cols-2">
            {list.data.map((a) => (
              <li key={a.id} className={cn(card, 'flex items-start justify-between gap-3')}>
                <div className="min-w-0"><p className="flex items-center gap-2 font-extrabold"><MapPin size={16} className="text-primary" />{a.label}</p><p className="mt-1 text-sm">{a.regionName[lang]}, {a.districtName}</p><p className="text-sm text-muted">{a.street}</p></div>
                <button onClick={() => remove.mutate(a.id)} aria-label={t.account.addresses.remove} disabled={remove.isPending} className="grid size-9 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-accent/12 hover:text-accent"><Trash2 size={17} /></button>
              </li>
            ))}
          </ul>}
      {(list.data?.length ?? 0) >= 10 && <p className="text-sm text-muted">{t.account.addresses.limit}</p>}
    </div>
  );
}

// ---------------------------------------------------------------- Sevimlilar
export function FavoritesPanel() {
  const t = useT();
  const q = useQuery({ queryKey: ['account', 'favorites'], queryFn: accountApi.favorites });
  const ids = useQuery({ queryKey: ['account', 'favorite-ids'], queryFn: accountApi.favoriteIds });
  // Yurakcha bosilib olib tashlangan mahsulot ro'yxatdan darhol yo'qoladi
  const items = q.data?.filter((p) => !ids.data || ids.data.ids.includes(p.id));

  return (
    <div className="space-y-5">
      <h1 className="text-3xl">{t.account.favorites.title}</h1>
      {q.isError ? <ErrorState onRetry={() => q.refetch()} />
        : !items ? <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">{[0, 1, 2].map((i) => <ProductCardSkeleton key={i} />)}</div>
        : items.length === 0 ? <Empty icon={Heart} title={t.account.favorites.empty} text={t.account.favorites.emptyText} href="/products" cta={t.cart.browse} />
        : <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">{items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div>}
    </div>
  );
}

// ---------------------------------------------------------------- Sozlamalar
export function SettingsPanel() {
  const t = useT();
  const user = useAuth((s) => s.user)!;

  const profileSchema = useMemo(() => z.object({ name: z.string().trim().min(2, t.checkout.errors.name).max(80), email: z.union([z.literal(''), z.string().email(t.auth.errors.email)]) }), [t]);
  const pwSchema = useMemo(() => z.object({ current: z.string().min(1, t.auth.errors.passwordRequired), next: z.string().min(8, t.auth.errors.password).max(128) }), [t]);

  const profile = useForm<z.infer<typeof profileSchema>>({ resolver: zodResolver(profileSchema), defaultValues: { name: user.name, email: user.email ?? '' } });
  const pw = useForm<z.infer<typeof pwSchema>>({ resolver: zodResolver(pwSchema), defaultValues: { current: '', next: '' } });
  useEffect(() => profile.reset({ name: user.name, email: user.email ?? '' }), [user, profile]);

  const saveProfile = useMutation({
    mutationFn: (v: z.infer<typeof profileSchema>) => accountApi.updateProfile({ name: v.name.trim(), ...(v.email ? { email: v.email } : {}) }),
    onSuccess: (u) => { useAuth.getState().setUser(u); toast.success(t.account.settings.saved); },
    onError: (e) => toast.error((e as ApiError).code === 'EMAIL_TAKEN' ? t.account.settings.emailTaken : t.auth.errors.generic),
  });
  const changePw = useMutation({
    mutationFn: accountApi.changePassword,
    onSuccess: () => { toast.success(t.account.settings.changed); pw.reset(); },
    onError: (e) => toast.error((e as ApiError).code === 'WRONG_PASSWORD' ? t.account.settings.wrong : (e as ApiError).status === 429 ? t.auth.errors.rate : t.auth.errors.generic),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-3xl">{t.account.nav.settings}</h1>
      <form onSubmit={profile.handleSubmit((v) => saveProfile.mutate(v))} noValidate className={cn(card, 'space-y-4')}>
        <h2 className="text-xl">{t.account.settings.profile}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={label} htmlFor="sn">{t.checkout.name}</label><input id="sn" {...profile.register('name')} className={cn(field, profile.formState.errors.name ? 'border-accent' : 'border-line')} />{err(profile.formState.errors.name?.message)}</div>
          <div><label className={label} htmlFor="se">Email</label><input id="se" type="email" {...profile.register('email')} className={cn(field, profile.formState.errors.email ? 'border-accent' : 'border-line')} />{err(profile.formState.errors.email?.message)}</div>
          <div className="sm:col-span-2"><label className={label}>{t.checkout.phone}</label><input value={`+${user.phone}`} disabled className={cn(field, 'border-line')} /><p className="mt-1.5 text-xs text-muted">{t.account.settings.phoneNote}</p></div>
        </div>
        <Button type="submit" disabled={saveProfile.isPending}>{saveProfile.isPending && <Loader2 size={16} className="animate-spin" />}{t.account.settings.save}</Button>
      </form>

      <form onSubmit={pw.handleSubmit((v) => changePw.mutate(v))} noValidate className={cn(card, 'space-y-4')}>
        <h2 className="text-xl">{t.account.settings.security}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={label} htmlFor="pc">{t.account.settings.current}</label><input id="pc" type="password" autoComplete="current-password" {...pw.register('current')} className={cn(field, pw.formState.errors.current ? 'border-accent' : 'border-line')} />{err(pw.formState.errors.current?.message)}</div>
          <div><label className={label} htmlFor="pn">{t.account.settings.next}</label><input id="pn" type="password" autoComplete="new-password" {...pw.register('next')} className={cn(field, pw.formState.errors.next ? 'border-accent' : 'border-line')} />{err(pw.formState.errors.next?.message)}</div>
        </div>
        <p className="text-xs text-muted">{t.account.settings.otherDevices}</p>
        <Button type="submit" variant="outline" disabled={changePw.isPending}>{changePw.isPending && <Loader2 size={16} className="animate-spin" />}{t.account.settings.change}</Button>
      </form>
    </div>
  );
}
