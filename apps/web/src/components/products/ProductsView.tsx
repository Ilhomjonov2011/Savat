'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, LayoutGrid, List, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { EmptyState, ErrorState } from '@/components/ui/StatePanel';
import { useT } from '@/i18n';
import { ApiError, productsApi } from '@/lib/api';
import { cn } from '@/lib/cn';
import type { SortKey } from '@/types/product';
import { ApplyButton, FiltersPanel } from './FiltersPanel';
import { ProductCard, ProductCardSkeleton } from './ProductCard';
import { toApiQuery, useProductFilters } from './useProductFilters';

const sortKeys: SortKey[] = ['popular', 'newest', 'price_asc', 'price_desc', 'rating'];

export function ProductsView() {
  const t = useT();
  const { filters, update, reset, activeCount } = useProductFilters();
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [drawer, setDrawer] = useState(false);

  const meta = useQuery({ queryKey: ['meta'], queryFn: productsApi.meta, staleTime: 5 * 60_000 });
  const list = useQuery({ queryKey: ['products', filters], queryFn: () => productsApi.list(toApiQuery(filters)), placeholderData: keepPreviousData });

  const panel = <FiltersPanel filters={filters} meta={meta.data} update={update} reset={reset} activeCount={activeCount} />;
  const data = list.data;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-3xl border border-line bg-surface p-5 no-scrollbar">{panel}</div>
        </aside>

        <section className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <button onClick={() => setDrawer(true)} className="flex h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-bold transition hover:border-primary lg:hidden">
              <SlidersHorizontal size={16} /> {t.filters.show}{activeCount > 0 && <span className="rounded-full bg-primary px-1.5 text-xs text-on-primary">{activeCount}</span>}
            </button>
            <p className="mr-auto text-sm text-muted">{data ? <><strong className="text-ink">{data.total}</strong> {t.filters.results}</> : '\u00A0'}</p>
            <label className="flex items-center gap-2 text-sm">
              <span className="hidden text-muted sm:inline">{t.filters.sort}</span>
              <select value={filters.sort} onChange={(e) => update({ sort: e.target.value as SortKey })} className="h-11 rounded-xl border border-line bg-surface px-3 text-sm font-semibold outline-none transition hover:border-primary focus:border-primary">
                {sortKeys.map((k) => <option key={k} value={k}>{t.filters.sorts[k]}</option>)}
              </select>
            </label>
            <div className="flex rounded-xl border border-line bg-surface p-1">
              {([['grid', LayoutGrid], ['list', List]] as const).map(([v, Icon]) => (
                <button key={v} onClick={() => setView(v)} aria-label={v} className={cn('grid size-9 place-items-center rounded-lg transition', view === v ? 'bg-primary text-on-primary' : 'text-muted hover:text-ink')}><Icon size={17} /></button>
              ))}
            </div>
          </div>

          {list.isError && !data ? (
            <ErrorState kind={list.error instanceof ApiError ? list.error.message : undefined} onRetry={() => list.refetch()} />
          ) : !data ? (
            <div className={cn('grid gap-4', view === 'grid' ? 'grid-cols-2 xl:grid-cols-3' : 'grid-cols-1')}>
              {Array.from({ length: 6 }, (_, i) => <ProductCardSkeleton key={i} view={view} />)}
            </div>
          ) : data.items.length === 0 ? (
            <EmptyState />
          ) : (
            <>
              <div className={cn('grid gap-4 transition-opacity', view === 'grid' ? 'grid-cols-2 xl:grid-cols-3' : 'grid-cols-1', list.isFetching && 'opacity-60')}>
                {data.items.map((p, i) => <ProductCard key={p.id} product={p} view={view} index={i} />)}
              </div>
              {data.pages > 1 && (
                <nav className="mt-8 flex items-center justify-center gap-3" aria-label="pagination">
                  <button disabled={data.page <= 1} onClick={() => update({ page: data.page - 1 }, true)} className="grid size-11 place-items-center rounded-xl border border-line transition enabled:hover:border-primary enabled:hover:text-primary disabled:opacity-40"><ChevronLeft size={18} /></button>
                  <span className="text-sm font-bold">{t.filters.page} {data.page} {t.filters.of} {data.pages}</span>
                  <button disabled={data.page >= data.pages} onClick={() => update({ page: data.page + 1 }, true)} className="grid size-11 place-items-center rounded-xl border border-line transition enabled:hover:border-primary enabled:hover:text-primary disabled:opacity-40"><ChevronRight size={18} /></button>
                </nav>
              )}
            </>
          )}
        </section>
      </div>

      <AnimatePresence>
        {drawer && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm lg:hidden" />
            <motion.div initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', damping: 30, stiffness: 320 }} className="fixed inset-y-0 left-0 z-50 flex w-[88%] max-w-sm flex-col bg-surface lg:hidden">
              <div className="flex justify-end p-3"><button onClick={() => setDrawer(false)} aria-label="close" className="grid size-9 place-items-center rounded-lg hover:bg-surface-2"><X size={20} /></button></div>
              <div className="flex-1 overflow-y-auto px-5 pb-5">{panel}</div>
              <div className="border-t border-line p-4"><ApplyButton onClick={() => setDrawer(false)} label={t.filters.done} /></div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
