'use client';

import { Require } from '@/components/admin/AdminContext';
import { CategoriesManager } from '@/components/admin/Categories';

export default function Page() {
  return (
    <Require perm="products:read">
      <CategoriesManager />
    </Require>
  );
}
