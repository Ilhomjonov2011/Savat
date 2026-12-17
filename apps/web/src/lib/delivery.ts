import type { DeliveryInfo, DeliveryMethod, Region } from '@/types/order';

/** Ekranda ko'rsatish uchun. Haqiqiy narxni server hisoblaydi (apps/api/src/delivery/delivery.service.ts), formulalar bir xil. */
export function quoteDelivery(info: DeliveryInfo, region: Region | undefined, method: DeliveryMethod, subtotal: number) {
  if (!region) return { fee: 0, days: [0, 0] as [number, number], free: false };
  const express = method === 'express';
  const fee = express ? region.fee * info.expressMultiplier : subtotal >= info.freeFrom ? 0 : region.fee;
  const days: [number, number] = express ? [1, Math.max(1, Math.ceil(region.days[1] / 2))] : region.days;
  return { fee, days, free: fee === 0 };
}

export const formatDays = (d: [number, number]) => (d[0] === d[1] ? `${d[0]}` : `${d[0]}–${d[1]}`);

/** "901234567" -> "90 123 45 67" */
export const formatPhone = (digits: string) => digits.replace(/^(\d{0,2})(\d{0,3})(\d{0,2})(\d{0,2}).*$/, (_, a, b, c, d) => [a, b, c, d].filter(Boolean).join(' '));
