'use client';

import { Require } from '@/components/admin/AdminContext';
import { ProductForm } from '@/components/admin/ProductForm';

export default function Page() {
  return (
    <Require perm="products:write">
      <ProductForm />
    </Require>
  );
}
