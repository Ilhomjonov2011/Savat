'use client';

import { Require } from '@/components/admin/AdminContext';
import { ProductImport } from '@/components/admin/ProductImport';

export default function Page() {
  return (
    <Require perm="products:write">
      <ProductImport />
    </Require>
  );
}
