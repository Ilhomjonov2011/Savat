import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ProductsView } from '@/components/products/ProductsView';

export const metadata: Metadata = { title: 'Mahsulotlar' };

export default function ProductsPage() {
  // useSearchParams() ishlatilgani uchun Suspense kerak
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-7xl px-4 py-8" />}>
      <ProductsView />
    </Suspense>
  );
}
