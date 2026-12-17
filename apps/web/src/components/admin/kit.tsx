'use client';

import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';

export const inputCls = 'h-11 w-full rounded-xl border bg-surface-2 px-3.5 text-sm outline-none transition focus:border-primary focus:bg-surface focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60';
export const labelCls = 'mb-1.5 block text-sm font-bold';
export const cardCls = 'rounded-3xl border border-line bg-surface p-5 sm:p-6';
export const thCls = 'px-4 py-3 text-left text-xs font-extrabold uppercase tracking-wide text-muted';
export const tdCls = 'px-4 py-3 align-middle text-sm';

export function PageHeader({ title, text, actions }: { title: string; text?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl sm:text-3xl">{title}</h1>{text && <p className="mt-1 text-muted">{text}</p>}</div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function FieldError({ message }: { message?: string }) {
  return message ? <p role="alert" className="mt-1.5 text-sm font-semibold text-accent">{message}</p> : null;
}

export function Pager({ page, pages, total, onChange }: { page: number; pages: number; total: number; onChange: (p: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm">
      <span className="text-muted">Jami: <strong className="text-ink">{total}</strong></span>
      <div className="flex items-center gap-2">
        <button disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Oldingi" className="grid size-9 place-items-center rounded-lg border border-line transition enabled:hover:border-primary enabled:hover:text-primary disabled:opacity-40"><ChevronLeft size={16} /></button>
        <span className="min-w-20 text-center font-bold">{page} / {pages}</span>
        <button disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Keyingi" className="grid size-9 place-items-center rounded-lg border border-line transition enabled:hover:border-primary enabled:hover:text-primary disabled:opacity-40"><ChevronRight size={16} /></button>
      </div>
    </div>
  );
}

export function TableCard({ children }: { children: React.ReactNode }) {
  return <div className="overflow-hidden rounded-3xl border border-line bg-surface"><div className="overflow-x-auto">{children}</div></div>;
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return <div className="space-y-px p-4">{Array.from({ length: rows }, (_, i) => <div key={i} className="skeleton h-12 rounded-lg" />)}</div>;
}

export function TableMessage({ children }: { children: React.ReactNode }) {
  return <div className="px-4 py-14 text-center text-muted">{children}</div>;
}

export function Badge({ tone = 'muted', children }: { tone?: 'muted' | 'primary' | 'accent' | 'good' | 'warn'; children: React.ReactNode }) {
  const tones = { muted: 'bg-surface-2 text-muted', primary: 'bg-primary/12 text-primary', accent: 'bg-accent/12 text-accent', good: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400', warn: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' };
  return <span className={cn('inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-extrabold', tones[tone])}>{children}</span>;
}

/** Xavfli amal oldidan tasdiqlash oynasi */
export function ConfirmDialog({ open, title, text, confirmLabel, danger, pending, onConfirm, onClose }: { open: boolean; title: string; text: string; confirmLabel: string; danger?: boolean; pending?: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title={title} className="max-w-md">
      <p className="text-muted">{text}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Bekor qilish</Button>
        <Button onClick={onConfirm} disabled={pending} className={danger ? 'bg-accent text-white hover:brightness-110' : undefined}>
          {pending && <Loader2 size={16} className="animate-spin" />}{confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

/** Yozayotganda har harfga so'rov ketmasligi uchun */
export function useDebounced<T>(value: T, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => { const id = setTimeout(() => setV(value), delay); return () => clearTimeout(id); }, [value, delay]);
  return v;
}

export const dateTime = (iso: string) => new Date(iso).toLocaleString('uz-UZ', { dateStyle: 'short', timeStyle: 'short' });
