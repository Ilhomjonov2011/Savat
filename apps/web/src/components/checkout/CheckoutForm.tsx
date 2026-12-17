'use client';

import { assetUrl } from '@/lib/assets';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Loader2, ShoppingBag, Tag, Truck, Wallet, X, Zap } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { Button, buttonClass } from '@/components/ui/Button';
import { PhoneField } from '@/components/ui/PhoneField';
import { ErrorState } from '@/components/ui/StatePanel';
import { Skeleton } from '@/components/ui/Skeleton';
import { useT } from '@/i18n';
import { accountApi, ApiError, couponsApi, deliveryApi, ordersApi } from '@/lib/api';
import { useAuth } from '@/store/auth';
import { cn } from '@/lib/cn';
import { formatDays, quoteDelivery } from '@/lib/delivery';
import { formatPrice } from '@/lib/format';
import { selectTotal, useCart, useCartReady } from '@/store/cart';
import { useSettings } from '@/store/settings';
import type { DeliveryMethod } from '@/types/order';
import { LAST_ORDER_KEY } from '@/components/orders/OrderView';

type Values = { name: string; phone: string; regionId: string; districtId: string; address: string; comment?: string; method: DeliveryMethod };

const field = 'h-12 w-full rounded-xl border bg-surface-2 px-4 outline-none transition focus:border-primary focus:bg-surface focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60';
const label = 'mb-1.5 block text-sm font-bold';

