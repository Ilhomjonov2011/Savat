'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/Skeleton';
import { useT } from '@/i18n';
import { productsApi } from '@/lib/api';
import { useSettings } from '@/store/settings';

export function CategoryRail() {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const { data, isError } = useQuery({ queryKey: ['meta'], queryFn: productsApi.meta, staleTime: 5 * 60_000 });
  if (isError || (data && data.categories.length === 0)) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <h2 className="mb-5 text-2xl">{t.sections.categories}</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {data
          ? data.categories.map((c) => (
              <Link key={c.id} href={`/products?category=${c.id}`} className="group flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface p-5 text-center transition duration-300 hover:-translate-y-1 hover:border-primary hover:shadow-card">
                <span className="text-4xl transition duration-300 group-hover:scale-125 group-hover:-rotate-6">{c.icon}</span>
                <span className="text-sm font-bold">{c.name[lang]}</span>
              </Link>
            ))
          : Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
      </div>
    </section>
  );
}
