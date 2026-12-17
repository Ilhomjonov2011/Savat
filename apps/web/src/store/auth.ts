import { create } from 'zustand';
import type { User } from '@/types/auth';

const HINT_KEY = 'savat-had-session';

interface AuthState {
  status: 'loading' | 'authed' | 'guest';
  user: User | null;
  /** Access token faqat xotirada turadi (localStorage'da emas): XSS bilan o'g'irlab bo'lmaydi. Refresh token esa HttpOnly cookie'da. */
  accessToken: string | null;
  setSession: (user: User, accessToken: string) => void;
  setUser: (user: User) => void;
  clear: () => void;
}

export const useAuth = create<AuthState>((set) => ({
  status: 'loading',
  user: null,
  accessToken: null,
  setSession: (user, accessToken) => {
    try { localStorage.setItem(HINT_KEY, '1'); } catch {}
    set({ status: 'authed', user, accessToken });
  },
  setUser: (user) => set({ user }),
  clear: () => {
    try { localStorage.removeItem(HINT_KEY); } catch {}
    set({ status: 'guest', user: null, accessToken: null });
  },
}));

/** Avval hech qachon kirmagan mehmon uchun keraksiz refresh so'rovi yubormaslik uchun */
export const hadSession = () => {
  try { return localStorage.getItem(HINT_KEY) === '1'; } catch { return false; }
};
