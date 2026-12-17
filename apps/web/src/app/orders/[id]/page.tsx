import type { Metadata } from 'next';
import { OrderView } from '@/components/orders/OrderView';

export const metadata: Metadata = { title: 'Buyurtma', robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderView id={decodeURIComponent(id)} />;
}
