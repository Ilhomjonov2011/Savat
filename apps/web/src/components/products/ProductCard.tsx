'use client';

import { assetUrl } from '@/lib/assets';
import { motion } from 'framer-motion';
import { Check, ShoppingCart, Star } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { FavoriteButton } from './FavoriteButton';
import { useT } from '@/i18n';
import { cn } from '@/lib/cn';
import { formatPrice } from '@/lib/format';
import { useCart } from '@/store/cart';
import { useSettings } from '@/store/settings';
import type { Product } from '@/types/product';

export function ProductCard({ product, view = 'grid', index = 0 }: { product: Product; view?: 'grid' | 'list'; index?: number }) {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const add = useCart((s) => s.add);
  const inCart = useCart((s) => s.items.some((i) => i.product.id === product.id));
  const out = product.stock <= 0;
  const name = product.name[lang];

  const onAdd = () => {
    add(product);
    toast.success(t.product.added, { description: name });
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 8) * 0.04, duration: 0.35 }}
      className={cn('group relative overflow-hidden rounded-3xl border border-line bg-surface transition duration-300 hover:-translate-y-1 hover:border-primary/60 hover:shadow-card', view === 'list' && 'flex gap-4 sm:gap-6')}
    >
      <div className={cn('relative overflow-hidden bg-surface-2', view === 'list' ? 'w-36 shrink-0 sm:w-56' : 'aspect-square')}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={assetUrl(product.image)} alt={name} loading="lazy" className={cn('size-full object-cover transition duration-500 group-hover:scale-110 group-hover:rotate-1', out && 'opacity-50 grayscale')} />
        {product.hasDiscount && <span className="absolute left-3 top-3 rounded-full bg-accent px-2.5 py-1 text-xs font-extrabold text-white shadow-lg">-{product.discountPercent}%</span>}
        <FavoriteButton productId={product.id} className="absolute right-3 top-3" />
        {out && <span className="absolute inset-x-3 bottom-3 rounded-lg bg-surface/90 py-1 text-center text-xs font-bold backdrop-blur">{t.product.outOfStock}</span>}
      </div>

      <div className={cn('flex flex-1 flex-col gap-2 p-4', view === 'list' && 'justify-center sm:p-5')}>
        <p className="text-xs font-bold text-muted">{product.brand}</p>
        <h3 className="line-clamp-2 text-base font-bold leading-snug tracking-normal">
          <Link href={`/products/${product.id}`} className="transition group-hover:text-primary after:absolute after:inset-0 after:content-['']">{name}</Link>
        </h3>
        {view === 'list' && <p className="line-clamp-2 hidden text-sm text-muted sm:block">{product.description[lang]}</p>}
        <div className="flex items-center gap-1 text-sm">
          <Star size={15} className="fill-amber-400 text-amber-400" />
          <span className="font-bold">{product.rating.toFixed(1)}</span>
          <span className="text-muted">({product.reviewsCount} {t.product.reviews})</span>
        </div>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-1">
          <div>
            {product.oldPrice && <p className="text-xs text-muted line-through">{formatPrice(product.oldPrice, lang)}</p>}
            <p className="text-lg font-extrabold">{formatPrice(product.price, lang)}</p>
          </div>
          <Button size="sm" variant={inCart ? 'soft' : 'primary'} disabled={out} onClick={onAdd} aria-label={`${t.product.add}: ${name}`} className={cn('relative z-10 transition group-hover:scale-[1.03]', view === 'grid' && 'w-full')}>
            {inCart ? <Check size={16} /> : <ShoppingCart size={16} />}
            <span>{t.product.add}</span>
          </Button>
        </div>
      </div>
    </motion.article>
  );
}

export function ProductCardSkeleton({ view = 'grid' }: { view?: 'grid' | 'list' }) {
  return (
    <div className={cn('overflow-hidden rounded-3xl border border-line bg-surface', view === 'list' && 'flex gap-4')}>
      <div className={cn('skeleton', view === 'list' ? 'h-36 w-36 shrink-0 sm:w-56' : 'aspect-square')} />
      <div className="flex-1 space-y-3 p-4">
        <div className="skeleton h-3 w-1/3 rounded" />
        <div className="skeleton h-4 w-4/5 rounded" />
        <div className="skeleton h-4 w-1/2 rounded" />
        <div className="skeleton mt-4 h-9 w-full rounded-xl" />
      </div>
    </div>
  );
}
