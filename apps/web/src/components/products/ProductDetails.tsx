'use client';

import { assetUrl } from '@/lib/assets';
import { useQuery } from '@tanstack/react-query';
import { Check, Minus, PackageX, Plus, ShoppingCart, Star, Truck, ZoomIn } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { Button, buttonClass } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/StatePanel';
import { Skeleton } from '@/components/ui/Skeleton';
import { useT } from '@/i18n';
import { ApiError, deliveryApi, productsApi } from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatPrice } from '@/lib/format';
import { useCart } from '@/store/cart';
import { useSettings } from '@/store/settings';
import { FavoriteButton } from './FavoriteButton';
import { ProductCard } from './ProductCard';
import { ProductReviews } from './ProductReviews';

export function ProductDetails({ id }: { id: string }) {
  const t = useT();
  const router = useRouter();
  const lang = useSettings((s) => s.lang);
  const add = useCart((s) => s.add);
  const [qty, setQty] = useState(1);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);

  const q = useQuery({ queryKey: ['product', id], queryFn: () => productsApi.get(id) });
  const product = q.data;
  const meta = useQuery({ queryKey: ['meta'], queryFn: productsApi.meta, staleTime: 5 * 60_000 });
  const delivery = useQuery({ queryKey: ['delivery'], queryFn: deliveryApi.regions, staleTime: 10 * 60_000 });
  const similar = useQuery({
    queryKey: ['similar', product?.categoryId],
    queryFn: () => productsApi.list({ category: product!.categoryId, limit: 5 }),
    enabled: !!product,
  });

  if (q.isError) {
    const notFound = q.error instanceof ApiError && q.error.status === 404;
    if (!notFound) return <div className="mx-auto max-w-3xl px-4 py-16"><ErrorState kind={q.error instanceof ApiError ? q.error.message : undefined} onRetry={() => q.refetch()} /></div>;
    return (
      <section className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center gap-4 px-4 text-center">
        <span className="grid size-20 place-items-center rounded-full bg-surface-2 text-muted"><PackageX size={34} /></span>
        <h1 className="text-3xl">{t.detail.notFoundTitle}</h1>
        <p className="text-muted">{t.detail.notFoundText}</p>
        <Link href="/products" className={buttonClass('primary', 'lg')}>{t.detail.back}</Link>
      </section>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-8 sm:px-6 lg:grid-cols-2">
        <Skeleton className="aspect-square rounded-3xl" />
        <div className="space-y-4"><Skeleton className="h-5 w-24" /><Skeleton className="h-10 w-4/5" /><Skeleton className="h-8 w-1/2" /><Skeleton className="h-40" /></div>
      </div>
    );
  }

  const name = product.name[lang];
  const category = meta.data?.categories.find((c) => c.id === product.categoryId);
  const out = product.stock <= 0;
  const max = Math.min(product.stock, 20);
  const saved = product.oldPrice ? product.oldPrice - product.price : 0;

  const onAdd = () => {
    add(product, qty);
    toast.success(t.product.added, { description: `${name} × ${qty}` });
  };
  const onBuy = () => {
    add(product, qty);
    router.push('/checkout');
  };

  const specs: [string, string][] = [
    [t.detail.brand, product.brand],
    [t.detail.type, product.type],
    [t.detail.category, category ? category.name[lang] : product.categoryId],
    [t.detail.availability, out ? t.product.outOfStock : product.stock <= 5 ? `${t.detail.lowStock} (${product.stock} ${t.detail.pieces})` : t.detail.inStock],
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: t.detail.home, href: '/' }, { label: t.detail.products, href: '/products' }, ...(category ? [{ label: category.name[lang], href: `/products?category=${category.id}` }] : []), { label: name }]} />

      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <div
            onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }}
            onPointerLeave={() => setZoom(null)}
            className="relative aspect-square cursor-zoom-in overflow-hidden rounded-3xl border border-line bg-surface-2"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={assetUrl(product.image)} alt={name} className={cn('size-full object-cover transition-transform duration-200', out && 'opacity-50 grayscale')} style={zoom ? { transform: 'scale(1.9)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined} />
            {product.hasDiscount && <span className="absolute left-4 top-4 rounded-full bg-accent px-3 py-1.5 text-sm font-extrabold text-white shadow-lg">-{product.discountPercent}%</span>}
            {!zoom && <span className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-surface/90 px-3 py-1.5 text-xs font-semibold text-muted backdrop-blur"><ZoomIn size={14} />{t.detail.zoomHint}</span>}
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-3">
            <p className="text-sm font-bold text-primary">{product.brand}</p>
            <div className="flex items-start justify-between gap-4">
              <h1 className="text-3xl sm:text-4xl">{name}</h1>
              <FavoriteButton productId={product.id} className="mt-1 shrink-0 border border-line" />
            </div>
            <div className="flex items-center gap-1.5 text-sm">
              <Star size={17} className="fill-amber-400 text-amber-400" />
              <strong>{product.rating.toFixed(1)}</strong>
              <span className="text-muted">({product.reviewsCount} {t.product.reviews})</span>
            </div>
          </div>

          <div className="rounded-3xl border border-line bg-surface p-5">
            <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
              <span className="text-3xl font-extrabold sm:text-4xl">{formatPrice(product.price, lang)}</span>
              {product.oldPrice && <span className="pb-1 text-lg text-muted line-through">{formatPrice(product.oldPrice, lang)}</span>}
            </div>
            {saved > 0 && <p className="mt-1 text-sm font-bold text-accent">{t.detail.save}: {formatPrice(saved, lang)}</p>}

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 rounded-xl border border-line bg-surface-2 p-1" aria-label={t.detail.quantity}>
                <button aria-label="-" disabled={qty <= 1 || out} onClick={() => setQty((v) => Math.max(1, v - 1))} className="grid size-9 place-items-center rounded-lg transition enabled:hover:bg-surface disabled:opacity-40"><Minus size={16} /></button>
                <span className="w-10 text-center font-extrabold">{out ? 0 : qty}</span>
                <button aria-label="+" disabled={qty >= max || out} onClick={() => setQty((v) => Math.min(max, v + 1))} className="grid size-9 place-items-center rounded-lg transition enabled:hover:bg-surface disabled:opacity-40"><Plus size={16} /></button>
              </div>
              <Button size="lg" disabled={out} onClick={onAdd} className="flex-1"><ShoppingCart size={18} />{t.product.add}</Button>
              <Button size="lg" variant="outline" disabled={out} onClick={onBuy}>{t.detail.buyNow}</Button>
            </div>
            <p className={cn('mt-3 flex items-center gap-1.5 text-sm font-semibold', out ? 'text-accent' : 'text-muted')}>
              {out ? <PackageX size={16} /> : <Check size={16} className="text-primary" />}
              {out ? t.product.outOfStock : product.stock <= 5 ? `${t.detail.lowStock}: ${product.stock} ${t.detail.pieces}` : t.detail.inStock}
            </p>
          </div>

          <div className="flex items-start gap-3 rounded-2xl bg-primary/8 p-4 text-sm">
            <Truck size={20} className="mt-0.5 shrink-0 text-primary" />
            <p className="text-muted">{t.detail.deliveryNote}{delivery.data && <>. <strong className="text-ink">{formatPrice(delivery.data.freeFrom, lang)}</strong> {t.detail.freeNote}.</>}</p>
          </div>

          <section>
            <h2 className="mb-3 text-lg">{t.detail.specs}</h2>
            <dl className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
              {specs.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-4 py-3 text-sm"><dt className="text-muted">{k}</dt><dd className={cn('text-right font-bold', k === t.detail.type && 'capitalize')}>{v}</dd></div>
              ))}
            </dl>
          </section>

          <section>
            <h2 className="mb-2 text-lg">{t.detail.description}</h2>
            <p className="leading-relaxed text-muted">{product.description[lang]}</p>
          </section>
        </div>
      </div>

      <ProductReviews productId={product.id} />

      {similar.data && similar.data.items.filter((p) => p.id !== product.id).length > 0 && (
        <section className="mt-16">
          <h2 className="mb-5 text-2xl">{t.detail.similar}</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {similar.data.items.filter((p) => p.id !== product.id).slice(0, 4).map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        </section>
      )}
    </div>
  );
}
