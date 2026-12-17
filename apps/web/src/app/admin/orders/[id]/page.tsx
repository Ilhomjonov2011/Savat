'use client';

import { useParams } from 'next/navigation';
import { Require } from '@/components/admin/AdminContext';
import { OrderDetail } from '@/components/admin/Orders';

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return (
    <Require perm="orders:read">
      <OrderDetail id={decodeURIComponent(id)} />
    </Require>
  );
}
