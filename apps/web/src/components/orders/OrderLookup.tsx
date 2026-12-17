'use client';

import { PackageSearch } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { PhoneField } from '@/components/ui/PhoneField';
import { useT } from '@/i18n';
import { LAST_ORDER_KEY } from './OrderView';

export function OrderLookup() {
  const t = useT();
  const router = useRouter();
  const [id, setId] = useState('');
  const [phone, setPhone] = useState('');
  const valid = id.trim().length >= 4 && phone.length === 9;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const orderId = id.trim().toUpperCase();
    sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify({ id: orderId, phone: `998${phone}` }));
    router.push(`/orders/${encodeURIComponent(orderId)}`);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <form onSubmit={submit} className="space-y-4 rounded-3xl border border-line bg-surface p-6 sm:p-8">
        <span className="grid size-14 place-items-center rounded-2xl bg-primary/12 text-primary"><PackageSearch size={26} /></span>
        <h1 className="text-3xl">{t.order.trackTitle}</h1>
        <p className="text-muted">{t.order.trackText}</p>
        <div>
          <label htmlFor="oid" className="mb-1.5 block text-sm font-bold">{t.order.orderId}</label>
          <input id="oid" value={id} onChange={(e) => setId(e.target.value)} placeholder="SV-12345678" className="h-12 w-full rounded-xl border border-line bg-surface-2 px-4 uppercase outline-none transition focus:border-primary focus:bg-surface focus:ring-4 focus:ring-primary/15" />
        </div>
        <div>
          <label htmlFor="ophone" className="mb-1.5 block text-sm font-bold">{t.checkout.phone}</label>
          <PhoneField id="ophone" value={phone} onChange={setPhone} />
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={!valid}>{t.order.find}</Button>
      </form>
    </div>
  );
}
