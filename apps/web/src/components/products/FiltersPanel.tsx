'use client';

import { Check, Search, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useT } from '@/i18n';
import { cn } from '@/lib/cn';
import { formatPrice } from '@/lib/format';
import { useSettings } from '@/store/settings';
import type { MetaResponse } from '@/types/product';
import type { Filters } from './useProductFilters';

interface Props {
  filters: Filters;
  meta?: MetaResponse;
  update: (patch: Partial<Filters>) => void;
  reset: () => void;
  activeCount: number;
}

/** Kechiktirilgan (debounce) qiymat: yozayotganda har bir harfga so'rov ketmaydi */
function useDebouncedCommit<T>(external: T, commit: (v: T) => void, delay = 400): [T, (v: T) => void] {
  const [value, setValue] = useState(external);
  useEffect(() => setValue(external), [external]);
  useEffect(() => {
    if (value === external) return;
    const id = setTimeout(() => commit(value), delay);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return [value, setValue];
}

const checkbox = (on: boolean) => cn('grid size-5 shrink-0 place-items-center rounded-md border transition', on ? 'border-primary bg-primary text-on-primary' : 'border-line group-hover:border-primary');

export function FiltersPanel({ filters, meta, update, reset, activeCount }: Props) {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const [q, setQ] = useDebouncedCommit(filters.q, (v) => update({ q: v }));
  const [min, setMin] = useDebouncedCommit(filters.minPrice?.toString() ?? '', (v) => update({ minPrice: v ? Number(v) : undefined }));
  const [max, setMax] = useDebouncedCommit(filters.maxPrice?.toString() ?? '', (v) => update({ maxPrice: v ? Number(v) : undefined }));

  const toggleBrand = (b: string) => update({ brands: filters.brands.includes(b) ? filters.brands.filter((x) => x !== b) : [...filters.brands, b] });
  const title = 'mb-3 text-sm font-extrabold';
  const input = 'h-10 w-full rounded-lg border border-line bg-surface-2 px-3 text-sm outline-none transition focus:border-primary focus:bg-surface focus:ring-4 focus:ring-primary/15';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg">{t.filters.title}</h2>
        {activeCount > 0 && <button onClick={reset} className="text-sm font-bold text-primary hover:underline">{t.filters.reset} ({activeCount})</button>}
      </div>

      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.filters.search} className={cn(input, 'pl-9')} />
      </div>

      <section>
        <h3 className={title}>{t.filters.category}</h3>
        <ul className="space-y-1">
          <li>
            <button onClick={() => update({ category: '' })} className={cn('w-full rounded-lg px-3 py-2 text-left text-sm font-semibold transition hover:bg-surface-2', !filters.category && 'bg-primary/10 text-primary')}>{t.filters.allCategories}</button>
          </li>
          {meta?.categories.map((c) => (
            <li key={c.id}>
              <button onClick={() => update({ category: c.id })} className={cn('flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-semibold transition hover:bg-surface-2', filters.category === c.id && 'bg-primary/10 text-primary')}>
                <span>{c.icon} {c.name[lang]}</span>
                <span className="text-xs text-muted">{c.count}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className={title}>{t.filters.price}</h3>
        <div className="grid grid-cols-2 gap-2">
          <input inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))} placeholder={meta ? `${t.filters.from} ${formatPrice(meta.priceRange.min, lang).split(' ').slice(0, -1).join(' ')}` : t.filters.from} className={input} />
          <input inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ''))} placeholder={meta ? `${t.filters.to} ${formatPrice(meta.priceRange.max, lang).split(' ').slice(0, -1).join(' ')}` : t.filters.to} className={input} />
        </div>
      </section>

      {meta && (
        <section>
          <h3 className={title}>{t.filters.brand}</h3>
          <ul className="max-h-56 space-y-1 overflow-y-auto pr-1">
            {meta.brands.map((b) => {
              const on = filters.brands.map((x) => x.toLowerCase()).includes(b.name.toLowerCase());
              return (
                <li key={b.name}>
                  <button onClick={() => toggleBrand(b.name)} className="group flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-sm font-semibold transition hover:bg-surface-2">
                    <span className={checkbox(on)}>{on && <Check size={14} />}</span>
                    <span className="flex-1 text-left">{b.name}</span>
                    <span className="text-xs text-muted">{b.count}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section>
        <h3 className={title}>{t.filters.rating}</h3>
        <div className="flex flex-wrap gap-2">
          {[undefined, 4.5, 4, 3].map((r) => (
            <button key={r ?? 'any'} onClick={() => update({ minRating: r })} className={cn('flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-bold transition', filters.minRating === r ? 'border-primary bg-primary/10 text-primary' : 'border-line text-muted hover:border-primary/60 hover:text-ink')}>
              {r ? (<><Star size={13} className="fill-amber-400 text-amber-400" />{r}+</>) : t.filters.anyRating}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-1">
        {([['discount', t.filters.discount], ['inStock', t.filters.inStock]] as const).map(([key, label]) => (
          <button key={key} onClick={() => update({ [key]: !filters[key] })} className="group flex w-full items-center gap-3 rounded-lg px-2 py-2 text-sm font-semibold transition hover:bg-surface-2">
            <span className={checkbox(filters[key])}>{filters[key] && <Check size={14} />}</span>
            {label}
          </button>
        ))}
      </section>
    </div>
  );
}

export const ApplyButton = ({ onClick, label }: { onClick: () => void; label: string }) => (
  <Button size="lg" className="w-full" onClick={onClick}>{label}</Button>
);
