'use client';

import { Require } from '@/components/admin/AdminContext';
import { ReviewsModeration } from '@/components/admin/ReviewsAndDelivery';

export default function Page() {
  return (
    <Require perm="reviews:moderate">
      <ReviewsModeration />
    </Require>
  );
}
