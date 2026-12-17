'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Toaster } from 'sonner';
import { refreshSession } from '@/lib/api';
import { hadSession, useAuth } from '@/store/auth';
import { useCart } from '@/store/cart';
import { useSettings } from '@/store/settings';

/** #rrggbb ranglar uchun matn rangi: yorqin fonda to'q, to'q fonda oq */
function onColor(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? '#0b1020' : '#ffffff';
}

function SettingsApplier({ onResolved }: { onResolved: (t: 'light' | 'dark') => void }) {
  const { theme, lang, brand, customColor } = useSettings();

  useEffect(() => {
    useSettings.persist.rehydrate();
    useCart.persist.rehydrate();
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') navigator.serviceWorker.register('/sw.js').catch(() => {});
    // Sahifa ochilganda oldingi sessiyani cookie orqali tiklaymiz
    if (hadSession()) refreshSession().then((ok) => { if (!ok && useAuth.getState().status === 'loading') useAuth.setState({ status: 'guest' }); });
    else useAuth.getState().clear();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved = theme === 'system' ? (mq.matches ? 'dark' : 'light') : theme;
      root.dataset.theme = resolved;
      onResolved(resolved);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme, onResolved]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.brand = brand;
    root.lang = lang;
    if (brand === 'custom') {
      root.style.setProperty('--primary', customColor);
      root.style.setProperty('--on-primary', onColor(customColor));
      root.style.setProperty('--accent', `color-mix(in srgb, ${customColor} 45%, #a855f7)`);
    } else {
      ['--primary', '--on-primary', '--accent'].forEach((p) => root.style.removeProperty(p));
    }
  }, [brand, customColor, lang]);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } } }));
  const [resolved, setResolved] = useState<'light' | 'dark'>('light');

  return (
    <QueryClientProvider client={client}>
      <SettingsApplier onResolved={setResolved} />
      {children}
      <Toaster theme={resolved} position="bottom-right" richColors closeButton />
    </QueryClientProvider>
  );
}
