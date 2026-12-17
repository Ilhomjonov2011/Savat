import type { Metadata } from 'next';
import { OrderLookup } from '@/components/orders/OrderLookup';

export const metadata: Metadata = { title: 'Buyurtmani kuzatish' };

export default function OrdersPage() {
  return <OrderLookup />;
}
