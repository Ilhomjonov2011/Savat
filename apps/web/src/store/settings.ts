import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Lang } from '@/types/product';

export type ThemeMode = 'light' | 'dark' | 'system';
export type Brand = 'ocean' | 'violet' | 'emerald' | 'rose' | 'amber' | 'custom';

interface SettingsState {
  theme: ThemeMode;
  lang: Lang;
  brand: Brand;
  customColor: string;
  setTheme: (t: ThemeMode) => void;
  setLang: (l: Lang) => void;
  setBrand: (b: Brand) => void;
  setCustomColor: (c: string) => void;
}

export const SETTINGS_KEY = 'savat-settings';

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'system',
      lang: 'uz',
      brand: 'ocean',
      customColor: '#2563eb',
      setTheme: (theme) => set({ theme }),
      setLang: (lang) => set({ lang }),
      setBrand: (brand) => set({ brand }),
      setCustomColor: (customColor) => set({ customColor, brand: 'custom' }),
    }),
    { name: SETTINGS_KEY, skipHydration: true },
  ),
);
