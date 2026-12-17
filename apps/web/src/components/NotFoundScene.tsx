'use client';

import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { buttonClass } from '@/components/ui/Button';
import { siteConfig } from '@/config/site';
import { useT } from '@/i18n';

const lost = [
  { e: '🧦', x: '8%', y: '18%', r: -18 },
  { e: '🎧', x: '88%', y: '12%', r: 14 },
  { e: '📦', x: '4%', y: '70%', r: 10 },
  { e: '🔍', x: '92%', y: '66%', r: -12 },
  { e: '👟', x: '24%', y: '88%', r: 22 },
  { e: '📱', x: '76%', y: '90%', r: -20 },
];

export function NotFoundScene() {
  const t = useT();
  const router = useRouter();
  const [q, setQ] = useState('');

  // Sichqoncha harakatiga qarab logo va buyumlar siljiydi
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 80, damping: 18 });
  const sy = useSpring(my, { stiffness: 80, damping: 18 });
  const lx = useTransform(sx, (v) => v * 18);
  const ly = useTransform(sy, (v) => v * 18);
  const ix = useTransform(sx, (v) => v * -26);
  const iy = useTransform(sy, (v) => v * -26);

  const onMove = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };

  const digit = 'select-none text-[7rem] font-black leading-none sm:text-[11rem]';

  return (
    <section onPointerMove={onMove} className="relative isolate flex min-h-[78vh] items-center justify-center overflow-hidden px-4 py-16">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 -z-10 size-[44rem] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-3xl" style={{ background: 'radial-gradient(circle, var(--primary), var(--accent) 45%, transparent 70%)' }} />

      <motion.div style={{ x: ix, y: iy }} className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        {lost.map((l, i) => (
          <motion.span key={l.e} initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 0.9, scale: 1 }} transition={{ delay: 0.5 + i * 0.1, type: 'spring' }} className="absolute text-4xl sm:text-5xl" style={{ left: l.x, top: l.y, rotate: l.r }}>
            <span className="animate-float inline-block" style={{ animationDelay: `${i * 0.6}s` }}>{l.e}</span>
          </motion.span>
        ))}
      </motion.div>

      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="flex items-center justify-center gap-1 sm:gap-3" aria-label="404">
          <motion.span initial={{ y: -60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', delay: 0.1 }} className={digit} style={{ color: 'var(--primary)' }}>4</motion.span>
          <motion.div style={{ x: lx, y: ly }} className="relative size-28 sm:size-44">
            <span aria-hidden className="animate-pulse-ring absolute inset-0 rounded-full border-2 border-primary" />
            <span aria-hidden className="animate-pulse-ring absolute inset-0 rounded-full border-2 border-accent [animation-delay:1.2s]" />
            <motion.img src={siteConfig.logo} alt="" initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.25 }} whileHover={{ rotate: 360, scale: 1.08 }} className="animate-float relative size-full cursor-pointer rounded-full drop-shadow-[0_16px_40px_var(--primary)]" />
          </motion.div>
          <motion.span initial={{ y: -60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', delay: 0.2 }} className={digit} style={{ color: 'var(--accent)' }}>4</motion.span>
        </div>

        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }} className="mt-6 text-3xl sm:text-4xl">{t.notFound.title}</motion.h1>
        <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65 }} className="mt-3 max-w-md text-muted">{t.notFound.text}</motion.p>

        <motion.form initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75 }} onSubmit={(e) => { e.preventDefault(); router.push(q.trim() ? `/products?q=${encodeURIComponent(q.trim())}` : '/products'); }} className="group relative mt-7 w-full max-w-md">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted transition group-focus-within:text-primary" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.notFound.search} className="h-13 w-full rounded-2xl border border-line bg-surface pl-11 pr-4 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15" />
        </motion.form>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.85 }} className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/" className={buttonClass('primary', 'lg', 'shine')}>{t.notFound.home}</Link>
          <Link href="/products" className={buttonClass('outline', 'lg')}>{t.notFound.products}</Link>
        </motion.div>
      </div>
    </section>
  );
}
