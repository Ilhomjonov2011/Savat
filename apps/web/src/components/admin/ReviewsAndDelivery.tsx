'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, Loader2, Plus, Star, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { adminApi } from '@/lib/admin-api';
import { cn } from '@/lib/cn';
import { formatPrice } from '@/lib/format';
import type { DeliveryInfo, Region } from '@/types/order';
import { Badge, cardCls, ConfirmDialog, dateTime, inputCls, labelCls, PageHeader, Pager, TableCard, TableMessage, TableSkeleton, tdCls, thCls } from './kit';
import { errorText } from './labels';

// ------------------------------------------------------------------ Sharhlar
export function ReviewsModeration() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<'' | 'visible' | 'hidden'>('');
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<number | null>(null);
  const list = useQuery({ queryKey: ['admin', 'reviews', status, page], queryFn: () => adminApi.reviews({ status, page, limit: 12 }) });
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'reviews'] });
  const toggle = useMutation({ mutationFn: ({ id, to }: { id: number; to: 'visible' | 'hidden' }) => adminApi.setReviewStatus(id, to), onSuccess: refresh, onError: (e) => toast.error(errorText(e)) });
  const del = useMutation({ mutationFn: (id: number) => adminApi.deleteReview(id), onSuccess: () => { toast.success('Sharh o‘chirildi'); setToDelete(null); refresh(); }, onError: (e) => { toast.error(errorText(e)); setToDelete(null); } });

  return (
    <div>
      <PageHeader title="Sharhlar" text="Mijozlar sharhlarini moderatsiya qiling. Yashirilgan sharh saytda va reytingda ko‘rinmaydi." />
      <div className="mb-4 flex gap-2">
        {([['', 'Hammasi'], ['visible', 'Ko‘rinadigan'], ['hidden', 'Yashirilgan']] as const).map(([k, l]) => <button key={k} onClick={() => { setStatus(k); setPage(1); }} className={cn('rounded-full border px-4 py-1.5 text-sm font-bold transition', status === k ? 'border-primary bg-primary text-on-primary' : 'border-line text-muted hover:border-primary hover:text-ink')}>{l}</button>)}
      </div>
      <TableCard>
        {list.isLoading ? <TableSkeleton /> : list.isError ? <TableMessage>Yuklab bo‘lmadi.</TableMessage> : list.data!.items.length === 0 ? <TableMessage>Sharh yo‘q</TableMessage> : (
          <table className="w-full min-w-[780px]">
            <thead className="border-b border-line bg-surface-2/50"><tr><th className={thCls}>Mahsulot</th><th className={thCls}>Mijoz</th><th className={thCls}>Baho</th><th className={thCls}>Sharh</th><th className={thCls}>Holati</th><th className={cn(thCls, 'text-right')}>Amallar</th></tr></thead>
            <tbody className="divide-y divide-line">
              {list.data!.items.map((r) => (
                <tr key={r.id} className="align-top transition hover:bg-surface-2/40">
                  <td className={cn(tdCls, 'max-w-44 font-bold')}>{r.product}</td>
                  <td className={tdCls}><p className="font-bold">{r.author}</p><p className="text-xs text-muted">+{r.phone} · {dateTime(r.createdAt)}</p></td>
                  <td className={tdCls}><span className="inline-flex items-center gap-1 font-extrabold"><Star size={15} className="fill-amber-400 text-amber-400" />{r.rating}</span></td>
                  <td className={cn(tdCls, 'max-w-sm whitespace-pre-line break-words text-muted')}>{r.text}</td>
                  <td className={tdCls}><Badge tone={r.status === 'visible' ? 'good' : 'muted'}>{r.status === 'visible' ? 'Ko‘rinadi' : 'Yashirilgan'}</Badge></td>
                  <td className={cn(tdCls, 'text-right')}>
                    <div className="flex justify-end gap-1">
                      <button onClick={() => toggle.mutate({ id: r.id, to: r.status === 'visible' ? 'hidden' : 'visible' })} aria-label={r.status === 'visible' ? 'Yashirish' : 'Ko‘rsatish'} title={r.status === 'visible' ? 'Yashirish' : 'Ko‘rsatish'} className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-amber-500/15 hover:text-amber-500">{r.status === 'visible' ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                      <button onClick={() => setToDelete(r.id)} aria-label="O‘chirish" className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-accent/12 hover:text-accent"><Trash2 size={17} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {list.data && list.data.total > 0 && <Pager page={list.data.page} pages={list.data.pages} total={list.data.total} onChange={setPage} />}
      </TableCard>
      <ConfirmDialog open={toDelete !== null} onClose={() => setToDelete(null)} title="Sharhni o‘chirish" text="Sharh butunlay o‘chiriladi va mahsulot reytingi qayta hisoblanadi. Vaqtincha olib qo‘yish uchun uni yashirish yetarli." confirmLabel="O‘chirish" danger pending={del.isPending} onConfirm={() => toDelete !== null && del.mutate(toDelete)} />
    </div>
  );
}

// ------------------------------------------------------------------ Yetkazish
function RegionRow({ region, onChange }: { region: Region; onChange: (d: DeliveryInfo) => void }) {
  const [fee, setFee] = useState(String(region.fee));
  const [min, setMin] = useState(String(region.days[0]));
  const [max, setMax] = useState(String(region.days[1]));
  const [district, setDistrict] = useState('');
  const [open, setOpen] = useState(false);
  const dirty = fee !== String(region.fee) || min !== String(region.days[0]) || max !== String(region.days[1]);
  const num = (v: string) => v.replace(/\D/g, '');

  const save = useMutation({ mutationFn: () => adminApi.updateRegion(region.id, { fee: Number(fee), daysMin: Number(min), daysMax: Number(max) }), onSuccess: (d) => { toast.success(`${region.name.uz}: saqlandi`); onChange(d); }, onError: (e) => toast.error(errorText(e)) });
  const add = useMutation({ mutationFn: () => adminApi.addDistrict(region.id, district), onSuccess: (d) => { setDistrict(''); onChange(d); }, onError: (e) => toast.error(errorText(e)) });
  const remove = useMutation({ mutationFn: (id: string) => adminApi.removeDistrict(region.id, id), onSuccess: onChange, onError: (e) => toast.error(errorText(e)) });

  return (
    <li className="border-b border-line last:border-0">
      <div className="grid items-center gap-3 px-4 py-3 sm:grid-cols-[1fr_9rem_11rem_auto]">
        <button onClick={() => setOpen((o) => !o)} className="text-left font-bold transition hover:text-primary">{region.name.uz} <span className="text-xs font-normal text-muted">({region.districts.length} tuman)</span></button>
        <div className="relative"><input aria-label={`${region.name.uz}: narx`} inputMode="numeric" value={fee} onChange={(e) => setFee(num(e.target.value))} className={cn(inputCls, 'h-10 border-line pr-12')} /><span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">so‘m</span></div>
        <div className="flex items-center gap-1.5"><input aria-label={`${region.name.uz}: eng kam kun`} inputMode="numeric" value={min} onChange={(e) => setMin(num(e.target.value))} className={cn(inputCls, 'h-10 w-14 border-line px-2 text-center')} /><span className="text-muted">–</span><input aria-label={`${region.name.uz}: eng ko‘p kun`} inputMode="numeric" value={max} onChange={(e) => setMax(num(e.target.value))} className={cn(inputCls, 'h-10 w-14 border-line px-2 text-center')} /><span className="text-xs text-muted">kun</span></div>
        <Button size="sm" variant={dirty ? 'primary' : 'outline'} disabled={!dirty || !fee || !min || !max || save.isPending} onClick={() => save.mutate()}>{save.isPending && <Loader2 size={14} className="animate-spin" />}Saqlash</Button>
      </div>
      {open && (
        <div className="bg-surface-2/40 px-4 pb-4 pt-2">
          <div className="mb-3 flex flex-wrap gap-2">
            {region.districts.map((d) => <span key={d.id} className="inline-flex items-center gap-1 rounded-full border border-line bg-surface py-1 pl-3 pr-1.5 text-xs font-semibold">{d.name}<button onClick={() => remove.mutate(d.id)} aria-label={`${d.name} ni o‘chirish`} className="grid size-5 place-items-center rounded-full text-muted transition hover:bg-accent/15 hover:text-accent"><X size={12} /></button></span>)}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); if (district.trim().length >= 2) add.mutate(); }} className="flex max-w-sm gap-2">
            <input value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="Yangi tuman nomi" aria-label="Yangi tuman nomi" className={cn(inputCls, 'h-10 border-line')} />
            <Button type="submit" size="sm" variant="outline" disabled={district.trim().length < 2 || add.isPending}><Plus size={15} />Qo‘shish</Button>
          </form>
        </div>
      )}
    </li>
  );
}

export function DeliveryManager() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin', 'delivery'], queryFn: adminApi.delivery });
  const [freeFrom, setFreeFrom] = useState<string | null>(null);
  const [mult, setMult] = useState<string | null>(null);
  const set = (d: DeliveryInfo) => { qc.setQueryData(['admin', 'delivery'], d); qc.invalidateQueries({ queryKey: ['delivery'] }); };
  const saveSettings = useMutation({ mutationFn: () => adminApi.updateDeliverySettings({ freeFrom: Number(freeFrom ?? q.data!.freeFrom), expressMultiplier: Number(mult ?? q.data!.expressMultiplier) }), onSuccess: (d) => { toast.success('Sozlamalar saqlandi'); setFreeFrom(null); setMult(null); set(d); }, onError: (e) => toast.error(errorText(e)) });

  if (q.isLoading) return <TableSkeleton rows={6} />;
  if (q.isError || !q.data) return <TableMessage>Yuklab bo‘lmadi.</TableMessage>;
  const data = q.data;
  const ff = freeFrom ?? String(data.freeFrom);
  const mm = mult ?? String(data.expressMultiplier);

  return (
    <div>
      <PageHeader title="Yetkazish sozlamalari" text="Narx va muddatni o‘zgartirsangiz, faqat yangi buyurtmalar uchun amal qiladi. Eski buyurtmalar narxi saqlanib qoladi." />
      <section className={cn(cardCls, 'mb-6')}>
        <h2 className="mb-4 text-lg">Umumiy qoidalar</h2>
        <form onSubmit={(e) => { e.preventDefault(); saveSettings.mutate(); }} className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]">
          <div><label htmlFor="ff" className={labelCls}>Bepul yetkazish chegarasi (so‘m)</label><input id="ff" inputMode="numeric" value={ff} onChange={(e) => setFreeFrom(e.target.value.replace(/\D/g, ''))} className={cn(inputCls, 'border-line')} /><p className="mt-1.5 text-xs text-muted">Buyurtma (chegirmadan keyin) shu summadan oshsa, standart yetkazish bepul. Hozir: {formatPrice(data.freeFrom, 'uz')}</p></div>
          <div><label htmlFor="mm" className={labelCls}>Ekspress narxi (necha baravar)</label><input id="mm" inputMode="numeric" value={mm} onChange={(e) => setMult(e.target.value.replace(/\D/g, ''))} className={cn(inputCls, 'border-line')} /><p className="mt-1.5 text-xs text-muted">1 dan 5 gacha. Ekspress muddati standartning yarmi.</p></div>
          <Button type="submit" disabled={saveSettings.isPending || (freeFrom === null && mult === null) || !ff || !mm}>{saveSettings.isPending && <Loader2 size={16} className="animate-spin" />}Saqlash</Button>
        </form>
      </section>
      <section className="overflow-hidden rounded-3xl border border-line bg-surface">
        <div className="hidden border-b border-line bg-surface-2/50 px-4 py-3 text-xs font-extrabold uppercase tracking-wide text-muted sm:grid sm:grid-cols-[1fr_9rem_11rem_auto]"><span>Hudud (bosib tumanlarni oching)</span><span>Standart narx</span><span>Muddat</span><span className="w-20" /></div>
        <ul>{data.regions.map((r) => <RegionRow key={`${r.id}-${r.fee}-${r.days.join()}`} region={r} onChange={set} />)}</ul>
      </section>
    </div>
  );
}
