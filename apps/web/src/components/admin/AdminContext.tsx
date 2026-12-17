'use client';

import { createContext, useContext } from 'react';
import type { AdminMe, Permission } from '@/types/admin';

interface Ctx { me: AdminMe; can: (p: Permission) => boolean }
export const AdminCtx = createContext<Ctx | null>(null);

export const useAdmin = () => {
  const c = useContext(AdminCtx);
  if (!c) throw new Error('useAdmin must be used inside AdminShell');
  return c;
};

/** Sahifa uchun ruxsat bo'lmasa, "Ruxsat yo'q" ko'rsatadi (server baribir tekshiradi: bu faqat qulaylik uchun) */
export function Require({ perm, children }: { perm: Permission; children: React.ReactNode }) {
  const { can } = useAdmin();
  if (!can(perm)) return <Forbidden />;
  return <>{children}</>;
}

export function Forbidden() {
  return (
    <div className="grid min-h-[50vh] place-items-center text-center">
      <div className="space-y-2">
        <p className="text-5xl">🔒</p>
        <h1 className="text-2xl">Ruxsat yo‘q</h1>
        <p className="text-muted">Bu bo‘limni ko‘rish uchun sizning rolingizda huquq yo‘q.</p>
      </div>
    </div>
  );
}
