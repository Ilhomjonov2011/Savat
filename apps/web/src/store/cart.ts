import { create } from 'zustand';
import { useEffect, useState } from 'react';
import { persist } from 'zustand/middleware';
import type { Product } from '@/types/product';

export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  open: boolean;
  add: (p: Product, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  setOpen: (o: boolean) => void;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      open: false,
      add: (product, qty = 1) =>
        set((s) => {
          const max = Math.max(product.stock, 1);
          const found = s.items.find((i) => i.product.id === product.id);
          if (found) {
            return { items: s.items.map((i) => (i.product.id === product.id ? { ...i, product, quantity: Math.min(i.quantity + qty, max) } : i)) };
          }
          return { items: [...s.items, { product, quantity: Math.min(qty, max) }] };
        }),
      setQty: (id, qty) =>
        set((s) => ({
          items: qty <= 0 ? s.items.filter((i) => i.product.id !== id) : s.items.map((i) => (i.product.id === id ? { ...i, quantity: Math.min(qty, Math.max(i.product.stock, 1)) } : i)),
        })),
      remove: (id) => set((s) => ({ items: s.items.filter((i) => i.product.id !== id) })),
      clear: () => set({ items: [] }),
      setOpen: (open) => set({ open }),
    }),
    { name: 'savat-cart', skipHydration: true, partialize: (s) => ({ items: s.items }) },
  ),
);

export const selectCount = (s: CartState) => s.items.reduce((n, i) => n + i.quantity, 0);
export const selectTotal = (s: CartState) => s.items.reduce((n, i) => n + i.quantity * i.product.price, 0);

/** Savat localStorage'dan o'qib bo'lingunicha false. Checkout'da "savat bo'sh" deb yalt etib ko'rsatmaslik uchun. */
export function useCartReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (useCart.persist.hasHydrated()) setReady(true);
    return useCart.persist.onFinishHydration(() => setReady(true));
  }, []);
  return ready;
}
