import { Localized } from '../products/product.entity';

export const ORDER_STATUSES = ['PLACED', 'CONFIRMED', 'PREPARING', 'HANDED_TO_COURIER', 'ON_THE_WAY', 'DELIVERED', 'CANCELLED'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface Order {
  id: string;
  status: OrderStatus;
  history: { status: OrderStatus; at: string }[];
  customer: { name: string; phone: string };
  delivery: { region: Localized; district: string; address: string; method: 'standard' | 'express'; fee: number; days: [number, number] };
  payment: { method: 'cash'; status: 'pending' };
  items: { productId: string; name: Localized; image: string; price: number; quantity: number }[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  total: number;
  comment?: string;
  createdAt: string;
}
