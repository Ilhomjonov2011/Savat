'use client';

import { formatPhone } from '@/lib/delivery';
import { cn } from '@/lib/cn';

interface Props {
  value: string; // faqat 9 ta raqam
  onChange: (digits: string) => void;
  invalid?: boolean;
  id?: string;
}

export function PhoneField({ value, onChange, invalid, id }: Props) {
  return (
    <div className={cn('flex h-12 overflow-hidden rounded-xl border bg-surface-2 transition focus-within:border-primary focus-within:bg-surface focus-within:ring-4 focus-within:ring-primary/15', invalid ? 'border-accent' : 'border-line')}>
      <span className="grid place-items-center border-r border-line px-3 text-sm font-bold text-muted">+998</span>
      <input id={id} inputMode="numeric" autoComplete="tel-national" placeholder="90 123 45 67" value={formatPhone(value)} onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 9))} aria-invalid={invalid} className="min-w-0 flex-1 bg-transparent px-3 outline-none" />
    </div>
  );
}
