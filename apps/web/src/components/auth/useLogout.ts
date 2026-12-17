'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { authApi } from '@/lib/api';
import { useAuth } from '@/store/auth';

export function useLogout() {
  const qc = useQueryClient();
  const router = useRouter();
  return useCallback(async () => {
    await authApi.logout().catch(() => {}); // server cookie'ni o'chirib, sessiyani bekor qiladi
    useAuth.getState().clear();
    qc.removeQueries({ queryKey: ['account'] }); // keyingi foydalanuvchi eski ma'lumotni ko'rmasligi uchun
    router.push('/');
  }, [qc, router]);
}

/** ?next= faqat sayt ichidagi yo'lga ruxsat beradi (open redirect'dan himoya) */
export const safeNext = (next: string | null, fallback = '/account') => (next && next.startsWith('/') && !next.startsWith('//') ? next : fallback);
