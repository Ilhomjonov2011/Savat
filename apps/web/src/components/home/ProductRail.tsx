'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { ProductCard, ProductCardSkeleton } from '@/components/products/ProductCard';
import { ErrorState } from '@/components/ui/StatePanel';
import { useT } from '@/i18n';
import { ApiError, type ProductQuery, productsApi } from '@/lib/api';

interface Props {
  title: string;
  query: ProductQuery;
  href: string;
  limit?: number;
}

export function ProductRail({ title, query, href, limit = 4 }: Props) {
  const t = useT();
  const { data, isError, error, refetch } = useQuery({ queryKey: ['rail', query, limit], queryFn: () => productsApi.list({ ...query, limit }) });

  // Do'konda hali mahsulot bo'lmasa (yangi sayt), bo'sh bo'lim ko'rsatilmaydi
  if (data && data.items.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="mb-5 flex items-end justify-between">
        <h2 className="text-2xl">{title}</h2>
        <Link href={href} className="group flex items-center gap-1 text-sm font-bold text-primary">
          {t.sections.all} <ArrowRight size={16} className="transition group-hover:translate-x-1" />
        </Link>
      </div>
      {isError ? (
        <ErrorState kind={error instanceof ApiError ? error.message : undefined} onRetry={() => refetch()} />
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {data ? data.items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />) : Array.from({ length: limit }, (_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      )}
    </section>
  );
}
