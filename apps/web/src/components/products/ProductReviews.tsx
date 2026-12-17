'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Star } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { useT } from '@/i18n';
import { reviewsApi } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useAuth } from '@/store/auth';
import { useSettings } from '@/store/settings';

const Stars = ({ value, size = 16 }: { value: number; size?: number }) => (
  <span className="inline-flex" aria-label={`${value} / 5`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} className={n <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-line'} />)}</span>
);

export function ProductReviews({ productId }: { productId: string }) {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const qc = useQueryClient();
  const pathname = usePathname();
  const authed = useAuth((s) => s.status) === 'authed';
  const [page, setPage] = useState(1);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');

  const list = useQuery({ queryKey: ['reviews', productId, page], queryFn: () => reviewsApi.list(productId, page) });
  const mine = useQuery({ queryKey: ['reviews', productId, 'me'], queryFn: () => reviewsApi.mine(productId), enabled: authed });
  const send = useMutation({
    mutationFn: () => reviewsApi.create(productId, { rating, text }),
    onSuccess: () => { toast.success(t.reviews.thanks); setText(''); setRating(0); qc.invalidateQueries({ queryKey: ['reviews', productId] }); qc.invalidateQueries({ queryKey: ['product', productId] }); },
    onError: () => toast.error(t.reviews.errorGeneric),
  });

  const sum = list.data?.summary;
  const locale = lang === 'uz' ? 'uz-UZ' : lang === 'ru' ? 'ru-RU' : 'en-GB';

  return (
    <section className="mt-16" aria-labelledby="reviews-title">
      <h2 id="reviews-title" className="mb-5 text-2xl">{t.reviews.title}{sum && sum.total > 0 ? ` (${sum.total})` : ''}</h2>
      <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
        <div className="space-y-5">
          {sum && sum.total > 0 && (
            <div className="rounded-3xl border border-line bg-surface p-5">
              <div className="flex items-center gap-3"><span className="text-4xl font-extrabold">{sum.average.toFixed(1)}</span><div><Stars value={sum.average} size={18} /><p className="text-sm text-muted">{sum.total} {t.product.reviews}</p></div></div>
              <ul className="mt-4 space-y-1.5">
                {[...sum.counts].reverse().map((c) => (
                  <li key={c.rating} className="flex items-center gap-2 text-sm"><span className="w-3 text-muted">{c.rating}</span><span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2"><span className="block h-full rounded-full bg-amber-400" style={{ width: `${(c.count / sum.total) * 100}%` }} /></span><span className="w-6 text-right text-muted">{c.count}</span></li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-3xl border border-line bg-surface p-5">
            {!authed ? (
              <p className="text-sm text-muted"><Link href={`/login?next=${encodeURIComponent(pathname)}`} className="font-bold text-primary hover:underline">{t.reviews.loginToReview}</Link></p>
            ) : mine.data?.review ? (
              <div className="text-sm"><p className="mb-1 font-bold">{t.reviews.yours}</p><Stars value={mine.data.review.rating} /><p className="mt-2 text-muted">{mine.data.review.text}</p></div>
            ) : mine.data?.canReview ? (
              <form onSubmit={(e) => { e.preventDefault(); if (rating && text.trim().length >= 3) send.mutate(); }} className="space-y-3">
                <h3 className="text-base font-extrabold">{t.reviews.write}</h3>
                <div role="radiogroup" aria-label={t.reviews.yourRating} className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n}`} onClick={() => setRating(n)} className="rounded p-0.5 transition hover:scale-125"><Star size={26} className={cn('transition', n <= rating ? 'fill-amber-400 text-amber-400' : 'text-line')} /></button>)}
                </div>
                <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={4} placeholder={t.reviews.placeholder} className="w-full rounded-xl border border-line bg-surface-2 p-3 text-sm outline-none transition focus:border-primary focus:bg-surface focus:ring-4 focus:ring-primary/15" />
                <Button type="submit" className="w-full" disabled={!rating || text.trim().length < 3 || send.isPending}>{send.isPending && <Loader2 size={16} className="animate-spin" />}{t.reviews.submit}</Button>
              </form>
            ) : mine.data ? <p className="text-sm text-muted">{t.reviews.onlyBuyers}</p> : null}
          </div>
        </div>

        <div>
          {!list.data ? <div className="space-y-3">{[0, 1].map((i) => <div key={i} className="skeleton h-24 rounded-2xl" />)}</div>
            : list.data.items.length === 0 ? <p className="rounded-3xl border border-dashed border-line p-10 text-center text-muted">{t.reviews.empty}</p>
            : <ul className="space-y-3">
                {list.data.items.map((r) => (
                  <li key={r.id} className="rounded-2xl border border-line bg-surface p-4">
                    <div className="flex items-center justify-between gap-3"><span className="font-bold">{r.author}</span><span className="text-xs text-muted">{new Date(r.createdAt).toLocaleDateString(locale)}</span></div>
                    <div className="my-1"><Stars value={r.rating} /></div>
                    <p className="whitespace-pre-line break-words text-sm text-muted">{r.text}</p>
                  </li>
                ))}
              </ul>}
          {list.data && page < list.data.pages && <Button variant="outline" className="mt-4" onClick={() => setPage((p) => p + 1)}>{t.reviews.more}</Button>}
        </div>
      </div>
    </section>
  );
}
