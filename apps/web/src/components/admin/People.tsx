'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus, Search } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { PhoneField } from '@/components/ui/PhoneField';
import { adminApi } from '@/lib/admin-api';
import { cn } from '@/lib/cn';
import { formatPrice } from '@/lib/format';
import type { Role } from '@/types/admin';
import { useAdmin } from './AdminContext';
import { Badge, cardCls, dateTime, inputCls, labelCls, PageHeader, Pager, TableCard, TableMessage, TableSkeleton, tdCls, thCls, useDebounced } from './kit';
import { ACTION_LABELS, errorText, ROLE_HELP, ROLE_LABELS } from './labels';

const STAFF_ROLES = Object.keys(ROLE_HELP) as Exclude<Role, 'CUSTOMER'>[];

export function CustomersTable() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounced(search);
  const list = useQuery({ queryKey: ['admin', 'customers', q, page], queryFn: () => adminApi.customers({ q, page, limit: 15 }) });
  const { can } = useAdmin();

  return (
    <div>
      <PageHeader title="Mijozlar" text="Ro‘yxatdan o‘tgan xaridorlar" />
      <div className="relative mb-4 max-w-md"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Ism, telefon yoki email" className={cn(inputCls, 'border-line pl-10')} /></div>
      <TableCard>
        {list.isLoading ? <TableSkeleton /> : list.isError ? <TableMessage>Yuklab bo‘lmadi.</TableMessage> : list.data!.items.length === 0 ? <TableMessage>Mijoz topilmadi</TableMessage> : (
          <table className="w-full min-w-[720px]">
            <thead className="border-b border-line bg-surface-2/50"><tr><th className={thCls}>Mijoz</th><th className={thCls}>Telefon</th><th className={thCls}>Buyurtmalar</th><th className={thCls}>Xaridlar summasi</th><th className={thCls}>Ro‘yxatdan o‘tgan</th></tr></thead>
            <tbody className="divide-y divide-line">
              {list.data!.items.map((c) => (
                <tr key={c.id} className="transition hover:bg-surface-2/40">
                  <td className={tdCls}><p className="font-bold">{c.name}</p>{c.email && <p className="text-xs text-muted">{c.email}</p>}</td>
                  <td className={tdCls}>+{c.phone}</td>
                  <td className={tdCls}>{c.ordersCount > 0 && can('orders:read') ? <Link href={`/admin/orders?userId=${c.id}`} className="font-bold text-primary hover:underline">{c.ordersCount} ta</Link> : <Badge>{c.ordersCount} ta</Badge>}</td>
                  <td className={cn(tdCls, 'font-bold')}>{formatPrice(c.spent, 'uz')}</td>
                  <td className={cn(tdCls, 'text-muted')}>{dateTime(c.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {list.data && list.data.total > 0 && <Pager page={list.data.page} pages={list.data.pages} total={list.data.total} onChange={setPage} />}
      </TableCard>
    </div>
  );
}

export function StaffManager() {
  const { me } = useAdmin();
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['admin', 'staff'], queryFn: adminApi.staff });
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<Exclude<Role, 'CUSTOMER'>>('MANAGER');
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'staff'] });

  const add = useMutation({
    mutationFn: () => adminApi.addStaff(`998${phone}`, role),
    onSuccess: () => { toast.success('Xodim qo‘shildi'); setOpen(false); setPhone(''); refresh(); },
    onError: (e) => toast.error(errorText(e)),
  });
  const change = useMutation({
    mutationFn: ({ id, role }: { id: string; role: Role }) => adminApi.setRole(id, role),
    onSuccess: () => { toast.success('Rol o‘zgartirildi'); refresh(); },
    onError: (e) => { toast.error(errorText(e)); refresh(); },
  });

  return (
    <div>
      <PageHeader title="Xodimlar" text="Har bir rol faqat o‘ziga tegishli bo‘limlarni ko‘radi" actions={<Button onClick={() => setOpen(true)}><Plus size={18} />Xodim qo‘shish</Button>} />
      <TableCard>
        {list.isLoading ? <TableSkeleton rows={4} /> : list.isError ? <TableMessage>Yuklab bo‘lmadi.</TableMessage> : (
          <table className="w-full min-w-[620px]">
            <thead className="border-b border-line bg-surface-2/50"><tr><th className={thCls}>Xodim</th><th className={thCls}>Telefon</th><th className={thCls}>Rol</th><th className={thCls}>Qo‘shilgan</th></tr></thead>
            <tbody className="divide-y divide-line">
              {list.data!.map((s) => (
                <tr key={s.id}>
                  <td className={cn(tdCls, 'font-bold')}>{s.name}{s.id === me.id && <span className="ml-2 text-xs font-semibold text-muted">(siz)</span>}</td>
                  <td className={tdCls}>+{s.phone}</td>
                  <td className={tdCls}>
                    <select value={s.role} disabled={s.id === me.id || change.isPending} onChange={(e) => change.mutate({ id: s.id, role: e.target.value as Role })} aria-label={`${s.name} roli`} className={cn(inputCls, 'h-9 w-auto min-w-48 border-line')}>
                      {STAFF_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                      <option value="CUSTOMER">Xodimlikdan olib tashlash</option>
                    </select>
                  </td>
                  <td className={cn(tdCls, 'text-muted')}>{dateTime(s.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </TableCard>

      <section className={cn(cardCls, 'mt-6')}>
        <h2 className="mb-3 text-lg">Rollar nima qila oladi</h2>
        <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {STAFF_ROLES.map((r) => <div key={r}><dt className="font-bold">{ROLE_LABELS[r]}</dt><dd className="text-sm text-muted">{ROLE_HELP[r]}</dd></div>)}
        </dl>
      </section>

      <Modal open={open} onClose={() => setOpen(false)} title="Xodim qo‘shish">
        <form onSubmit={(e) => { e.preventDefault(); if (phone.length === 9) add.mutate(); }} className="space-y-4">
          <p className="text-sm text-muted">Xodim avval saytda ro‘yxatdan o‘tgan bo‘lishi kerak. Telefon raqami orqali unga rol beriladi.</p>
          <div><label className={labelCls}>Telefon raqam</label><PhoneField value={phone} onChange={setPhone} /></div>
          <div><label htmlFor="srole" className={labelCls}>Rol</label><select id="srole" value={role} onChange={(e) => setRole(e.target.value as typeof role)} className={cn(inputCls, 'border-line')}>{STAFF_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select><p className="mt-1.5 text-xs text-muted">{ROLE_HELP[role]}</p></div>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>Bekor</Button><Button type="submit" disabled={phone.length !== 9 || add.isPending}>{add.isPending && <Loader2 size={16} className="animate-spin" />}Qo‘shish</Button></div>
        </form>
      </Modal>
    </div>
  );
}

export function AuditLog() {
  const [page, setPage] = useState(1);
  const list = useQuery({ queryKey: ['admin', 'audit', page], queryFn: () => adminApi.audit(page) });
  const detail = (m: Record<string, unknown> | null) => (m ? Object.entries(m).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : String(v)}`).join(' · ') : '');
  return (
    <div>
      <PageHeader title="Audit jurnali" text="Xodimlarning barcha muhim amallari" />
      <TableCard>
        {list.isLoading ? <TableSkeleton /> : list.isError ? <TableMessage>Yuklab bo‘lmadi.</TableMessage> : list.data!.items.length === 0 ? <TableMessage>Hali yozuv yo‘q</TableMessage> : (
          <table className="w-full min-w-[760px]">
            <thead className="border-b border-line bg-surface-2/50"><tr><th className={thCls}>Vaqt</th><th className={thCls}>Xodim</th><th className={thCls}>Amal</th><th className={thCls}>Obyekt</th><th className={thCls}>Tafsilot</th></tr></thead>
            <tbody className="divide-y divide-line">
              {list.data!.items.map((a) => (
                <tr key={a.id}><td className={cn(tdCls, 'whitespace-nowrap text-muted')}>{dateTime(a.at)}</td><td className={cn(tdCls, 'font-bold')}>{a.actor}</td><td className={tdCls}>{ACTION_LABELS[a.action] ?? a.action}</td><td className={cn(tdCls, 'text-muted')}>{a.entityId ?? a.entity}</td><td className={cn(tdCls, 'max-w-80 truncate text-muted')} title={detail(a.meta)}>{detail(a.meta)}</td></tr>
              ))}
            </tbody>
          </table>
        )}
        {list.data && list.data.total > 0 && <Pager page={list.data.page} pages={list.data.pages} total={list.data.total} onChange={setPage} />}
      </TableCard>
    </div>
  );
}
