'use client';

import { Require } from '@/components/admin/AdminContext';
import { ProductsTable } from '@/components/admin/Products';

export default function Page() {
  return (
    <Require perm="products:read">
      <ProductsTable />
    </Require>
  );
}
