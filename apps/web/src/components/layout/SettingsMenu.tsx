'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Check, Monitor, Moon, Settings2, Sun } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { languages, useT } from '@/i18n';
import { cn } from '@/lib/cn';
import { type Brand, type ThemeMode, useSettings } from '@/store/settings';

const brands: { id: Exclude<Brand, 'custom'>; color: string }[] = [
  { id: 'ocean', color: '#38bdf8' },
  { id: 'violet', color: '#a78bfa' },
  { id: 'emerald', color: '#34d399' },
  { id: 'rose', color: '#fb7185' },
  { id: 'amber', color: '#fbbf24' },
];

export function SettingsMenu() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const s = useSettings();

  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, []);

  const themes: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
    { id: 'light', label: t.settings.light, icon: Sun },
    { id: 'dark', label: t.settings.dark, icon: Moon },
    { id: 'system', label: t.settings.system, icon: Monitor },
  ];

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-label={t.header.settings} aria-expanded={open} className="grid size-10 place-items-center rounded-xl text-ink transition hover:bg-surface-2 hover:text-primary">
        <Settings2 size={20} className={cn('transition-transform duration-500', open && 'rotate-90')} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 top-12 z-50 w-72 origin-top-right rounded-2xl border border-line bg-surface p-4 shadow-card"
          >
            <p className="mb-2 text-sm font-bold text-muted">{t.settings.theme}</p>
            <div className="grid grid-cols-3 gap-1.5">
              {themes.map(({ id, label, icon: Icon }) => (
                <button key={id} onClick={() => s.setTheme(id)} className={cn('flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-xs font-semibold transition', s.theme === id ? 'border-primary bg-primary/10 text-primary' : 'border-line text-muted hover:border-primary/50 hover:text-ink')}>
                  <Icon size={18} />
                  {label}
                </button>
              ))}
            </div>

            <p className="mb-2 mt-4 text-sm font-bold text-muted">{t.settings.language}</p>
            <div className="grid grid-cols-3 gap-1.5">
              {languages.map((l) => (
                <button key={l.code} onClick={() => s.setLang(l.code)} className={cn('rounded-xl border py-2 text-sm font-bold transition', s.lang === l.code ? 'border-primary bg-primary/10 text-primary' : 'border-line text-muted hover:border-primary/50 hover:text-ink')}>
                  {l.label}
                </button>
              ))}
            </div>

            <p className="mb-2 mt-4 text-sm font-bold text-muted">{t.settings.brand}</p>
            <div className="flex items-center gap-2">
              {brands.map((b) => (
                <button key={b.id} onClick={() => s.setBrand(b.id)} aria-label={b.id} style={{ background: b.color }} className="grid size-8 place-items-center rounded-full ring-offset-2 ring-offset-surface transition hover:scale-110 data-[on=true]:ring-2 data-[on=true]:ring-ink" data-on={s.brand === b.id}>
                  {s.brand === b.id && <Check size={16} className="text-black/70" />}
                </button>
              ))}
              <label title={t.settings.custom} className={cn('relative grid size-8 cursor-pointer place-items-center overflow-hidden rounded-full border border-line transition hover:scale-110', s.brand === 'custom' && 'ring-2 ring-ink ring-offset-2 ring-offset-surface')} style={{ background: 'conic-gradient(#f43f5e,#f59e0b,#22c55e,#38bdf8,#a855f7,#f43f5e)' }}>
                <input type="color" value={s.customColor} onChange={(e) => s.setCustomColor(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" aria-label={t.settings.custom} />
              </label>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
