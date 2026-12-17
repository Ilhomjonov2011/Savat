'use client';

import { WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useT } from '@/i18n';

export function OfflineView() {
  const t = useT();
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="grid size-20 place-items-center rounded-full bg-surface-2 text-muted"><WifiOff size={34} /></span>
      <h1 className="text-3xl">{t.offline.title}</h1>
      <p className="text-muted">{t.offline.text}</p>
      <Button size="lg" onClick={() => { const from = new URLSearchParams(window.location.search).get('from'); window.location.href = from && from.startsWith('/') && !from.startsWith('//') ? from : '/'; }}>{t.offline.retry}</Button>
    </section>
  );
}
