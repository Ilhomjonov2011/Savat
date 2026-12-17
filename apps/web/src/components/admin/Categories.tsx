'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { adminApi } from '@/lib/admin-api';
import { cn } from '@/lib/cn';
import type { AdminCategory, CategoryInput } from '@/types/admin';
import { useAdmin } from './AdminContext';
import { flattenTree } from './ProductForm';
import { Badge, ConfirmDialog, FieldError, inputCls, labelCls, PageHeader, TableCard, TableMessage, TableSkeleton, tdCls, thCls } from './kit';
import { errorText } from './labels';

const schema = z.object({
  nameUz: z.string().trim().min(1, 'Nomini kiriting').max(60), nameRu: z.string().trim().min(1, 'Nomini kiriting').max(60), nameEn: z.string().trim().min(1, 'Nomini kiriting').max(60),
  icon: z.string().trim().min(1, 'Emoji kiriting').max(8), parentId: z.string().nullable(),
});

export function CategoriesManager() {
  const { can } = useAdmin();
  const qc = useQueryClient();
  const writable = can('categories:write');
  const list = useQuery({ queryKey: ['admin', 'categories'], queryFn: adminApi.categories });
  const tree = useMemo(() => flattenTree(list.data ?? []), [list.data]);
  const [editing, setEditing] = useState<AdminCategory | 'new' | null>(null);
  const [toDelete, setToDelete] = useState<AdminCategory | null>(null);

  const refresh = () => { qc.invalidateQueries({ queryKey: ['admin', 'categories'] }); qc.invalidateQueries({ queryKey: ['meta'] }); };
  const { register, handleSubmit, reset, formState: { errors } } = useForm<CategoryInput>({ resolver: zodResolver(schema), defaultValues: { nameUz: '', nameRu: '', nameEn: '', icon: '📦', parentId: null } });

  const open = (c: AdminCategory | 'new') => {
    reset(c === 'new' ? { nameUz: '', nameRu: '', nameEn: '', icon: '📦', parentId: null } : { nameUz: c.name.uz, nameRu: c.name.ru, nameEn: c.name.en, icon: c.icon, parentId: c.parentId });
    setEditing(c);
  };

  const save = useMutation({
    mutationFn: (v: CategoryInput) => { const body = { ...v, parentId: v.parentId || null }; return editing === 'new' ? adminApi.createCategory(body) : adminApi.updateCategory((editing as AdminCategory).id, body); },
    onSuccess: () => { toast.success('Kategoriya saqlandi'); setEditing(null); refresh(); },
    onError: (e) => toast.error(errorText(e)),
  });
  const del = useMutation({
    mutationFn: (id: string) => adminApi.deleteCategory(id),
    onSuccess: () => { toast.success('Kategoriya o‘chirildi'); setToDelete(null); refresh(); },
    onError: (e) => { toast.error(errorText(e)); setToDelete(null); },
  });

  // O'zi va uning avlodlarini ota sifatida tanlab bo'lmaydi (server ham tekshiradi)
  const blocked = new Set<string>();
  if (editing && editing !== 'new') { const walk = (id: string) => { blocked.add(id); list.data?.filter((c) => c.parentId === id).forEach((c) => walk(c.id)); }; walk(editing.id); }

  const field = (name: 'nameUz' | 'nameRu' | 'nameEn' | 'icon', label: string) => (
    <div><label htmlFor={`c-${name}`} className={labelCls}>{label}</label><input id={`c-${name}`} {...register(name)} className={cn(inputCls, errors[name] ? 'border-accent' : 'border-line')} /><FieldError message={errors[name]?.message} /></div>
  );

  return (
    <div>
      <PageHeader title="Kategoriyalar" text="Kategoriyalar daraxti: ichki kategoriyalar ota kategoriya ostida ko‘rinadi" actions={writable && <Button onClick={() => open('new')}><Plus size={18} />Kategoriya qo‘shish</Button>} />
      <TableCard>
        {list.isLoading ? <TableSkeleton rows={5} /> : list.isError ? <TableMessage>Yuklab bo‘lmadi.</TableMessage> : (
          <table className="w-full min-w-[640px]">
            <thead className="border-b border-line bg-surface-2/50"><tr><th className={thCls}>Kategoriya</th><th className={thCls}>Ruscha</th><th className={thCls}>Inglizcha</th><th className={thCls}>Mahsulot</th><th className={cn(thCls, 'text-right')}>Amallar</th></tr></thead>
            <tbody className="divide-y divide-line">
              {tree.map((c) => (
                <tr key={c.id} className="transition hover:bg-surface-2/40">
                  <td className={tdCls}><div className="flex items-center gap-2" style={{ paddingLeft: c.depth * 24 }}>{c.depth > 0 && <span className="text-muted">└</span>}<span className="text-xl">{c.icon}</span><span className="font-bold">{c.name.uz}</span></div></td>
                  <td className={tdCls}>{c.name.ru}</td><td className={tdCls}>{c.name.en}</td>
                  <td className={tdCls}><Badge tone={c.count ? 'primary' : 'muted'}>{c.count}</Badge></td>
                  <td className={cn(tdCls, 'text-right')}>{writable ? <div className="flex justify-end gap-1"><button onClick={() => open(c)} aria-label="Tahrirlash" className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-primary/12 hover:text-primary"><Pencil size={17} /></button><button onClick={() => setToDelete(c)} aria-label="O‘chirish" className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-accent/12 hover:text-accent"><Trash2 size={17} /></button></div> : <span className="text-xs text-muted">Faqat ko‘rish</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </TableCard>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Yangi kategoriya' : 'Kategoriyani tahrirlash'}>
        <form onSubmit={handleSubmit((v) => save.mutate(v))} noValidate className="space-y-4">
          {field('nameUz', 'Nomi (o‘zbekcha)')}{field('nameRu', 'Nomi (ruscha)')}{field('nameEn', 'Nomi (inglizcha)')}{field('icon', 'Emoji belgi')}
          <div><label htmlFor="c-parent" className={labelCls}>Ota kategoriya</label>
            <select id="c-parent" {...register('parentId', { setValueAs: (v) => v || null })} className={cn(inputCls, 'border-line')}>
              <option value="">Yo‘q (asosiy kategoriya)</option>
              {tree.filter((c) => !blocked.has(c.id)).map((c) => <option key={c.id} value={c.id}>{'— '.repeat(c.depth)}{c.name.uz}</option>)}
            </select></div>
          <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="outline" onClick={() => setEditing(null)}>Bekor</Button><Button type="submit" disabled={save.isPending}>{save.isPending && <Loader2 size={16} className="animate-spin" />}Saqlash</Button></div>
        </form>
      </Modal>
      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} title="Kategoriyani o‘chirish" text={`"${toDelete?.name.uz}" o‘chiriladi. Ichida mahsulot yoki ichki kategoriya bo‘lsa, o‘chirib bo‘lmaydi.`} confirmLabel="O‘chirish" danger pending={del.isPending} onConfirm={() => toDelete && del.mutate(toDelete.id)} />
    </div>
  );
}
