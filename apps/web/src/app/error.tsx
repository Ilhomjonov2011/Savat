'use client';

import { TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useT } from '@/i18n';

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  const t = useT();
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="grid size-20 place-items-center rounded-full bg-accent/12 text-accent"><TriangleAlert size={34} /></span>
      <h1 className="text-3xl">{t.error.title}</h1>
      <p className="text-muted">{t.error.text}</p>
      <Button size="lg" onClick={reset}>{t.error.retry}</Button>
    </section>
  );
}
