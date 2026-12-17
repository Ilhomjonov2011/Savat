'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import type { ProductQuery } from '@/lib/api';
import type { SortKey } from '@/types/product';

export interface Filters {
  q: string;
  category: string;
  brands: string[];
  minPrice?: number;
  maxPrice?: number;
  discount: boolean;
  inStock: boolean;
  minRating?: number;
  sort: SortKey;
  page: number;
}

const SORTS: SortKey[] = ['popular', 'newest', 'price_asc', 'price_desc', 'rating'];
const num = (v: string | null) => (v && !Number.isNaN(Number(v)) ? Number(v) : undefined);

function parse(sp: URLSearchParams): Filters {
  const sort = sp.get('sort') as SortKey;
  return {
    q: sp.get('q') ?? '',
    category: sp.get('category') ?? '',
    brands: sp.get('brands')?.split(',').filter(Boolean) ?? [],
    minPrice: num(sp.get('minPrice')),
    maxPrice: num(sp.get('maxPrice')),
    discount: sp.get('discount') === 'true',
    inStock: sp.get('inStock') === 'true',
    minRating: num(sp.get('minRating')),
    sort: SORTS.includes(sort) ? sort : 'popular',
    page: Math.max(1, num(sp.get('page')) ?? 1),
  };
}

/** Filter holati URL query ichida saqlanadi: sahifani yangilasa yoki havolani yuborsa ham saqlanib qoladi. */
export function toSearchParams(f: Filters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set('q', f.q);
  if (f.category) p.set('category', f.category);
  if (f.brands.length) p.set('brands', f.brands.join(','));
  if (f.minPrice !== undefined) p.set('minPrice', String(f.minPrice));
  if (f.maxPrice !== undefined) p.set('maxPrice', String(f.maxPrice));
  if (f.discount) p.set('discount', 'true');
  if (f.inStock) p.set('inStock', 'true');
  if (f.minRating !== undefined) p.set('minRating', String(f.minRating));
  if (f.sort !== 'popular') p.set('sort', f.sort);
  if (f.page > 1) p.set('page', String(f.page));
  return p;
}

export function toApiQuery(f: Filters, limit = 12): ProductQuery {
  return {
    q: f.q, category: f.category, brands: f.brands.join(','), minPrice: f.minPrice, maxPrice: f.maxPrice,
    discount: f.discount || undefined, inStock: f.inStock || undefined, minRating: f.minRating, sort: f.sort, page: f.page, limit,
  };
}

export function useProductFilters() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const filters = useMemo(() => parse(new URLSearchParams(sp.toString())), [sp]);

  const update = useCallback(
    (patch: Partial<Filters>, keepPage = false) => {
      const next = { ...filters, ...patch, page: keepPage ? (patch.page ?? filters.page) : (patch.page ?? 1) };
      const qs = toSearchParams(next).toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [filters, router, pathname],
  );

  const reset = useCallback(() => router.replace(pathname, { scroll: false }), [router, pathname]);
  const activeCount = [filters.q, filters.category, filters.brands.length, filters.minPrice, filters.maxPrice, filters.discount, filters.inStock, filters.minRating].filter((v) => v !== undefined && v !== '' && v !== 0 && v !== false).length;

  return { filters, update, reset, activeCount };
}
