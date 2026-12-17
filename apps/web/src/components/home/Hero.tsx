'use client';

import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { buttonClass } from '@/components/ui/Button';
import { siteConfig } from '@/config/site';
import { useT } from '@/i18n';

const orbit = [
  { e: '📱', cls: 'left-[6%] top-[14%]', d: '0s' },
  { e: '💻', cls: 'right-[4%] top-[22%]', d: '1.2s' },
  { e: '🎧', cls: 'left-[2%] bottom-[22%]', d: '2.1s' },
  { e: '👟', cls: 'right-[10%] bottom-[10%]', d: '0.7s' },
];

export function Hero() {
  const t = useT();
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 size-[34rem] rounded-full opacity-30 blur-3xl" style={{ background: 'radial-gradient(circle, var(--primary), transparent 65%)' }} />
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
        <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.12 } } }} className="space-y-6">
          <motion.h1 variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } }} className="text-4xl leading-[1.1] sm:text-5xl lg:text-6xl">
            {t.hero.title}
          </motion.h1>
          <motion.p variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } }} className="max-w-xl text-lg text-muted">{t.hero.text}</motion.p>
          <motion.div variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } }} className="flex flex-wrap gap-3">
            <Link href="/products" className={buttonClass('primary', 'lg', 'shine glow group')}>
              {t.hero.shop} <ArrowRight size={18} className="transition group-hover:translate-x-1" />
            </Link>
            <Link href="/products?discount=true" className={buttonClass('outline', 'lg')}>{t.hero.deals}</Link>
          </motion.div>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, ease: 'easeOut' }} className="relative mx-auto aspect-square w-full max-w-md">
          <span aria-hidden className="animate-pulse-ring absolute inset-[14%] rounded-full border-2 border-primary" />
          <span aria-hidden className="animate-pulse-ring absolute inset-[14%] rounded-full border-2 border-accent [animation-delay:1.2s]" />
          <span aria-hidden className="animate-spin-slow absolute inset-[4%] rounded-full border border-dashed border-line" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={siteConfig.logo} alt={siteConfig.name} className="animate-float absolute inset-[16%] size-[68%] rounded-full drop-shadow-[0_20px_50px_var(--primary)]" />
          {orbit.map((o) => (
            <span key={o.e} aria-hidden className={`animate-float absolute grid size-14 place-items-center rounded-2xl border border-line bg-surface text-2xl shadow-card ${o.cls}`} style={{ animationDelay: o.d }}>{o.e}</span>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
