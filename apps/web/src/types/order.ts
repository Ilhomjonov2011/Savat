import type { Localized } from './product';

export type OrderStatus = 'PLACED' | 'CONFIRMED' | 'PREPARING' | 'HANDED_TO_COURIER' | 'ON_THE_WAY' | 'DELIVERED' | 'CANCELLED';
export type DeliveryMethod = 'standard' | 'express';

export interface Region {
  id: string;
  name: Localized;
  fee: number;
  days: [number, number];
  districts: { id: string; name: string }[];
}

export interface DeliveryInfo {
  regions: Region[];
  freeFrom: number;
  expressMultiplier: number;
}

export interface Order {
  id: string;
  status: OrderStatus;
  history: { status: OrderStatus; at: string }[];
  customer: { name: string; phone: string };
  delivery: { region: Localized; district: string; address: string; method: DeliveryMethod; fee: number; days: [number, number] };
  payment: { method: 'cash'; status: 'pending' };
  items: { productId: string; name: Localized; image: string; price: number; quantity: number }[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  total: number;
  comment?: string;
  createdAt: string;
}

export interface CreateOrderPayload {
  customerName: string;
  phone: string;
  regionId: string;
  districtId: string;
  address: string;
  method: DeliveryMethod;
  payment: 'cash';
  comment?: string;
  couponCode?: string;
  items: { productId: string; quantity: number }[];
}
