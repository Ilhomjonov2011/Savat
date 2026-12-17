'use client';

import { Suspense } from 'react';
import { Require } from '@/components/admin/AdminContext';
import { OrdersTable } from '@/components/admin/Orders';

export default function Page() {
  return (
    <Require perm="orders:read">
      <Suspense><OrdersTable /></Suspense>
    </Require>
  );
}
