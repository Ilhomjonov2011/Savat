'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useT } from '@/i18n';
import { accountApi } from '@/lib/api';
import { useAuth } from '@/store/auth';

const KEY = ['account', 'favorite-ids'];

export function useFavorites() {
  const t = useT();
  const qc = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const status = useAuth((s) => s.status);

  const { data } = useQuery({ queryKey: KEY, queryFn: accountApi.favoriteIds, enabled: status === 'authed', staleTime: 60_000 });
  const ids = new Set(data?.ids ?? []);

  const mutation = useMutation({
    mutationFn: ({ id, on }: { id: string; on: boolean }) => (on ? accountApi.addFavorite(id) : accountApi.removeFavorite(id)),
    // Optimistik yangilash: yurakcha darhol o'zgaradi, xato bo'lsa orqaga qaytadi
    onMutate: async ({ id, on }) => {
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData<{ ids: string[] }>(KEY);
      qc.setQueryData<{ ids: string[] }>(KEY, (old) => ({ ids: on ? [...(old?.ids ?? []), id] : (old?.ids ?? []).filter((x) => x !== id) }));
      return { prev };
    },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(KEY, ctx.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: ['account', 'favorites'] }),
    onSuccess: (_d, { on }) => toast.success(on ? t.account.favorites.added : t.account.favorites.removed),
  });

  const toggle = (id: string) => {
    if (status !== 'authed') {
      toast.info(t.auth.loginToFav, { action: { label: t.header.login, onClick: () => router.push(`/login?next=${encodeURIComponent(pathname)}`) } });
      return;
    }
    mutation.mutate({ id, on: !ids.has(id) });
  };

  return { ids, toggle };
}
