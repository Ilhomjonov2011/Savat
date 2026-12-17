'use client';

import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useT } from '@/i18n';

interface InstallEvent extends Event { prompt: () => Promise<void> }

/** Brauzer "o'rnatish mumkin" desa, tugma chiqadi (PWA). Aks holda hech narsa ko'rsatilmaydi. */
export function InstallButton() {
  const t = useT();
  const [ev, setEv] = useState<InstallEvent | null>(null);
  useEffect(() => {
    const on = (e: Event) => { e.preventDefault(); setEv(e as InstallEvent); };
    window.addEventListener('beforeinstallprompt', on);
    return () => window.removeEventListener('beforeinstallprompt', on);
  }, []);
  if (!ev) return null;
  return (
    <button onClick={async () => { await ev.prompt(); setEv(null); }} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2 text-sm font-bold transition hover:border-primary hover:text-primary">
      <Download size={16} />{t.footer.install}
    </button>
  );
}
