import { cn } from '@/lib/cn';
import type { OrderStatus } from '@/types/order';

const tone: Record<OrderStatus, string> = {
  PLACED: 'bg-primary/12 text-primary',
  CONFIRMED: 'bg-primary/12 text-primary',
  PREPARING: 'bg-accent/12 text-accent',
  HANDED_TO_COURIER: 'bg-accent/12 text-accent',
  ON_THE_WAY: 'bg-accent/12 text-accent',
  DELIVERED: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  CANCELLED: 'bg-surface-2 text-muted',
};

export const OrderStatusBadge = ({ status, label }: { status: OrderStatus; label: string }) => (
  <span className={cn('inline-flex rounded-full px-3 py-1 text-xs font-extrabold', tone[status])}>{label}</span>
);
