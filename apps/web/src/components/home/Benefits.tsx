'use client';

import { Headphones, RotateCcw, Truck, Wallet } from 'lucide-react';
import { useT } from '@/i18n';

export function Benefits() {
  const t = useT();
  const items = [
    { icon: Truck, text: t.benefits.delivery },
    { icon: Wallet, text: t.benefits.payment },
    { icon: RotateCcw, text: t.benefits.returns },
    { icon: Headphones, text: t.benefits.support },
  ];
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {items.map(({ icon: Icon, text }) => (
          <div key={text[0]} className="group flex items-start gap-4 bg-surface p-6 transition hover:bg-surface-2">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/12 text-primary transition duration-300 group-hover:scale-110 group-hover:rotate-6"><Icon size={22} /></span>
            <div>
              <h3 className="text-base tracking-normal">{text[0]}</h3>
              <p className="mt-1 text-sm text-muted">{text[1]}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
