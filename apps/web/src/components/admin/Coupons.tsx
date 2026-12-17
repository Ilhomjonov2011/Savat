'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { adminApi } from '@/lib/admin-api';
import { cn } from '@/lib/cn';
import { formatPrice } from '@/lib/format';
import type { Coupon } from '@/types/admin';
import { Badge, ConfirmDialog, dateTime, inputCls, labelCls, PageHeader, TableCard, TableMessage, TableSkeleton, tdCls, thCls } from './kit';
import { errorText } from './labels';

interface Form { code: string; type: 'percent' | 'fixed'; value: string; minOrder: string; maxUses: string; expiresAt: string; isActive: boolean }
const empty: Form = { code: '', type: 'percent', value: '10', minOrder: '0', maxUses: '', expiresAt: '', isActive: true };

export function CouponsManager() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['admin', 'coupons'], queryFn: adminApi.coupons });
  const [editing, setEditing] = useState<Coupon | 'new' | null>(null);
  const [toDelete, setToDelete] = useState<Coupon | null>(null);
  const [form, setForm] = useState<Form>(empty);
  const [error, setError] = useState('');
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'coupons'] });

  const open = (c: Coupon | 'new') => {
    setError('');
    setForm(c === 'new' ? empty : { code: c.code, type: c.type, value: String(c.value), minOrder: String(c.minOrder), maxUses: c.maxUses?.toString() ?? '', expiresAt: c.expiresAt?.slice(0, 10) ?? '', isActive: c.isActive });
    setEditing(c);
  };

  const save = useMutation({
    mutationFn: () => {
      const body = { type: form.type, value: Number(form.value), minOrder: Number(form.minOrder || 0), maxUses: form.maxUses ? Number(form.maxUses) : null, expiresAt: form.expiresAt ? new Date(`${form.expiresAt}T23:59:59`).toISOString() : null, isActive: form.isActive };
      return editing === 'new' ? adminApi.createCoupon({ ...body, code: form.code.trim() }) : adminApi.updateCoupon((editing as Coupon).id, body);
    },
    onSuccess: () => { toast.success('Kupon saqlandi'); setEditing(null); refresh(); },
    onError: (e) => setError(errorText(e)),
  });
  const toggle = useMutation({ mutationFn: (c: Coupon) => adminApi.updateCoupon(c.id, { isActive: !c.isActive }), onSuccess: refresh, onError: (e) => toast.error(errorText(e)) });
  const del = useMutation({
    mutationFn: (id: number) => adminApi.deleteCoupon(id),
    onSuccess: () => { toast.success('Kupon o‘chirildi'); setToDelete(null); refresh(); },
    onError: (e) => { toast.error(errorText(e)); setToDelete(null); },
  });

  const valid = /^[A-Za-z0-9_-]{3,30}$/.test(form.code.trim()) || editing !== 'new';
  const status = (c: Coupon) => (!c.isActive ? <Badge>Faol emas</Badge> : c.expiresAt && new Date(c.expiresAt) < new Date() ? <Badge tone="warn">Muddati tugagan</Badge> : c.maxUses !== null && c.usedCount >= c.maxUses ? <Badge tone="warn">Limit tugagan</Badge> : <Badge tone="good">Faol</Badge>);

  return (
    <div>
      <PageHeader title="Kuponlar" text="Promokodlar: foiz yoki qat’iy summali chegirma" actions={<Button onClick={() => open('new')}><Plus size={18} />Kupon qo‘shish</Button>} />
      <TableCard>
        {list.isLoading ? <TableSkeleton rows={4} /> : list.isError ? <TableMessage>Yuklab bo‘lmadi.</TableMessage> : list.data!.length === 0 ? <TableMessage>Hali kupon yo‘q</TableMessage> : (
          <table className="w-full min-w-[760px]">
            <thead className="border-b border-line bg-surface-2/50"><tr><th className={thCls}>Kod</th><th className={thCls}>Chegirma</th><th className={thCls}>Minimal summa</th><th className={thCls}>Ishlatilgan</th><th className={thCls}>Muddati</th><th className={thCls}>Holati</th><th className={cn(thCls, 'text-right')}>Amallar</th></tr></thead>
            <tbody className="divide-y divide-line">
              {list.data!.map((c) => (
                <tr key={c.id} className="transition hover:bg-surface-2/40">
                  <td className={cn(tdCls, 'font-mono font-extrabold')}>{c.code}</td>
                  <td className={cn(tdCls, 'font-bold')}>{c.type === 'percent' ? `${c.value}%` : formatPrice(c.value, 'uz')}</td>
                  <td className={tdCls}>{c.minOrder ? formatPrice(c.minOrder, 'uz') : '–'}</td>
                  <td className={tdCls}>{c.usedCount}{c.maxUses !== null ? ` / ${c.maxUses}` : ''}</td>
                  <td className={cn(tdCls, 'text-muted')}>{c.expiresAt ? dateTime(c.expiresAt) : 'Cheklanmagan'}</td>
                  <td className={tdCls}>{status(c)}</td>
                  <td className={cn(tdCls, 'text-right')}>
                    <div className="flex justify-end gap-1">
                      <button onClick={() => toggle.mutate(c)} className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-muted transition hover:bg-surface-2 hover:text-ink">{c.isActive ? 'O‘chirib qo‘yish' : 'Yoqish'}</button>
                      <button onClick={() => open(c)} aria-label="Tahrirlash" className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-primary/12 hover:text-primary"><Pencil size={17} /></button>
                      <button onClick={() => setToDelete(c)} aria-label="O‘chirish" className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-accent/12 hover:text-accent"><Trash2 size={17} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </TableCard>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Yangi kupon' : 'Kuponni tahrirlash'}>
        <form onSubmit={(e) => { e.preventDefault(); setError(''); save.mutate(); }} className="space-y-4">
          <div><label htmlFor="cc" className={labelCls}>Kod</label><input id="cc" value={form.code} disabled={editing !== 'new'} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="YOZ2026" className={cn(inputCls, 'border-line font-mono uppercase')} /><p className="mt-1.5 text-xs text-muted">3–30 ta harf, raqam, _ yoki -. Mijoz katta-kichik harfni farqlamasdan yozadi.</p></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="ct" className={labelCls}>Turi</label><select id="ct" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as Form['type'] })} className={cn(inputCls, 'border-line')}><option value="percent">Foiz (%)</option><option value="fixed">Qat’iy summa (so‘m)</option></select></div>
            <div><label htmlFor="cv" className={labelCls}>{form.type === 'percent' ? 'Foiz (1–90)' : 'Summa (so‘m)'}</label><input id="cv" inputMode="numeric" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value.replace(/\D/g, '') })} className={cn(inputCls, 'border-line')} /></div>
            <div><label htmlFor="cm" className={labelCls}>Minimal buyurtma (so‘m)</label><input id="cm" inputMode="numeric" value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: e.target.value.replace(/\D/g, '') })} className={cn(inputCls, 'border-line')} /></div>
            <div><label htmlFor="cu" className={labelCls}>Necha marta ishlatiladi</label><input id="cu" inputMode="numeric" value={form.maxUses} placeholder="Cheklanmagan" onChange={(e) => setForm({ ...form, maxUses: e.target.value.replace(/\D/g, '') })} className={cn(inputCls, 'border-line')} /></div>
          </div>
          <div><label htmlFor="ce" className={labelCls}>Amal qilish muddati (shu kunning oxirigacha)</label><input id="ce" type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} className={cn(inputCls, 'border-line')} /></div>
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line p-3 text-sm font-bold"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="size-4 accent-[var(--primary)]" />Faol</label>
          {error && <p role="alert" className="text-sm font-semibold text-accent">{error}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setEditing(null)}>Bekor</Button><Button type="submit" disabled={!valid || !form.value || save.isPending}>{save.isPending && <Loader2 size={16} className="animate-spin" />}Saqlash</Button></div>
        </form>
      </Modal>
      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} title="Kuponni o‘chirish" text={`"${toDelete?.code}" kuponi o‘chiriladi. Agar u ishlatilgan bo‘lsa, o‘chirib bo‘lmaydi: uni "O‘chirib qo‘yish" (faolsizlantirish) bilan to‘xtating.`} confirmLabel="O‘chirish" danger pending={del.isPending} onConfirm={() => toDelete && del.mutate(toDelete.id)} />
    </div>
  );
}
