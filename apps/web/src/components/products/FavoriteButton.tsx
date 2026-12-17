'use client';

import { Heart } from 'lucide-react';
import { useT } from '@/i18n';
import { cn } from '@/lib/cn';
import { useFavorites } from './useFavorites';

export function FavoriteButton({ productId, className }: { productId: string; className?: string }) {
  const t = useT();
  const { ids, toggle } = useFavorites();
  const on = ids.has(productId);
  return (
    <button type="button" onClick={() => toggle(productId)} aria-pressed={on} aria-label={t.account.favorites.toggle} className={cn('group/fav relative z-10 grid size-10 place-items-center rounded-full bg-surface/90 shadow-lg backdrop-blur transition hover:scale-110 active:scale-90', className)}>
      <Heart size={19} className={cn('transition duration-200', on ? 'fill-accent text-accent' : 'text-muted group-hover/fav:text-accent')} />
    </button>
  );
}