export function CheckoutForm() {
  const t = useT();
  const router = useRouter();
  const lang = useSettings((s) => s.lang);
  const ready = useCartReady();
  const items = useCart((s) => s.items);
  const clear = useCart((s) => s.clear);
  const subtotal = useCart(selectTotal);

  const user = useAuth((s) => s.user);
  const authed = useAuth((s) => s.status) === 'authed';
  const saved = useQuery({ queryKey: ['account', 'addresses'], queryFn: accountApi.addresses, enabled: authed });
  const info = useQuery({ queryKey: ['delivery'], queryFn: deliveryApi.regions, staleTime: 10 * 60_000 });

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().trim().min(2, t.checkout.errors.name).max(80),
        phone: z.string().regex(/^\d{9}$/, t.checkout.errors.phone),
        regionId: z.string().min(1, t.checkout.errors.region),
        districtId: z.string().min(1, t.checkout.errors.district),
        address: z.string().trim().min(5, t.checkout.errors.address).max(200),
        comment: z.string().max(300).optional(),
        method: z.enum(['standard', 'express']),
      }),
    [t],
  );

  const { register, handleSubmit, watch, setValue, getValues, formState: { errors, isSubmitted } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', phone: '', regionId: '', districtId: '', address: '', comment: '', method: 'standard' },
  });
  const [regionId, method, phone] = watch(['regionId', 'method', 'phone']);

  // Kirgan foydalanuvchi uchun ism va telefon avtomatik to'ldiriladi (faqat maydon bo'sh bo'lsa)
  useEffect(() => {
    if (!user) return;
    if (!getValues('name')) setValue('name', user.name);
    if (!getValues('phone')) setValue('phone', user.phone.replace(/^998/, ''));
  }, [user, getValues, setValue]);

  const pickSaved = (id: string) => {
    const a = saved.data?.find((x) => x.id === id);
    if (!a) return;
    setValue('regionId', a.regionId, { shouldValidate: isSubmitted });
    setValue('address', a.street, { shouldValidate: isSubmitted });
    // tumanlar ro'yxati viloyatga qarab qayta chiziladi, shuning uchun tumanni keyingi tickda qo'yamiz
    setTimeout(() => setValue('districtId', a.districtId, { shouldValidate: isSubmitted }), 0);
  };
  const region = info.data?.regions.find((r) => r.id === regionId);
  // Promokod: chegirmani server hisoblaydi (preview), buyurtma yaratilganda yana tekshiriladi
  const [codeInput, setCodeInput] = useState('');
  const [coupon, setCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const couponError = (e: unknown) => { const c = (e as ApiError).code; return c === 'COUPON_INVALID' ? t.checkout.couponErrors.invalid : c === 'COUPON_EXPIRED' ? t.checkout.couponErrors.expired : c === 'COUPON_EXHAUSTED' ? t.checkout.couponErrors.exhausted : c === 'COUPON_MIN_ORDER' ? t.checkout.couponErrors.minOrder : t.checkout.couponErrors.generic; };
  const applyCoupon = async () => {
    if (!codeInput.trim()) return;
    setCouponBusy(true);
    try { const r = await couponsApi.preview(codeInput, items.map((i) => ({ productId: i.product.id, quantity: i.quantity }))); setCoupon({ code: r.code, discount: r.discount }); toast.success(t.checkout.couponApplied); }
    catch (e) { setCoupon(null); toast.error(couponError(e)); }
    finally { setCouponBusy(false); }
  };
  // Savat o'zgarsa, chegirma qayta hisoblanadi
  useEffect(() => {
    if (!coupon) return;
    couponsApi.preview(coupon.code, items.map((i) => ({ productId: i.product.id, quantity: i.quantity }))).then((r) => setCoupon({ code: r.code, discount: r.discount })).catch((e) => { setCoupon(null); toast.error(couponError(e)); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal]);
  const discount = coupon?.discount ?? 0;
  const quote = info.data ? quoteDelivery(info.data, region, method, subtotal - discount) : null;
  const total = subtotal - discount + (quote?.fee ?? 0);

  const order = useMutation({
    mutationFn: ordersApi.create,
    onSuccess: (o) => {
      sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify({ id: o.id, phone: o.customer.phone, fresh: true }));
      clear();
      router.push(`/orders/${o.id}`);
    },
    onError: (e) => {
      const err = e as ApiError;
      toast.error(err.code?.startsWith('COUPON_') ? couponError(err) : err.code === 'OUT_OF_STOCK' ? t.checkout.errors.stock : err.status === 429 ? t.checkout.errors.rate : err.status === 0 ? t.checkout.errors.network : t.checkout.errors.generic);
    },
  });

  const onSubmit = (v: Values) =>
    order.mutate({
      customerName: v.name.trim(),
      phone: `998${v.phone}`,
      regionId: v.regionId,
      districtId: v.districtId,
      address: v.address.trim(),
      comment: v.comment?.trim() || undefined,
      couponCode: coupon?.code,
      method: v.method,
      payment: 'cash',
      items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
    });

  if (!ready) return <div className="mx-auto max-w-7xl px-4 py-10"><Skeleton className="h-96" /></div>;

  if (items.length === 0) {
    return (
      <section className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center gap-4 px-4 text-center">
        <span className="grid size-20 place-items-center rounded-full bg-surface-2 text-muted"><ShoppingBag size={34} /></span>
        <h1 className="text-3xl">{t.checkout.emptyTitle}</h1>
        <p className="text-muted">{t.checkout.emptyText}</p>
        <Link href="/products" className={buttonClass('primary', 'lg')}>{t.cart.browse}</Link>
      </section>
    );
  }

  if (info.isError) return <div className="mx-auto max-w-3xl px-4 py-16"><ErrorState kind={info.error instanceof ApiError ? info.error.message : undefined} onRetry={() => info.refetch()} /></div>;

  const card = 'rounded-3xl border border-line bg-surface p-5 sm:p-6';
  const err = (m?: string) => m && <p role="alert" className="mt-1.5 text-sm font-semibold text-accent">{m}</p>;

  const methods: { id: DeliveryMethod; title: string; icon: typeof Truck }[] = [
    { id: 'standard', title: t.checkout.standard, icon: Truck },
    { id: 'express', title: t.checkout.express, icon: Zap },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: t.detail.home, href: '/' }, { label: t.checkout.title }]} />
      <h1 className="mb-8 text-3xl sm:text-4xl">{t.checkout.title}</h1>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid items-start gap-8 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-6">
          <section className={card}>
            <h2 className="mb-4 text-xl">{t.checkout.contact}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className={label}>{t.checkout.name}</label>
                <input id="name" autoComplete="name" placeholder={t.checkout.namePh} aria-invalid={!!errors.name} {...register('name')} className={cn(field, errors.name ? 'border-accent' : 'border-line')} />
                {err(errors.name?.message)}
              </div>
              <div>
                <label htmlFor="phone" className={label}>{t.checkout.phone}</label>
                <PhoneField id="phone" value={phone} invalid={!!errors.phone} onChange={(d) => setValue('phone', d, { shouldValidate: isSubmitted })} />
                {err(errors.phone?.message)}
              </div>
            </div>
          </section>

          <section className={card}>
            <h2 className="mb-4 text-xl">{t.checkout.addressTitle}</h2>
            {saved.data && saved.data.length > 0 && (
              <div className="mb-4">
                <label htmlFor="saved" className={label}>{t.account.savedAddress}</label>
                <select id="saved" defaultValue="" onChange={(e) => pickSaved(e.target.value)} className={cn(field, 'border-line')}>
                  <option value="">{t.account.pick}</option>
                  {saved.data.map((a) => <option key={a.id} value={a.id}>{a.label} · {a.districtName}</option>)}
                </select>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="region" className={label}>{t.checkout.region}</label>
                <select id="region" disabled={!info.data} {...register('regionId', { onChange: () => setValue('districtId', '') })} className={cn(field, errors.regionId ? 'border-accent' : 'border-line')}>
                  <option value="">{t.checkout.regionPh}</option>
                  {info.data?.regions.map((r) => <option key={r.id} value={r.id}>{r.name[lang]}</option>)}
                </select>
                {err(errors.regionId?.message)}
              </div>
              <div>
                <label htmlFor="district" className={label}>{t.checkout.district}</label>
                <select id="district" disabled={!region} {...register('districtId')} className={cn(field, errors.districtId ? 'border-accent' : 'border-line')}>
                  <option value="">{region ? t.checkout.districtPh2 : t.checkout.districtPh}</option>
                  {region?.districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                {err(errors.districtId?.message)}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="address" className={label}>{t.checkout.street}</label>
                <input id="address" autoComplete="street-address" placeholder={t.checkout.streetPh} {...register('address')} className={cn(field, errors.address ? 'border-accent' : 'border-line')} />
                {err(errors.address?.message)}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="comment" className={label}>{t.checkout.comment}</label>
                <input id="comment" placeholder={t.checkout.commentPh} {...register('comment')} className={cn(field, 'border-line')} />
              </div>
            </div>
          </section>

          <section className={card}>
            <h2 className="mb-4 text-xl">{t.checkout.method}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {methods.map(({ id, title, icon: Icon }) => {
                const q = info.data ? quoteDelivery(info.data, region, id, subtotal - discount) : null;
                const on = method === id;
                return (
                  <label key={id} className={cn('flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition hover:border-primary/60', on ? 'border-primary bg-primary/8' : 'border-line')}>
                    <input type="radio" value={id} {...register('method')} className="sr-only" />
                    <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', on ? 'bg-primary text-on-primary' : 'bg-surface-2 text-muted')}><Icon size={18} /></span>
                    <span className="text-sm">
                      <strong className="block text-base">{title}</strong>
                      {region && q ? <span className="text-muted">{q.free ? t.checkout.free : formatPrice(q.fee, lang)} · {formatDays(q.days)} {t.checkout.days}</span> : <span className="text-muted">{t.checkout.regionPh}</span>}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          <section className={card}>
            <h2 className="mb-4 text-xl">{t.checkout.payment}</h2>
            <div className="space-y-3">
              <div className="flex items-start gap-3 rounded-2xl border border-primary bg-primary/8 p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-on-primary"><Wallet size={18} /></span>
                <span className="text-sm"><strong className="block text-base">{t.checkout.cash}</strong><span className="text-muted">{t.checkout.cashText}</span></span>
              </div>
              <div className="flex items-center justify-between rounded-2xl border border-dashed border-line p-4 text-sm text-muted opacity-70">
                <span className="font-semibold">{t.checkout.online}</span>
                <span className="rounded-full bg-surface-2 px-3 py-1 text-xs font-bold">{t.checkout.soon}</span>
              </div>
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24">
          <div className={card}>
            <h2 className="mb-4 text-xl">{t.checkout.summary}</h2>
            <ul className="max-h-64 space-y-3 overflow-y-auto pr-1">
              {items.map(({ product, quantity }) => (
                <li key={product.id} className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={assetUrl(product.image)} alt="" className="size-14 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1 text-sm"><p className="truncate font-bold">{product.name[lang]}</p><p className="text-muted">{quantity} × {formatPrice(product.price, lang)}</p></div>
                </li>
              ))}
            </ul>
            <div className="mt-5 border-t border-line pt-4">
              {coupon ? (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-primary/10 px-3 py-2.5 text-sm"><span className="flex items-center gap-2 font-bold text-primary"><Tag size={16} />{coupon.code}</span><button type="button" onClick={() => { setCoupon(null); setCodeInput(''); }} aria-label={t.checkout.couponRemove} className="grid size-7 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-accent"><X size={15} /></button></div>
              ) : (
                <div className="flex gap-2">
                  <input value={codeInput} onChange={(e) => setCodeInput(e.target.value.toUpperCase())} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyCoupon(); } }} placeholder={t.checkout.couponPh} aria-label={t.checkout.coupon} className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface-2 px-3 text-sm uppercase outline-none transition focus:border-primary focus:bg-surface focus:ring-4 focus:ring-primary/15" />
                  <Button type="button" variant="outline" onClick={applyCoupon} disabled={couponBusy || !codeInput.trim()}>{couponBusy ? <Loader2 size={15} className="animate-spin" /> : t.checkout.couponApply}</Button>
                </div>
              )}
            </div>
            <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted">{t.checkout.subtotal}</dt><dd className="font-bold">{formatPrice(subtotal, lang)}</dd></div>
              {discount > 0 && <div className="flex justify-between"><dt className="text-muted">{t.checkout.discount}</dt><dd className="font-bold text-accent">−{formatPrice(discount, lang)}</dd></div>}
              <div className="flex justify-between"><dt className="text-muted">{t.checkout.deliveryFee}</dt><dd className="font-bold">{!region || !quote ? '—' : quote.free ? t.checkout.free : formatPrice(quote.fee, lang)}</dd></div>
              {region && quote && <div className="flex justify-between"><dt className="text-muted">{t.checkout.eta}</dt><dd className="font-bold">{formatDays(quote.days)} {t.checkout.days}</dd></div>}
              <div className="flex items-end justify-between border-t border-line pt-3"><dt className="text-base font-bold">{t.checkout.total}</dt><dd className="text-2xl font-extrabold">{formatPrice(total, lang)}</dd></div>
            </dl>
            {info.data && <p className="mt-3 text-xs text-muted">{formatPrice(info.data.freeFrom, lang)} {t.checkout.freeFrom}</p>}
            <Button type="submit" size="lg" className="mt-5 w-full" disabled={order.isPending}>
              {order.isPending ? <><Loader2 size={18} className="animate-spin" />{t.checkout.placing}</> : t.checkout.place}
            </Button>
            <p className="mt-3 text-center text-xs text-muted">{t.checkout.agree}</p>
          </div>
        </aside>
      </form>
    </div>
  );
}
