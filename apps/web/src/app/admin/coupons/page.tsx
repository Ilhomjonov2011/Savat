'use client';

import { Require } from '@/components/admin/AdminContext';
import { CouponsManager } from '@/components/admin/Coupons';

export default function Page() {
  return (
    <Require perm="coupons:manage">
      <CouponsManager />
    </Require>
  );
}
