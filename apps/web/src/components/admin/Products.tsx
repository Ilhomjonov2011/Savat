'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, ArchiveRestore, FileSpreadsheet, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { buttonClass } from '@/components/ui/Button';
import { adminApi } from '@/lib/admin-api';
import { assetUrl } from '@/lib/assets';
import { cn } from '@/lib/cn';
import { formatPrice } from '@/lib/format';
import type { AdminProduct } from '@/types/admin';
import { useAdmin } from './AdminContext';
import { Badge, ConfirmDialog, inputCls, PageHeader, Pager, TableCard, TableMessage, TableSkeleton, tdCls, thCls, useDebounced } from './kit';
import { errorText } from './labels';

export function ProductsTable() {
  const { can } = useAdmin();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<AdminProduct | null>(null);
  const q = useDebounced(search);

  const cats = useQuery({ queryKey: ['admin', 'categories'], queryFn: adminApi.categories });
  const list = useQuery({ queryKey: ['admin', 'products', q, category, status, page], queryFn: () => adminApi.products({ q, category, status, page, limit: 12 }) });
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'products'] });

  const toggle = useMutation({
    mutationFn: (p: AdminProduct) => adminApi.updateProduct(p.id, { isActive: !p.isActive }),
    onSuccess: (p) => { toast.success(p.isActive ? 'Mahsulot qayta faollashtirildi' : 'Mahsulot arxivlandi (do‘konda ko‘rinmaydi)'); refresh(); },
    onError: (e) => toast.error(errorText(e)),
  });
  const del = useMutation({
    mutationFn: (id: string) => adminApi.deleteProduct(id),
    onSuccess: () => { toast.success('Mahsulot o‘chirildi'); setToDelete(null); refresh(); },
    onError: (e) => { toast.error(errorText(e)); setToDelete(null); },
  });

  const catName = (id: string) => cats.data?.find((c) => c.id === id)?.name.uz ?? id;
  const writable = can('products:write');

  return (
    <div>
      <PageHeader title="Mahsulotlar" text="Do‘kondagi barcha mahsulotlarni boshqaring" actions={writable && <><Link href="/admin/products/import" className={buttonClass('outline', 'md')}><FileSpreadsheet size={18} />CSV import</Link><Link href="/admin/products/new" className={buttonClass('primary', 'md')}><Plus size={18} />Mahsulot qo‘shish</Link></>} />

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-56 flex-1"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Nomi, brendi yoki ID bo‘yicha qidirish" className={cn(inputCls, 'border-line pl-10')} /></div>
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className={cn(inputCls, 'w-auto border-line')} aria-label="Kategoriya"><option value="">Barcha kategoriyalar</option>{cats.data?.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name.uz}</option>)}</select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={cn(inputCls, 'w-auto border-line')} aria-label="Holat"><option value="">Barcha holatlar</option><option value="active">Faol</option><option value="archived">Arxivlangan</option><option value="low">Zaxirasi kam</option></select>
      </div>

      <TableCard>
        {list.isLoading ? <TableSkeleton /> : list.isError ? <TableMessage>Yuklab bo‘lmadi. <button onClick={() => list.refetch()} className="font-bold text-primary">Qayta urinish</button></TableMessage> : list.data!.items.length === 0 ? <TableMessage>Mahsulot topilmadi</TableMessage> : (
          <table className="w-full min-w-[820px]">
            <thead className="border-b border-line bg-surface-2/50"><tr><th className={thCls}>Mahsulot</th><th className={thCls}>Kategoriya</th><th className={thCls}>Narx</th><th className={thCls}>Zaxira</th><th className={thCls}>Holat</th><th className={cn(thCls, 'text-right')}>Amallar</th></tr></thead>
            <tbody className="divide-y divide-line">
              {list.data!.items.map((p) => (
                <tr key={p.id} className="transition hover:bg-surface-2/40">
                  <td className={tdCls}><div className="flex items-center gap-3">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={assetUrl(p.image)} alt="" className="size-12 rounded-xl object-cover" /><div className="min-w-0"><p className="max-w-64 truncate font-bold">{p.name.uz}</p><p className="text-xs text-muted">{p.brand} · {p.id}</p></div></div></td>
                  <td className={tdCls}>{catName(p.categoryId)}</td>
                  <td className={tdCls}><p className="font-bold">{formatPrice(p.price, 'uz')}</p>{p.hasDiscount && <p className="text-xs text-muted"><s>{formatPrice(p.regularPrice, 'uz')}</s> · -{p.discountPercent}%</p>}</td>
                  <td className={tdCls}><Badge tone={p.stock === 0 ? 'accent' : p.stock <= 5 ? 'warn' : 'good'}>{p.stock === 0 ? 'Tugagan' : `${p.stock} dona`}</Badge></td>
                  <td className={tdCls}><Badge tone={p.isActive ? 'good' : 'muted'}>{p.isActive ? 'Faol' : 'Arxivda'}</Badge></td>
                  <td className={cn(tdCls, 'text-right')}>
                    {writable ? (
                      <div className="flex justify-end gap-1">
                        <Link href={`/admin/products/${p.id}`} aria-label="Tahrirlash" title="Tahrirlash" className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-primary/12 hover:text-primary"><Pencil size={17} /></Link>
                        <button onClick={() => toggle.mutate(p)} disabled={toggle.isPending} aria-label={p.isActive ? 'Arxivlash' : 'Faollashtirish'} title={p.isActive ? 'Arxivlash' : 'Faollashtirish'} className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-amber-500/15 hover:text-amber-500">{p.isActive ? <Archive size={17} /> : <ArchiveRestore size={17} />}</button>
                        <button onClick={() => setToDelete(p)} aria-label="O‘chirish" title="O‘chirish" className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-accent/12 hover:text-accent"><Trash2 size={17} /></button>
                      </div>
                    ) : <span className="text-xs text-muted">Faqat ko‘rish</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {list.data && list.data.total > 0 && <Pager page={list.data.page} pages={list.data.pages} total={list.data.total} onChange={setPage} />}
      </TableCard>

      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} title="Mahsulotni o‘chirish" text={`"${toDelete?.name.uz}" butunlay o‘chiriladi. Agar u buyurtmalarda ishlatilgan bo‘lsa, o‘chirib bo‘lmaydi va uni arxivlash kerak.`} confirmLabel="O‘chirish" danger pending={del.isPending} onConfirm={() => toDelete && del.mutate(toDelete.id)} />
    </div>
  );
}
