'use client';

import { useParams } from 'next/navigation';
import { Require } from '@/components/admin/AdminContext';
import { ProductForm } from '@/components/admin/ProductForm';

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return (
    <Require perm="products:write">
      <ProductForm id={id} />
    </Require>
  );
}
