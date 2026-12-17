'use client';

import { assetUrl } from '@/lib/assets';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button, buttonClass } from '@/components/ui/Button';
import { useT } from '@/i18n';
import { formatPrice } from '@/lib/format';
import { selectTotal, useCart } from '@/store/cart';
import { useSettings } from '@/store/settings';

export function CartDrawer() {
  const t = useT();
  const router = useRouter();
  const lang = useSettings((s) => s.lang);
  const { items, open, setOpen, setQty, remove } = useCart();
  const total = useCart(selectTotal);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
          <motion.aside key="panel" role="dialog" aria-label={t.cart.title} initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 320 }} className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-line bg-surface shadow-card">
            <div className="flex items-center justify-between border-b border-line p-5">
              <h2 className="text-xl">{t.cart.title}</h2>
              <button onClick={() => setOpen(false)} aria-label={t.cart.close} className="grid size-9 place-items-center rounded-lg transition hover:rotate-90 hover:bg-surface-2"><X size={20} /></button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
                <span className="grid size-20 place-items-center rounded-full bg-surface-2 text-muted"><ShoppingBag size={32} /></span>
                <h3 className="text-lg">{t.cart.empty}</h3>
                <p className="text-muted">{t.cart.emptyText}</p>
                <Link href="/products" onClick={() => setOpen(false)} className={buttonClass('primary', 'md', 'mt-2')}>{t.cart.browse}</Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 space-y-3 overflow-y-auto p-5">
                  <AnimatePresence initial={false}>
                    {items.map(({ product, quantity }) => (
                      <motion.li key={product.id} layout initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 60, height: 0 }} className="flex gap-3 rounded-2xl border border-line p-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={assetUrl(product.image)} alt="" className="size-20 rounded-xl object-cover" />
                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <p className="truncate font-bold">{product.name[lang]}</p>
                          <p className="text-sm font-extrabold text-primary">{formatPrice(product.price * quantity, lang)}</p>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1 rounded-lg bg-surface-2 p-0.5">
                              <button aria-label="-" onClick={() => setQty(product.id, quantity - 1)} className="grid size-7 place-items-center rounded-md transition hover:bg-surface"><Minus size={14} /></button>
                              <span className="w-6 text-center text-sm font-bold">{quantity}</span>
                              <button aria-label="+" onClick={() => setQty(product.id, quantity + 1)} className="grid size-7 place-items-center rounded-md transition hover:bg-surface"><Plus size={14} /></button>
                            </div>
                            <button aria-label={t.cart.remove} onClick={() => remove(product.id)} className="grid size-8 place-items-center rounded-lg text-muted transition hover:bg-accent/12 hover:text-accent"><Trash2 size={16} /></button>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <div className="space-y-3 border-t border-line p-5">
                  <div className="flex items-center justify-between text-lg">
                    <span className="text-muted">{t.cart.total}</span>
                    <strong className="text-xl">{formatPrice(total, lang)}</strong>
                  </div>
                  <Button size="lg" className="w-full" onClick={() => { setOpen(false); router.push('/checkout'); }}>{t.cart.checkout}</Button>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
