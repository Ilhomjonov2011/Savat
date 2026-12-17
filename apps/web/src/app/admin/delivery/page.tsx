'use client';

import { Require } from '@/components/admin/AdminContext';
import { DeliveryManager } from '@/components/admin/ReviewsAndDelivery';

export default function Page() {
  return (
    <Require perm="delivery:manage">
      <DeliveryManager />
    </Require>
  );
}
