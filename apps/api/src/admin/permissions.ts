import type { Role } from '../auth/auth.types';

export const PERMISSIONS = [
  'dashboard:view',
  'products:read',
  'products:write',
  'categories:write',
  'orders:read',
  'orders:write', // har qanday holatga o'tkazish (ruxsat etilgan ketma-ketlikda) va bekor qilish
  'orders:deliver', // faqat "Yo'lda" va "Yetkazib berildi" (kuryer)
  'customers:read',
  'coupons:manage',
  'reviews:moderate',
  'delivery:manage',
  'staff:manage',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const ALL: Permission[] = [...PERMISSIONS];

/** Har bir rol faqat o'ziga tegishli ruxsatlarga ega */
export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  SUPER_ADMIN: ALL,
  ADMIN: ALL.filter((p) => p !== 'staff:manage'),
  MANAGER: ['dashboard:view', 'products:read', 'orders:read', 'orders:write', 'customers:read', 'coupons:manage', 'reviews:moderate'],
  PRODUCT_MANAGER: ['products:read', 'products:write', 'categories:write'],
  ORDER_MANAGER: ['dashboard:view', 'orders:read', 'orders:write', 'customers:read'],
  SUPPORT: ['orders:read', 'customers:read', 'reviews:moderate'],
  COURIER: ['orders:read', 'orders:deliver'],
  CUSTOMER: [],
};

export const STAFF_ROLES: Role[] = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'PRODUCT_MANAGER', 'ORDER_MANAGER', 'SUPPORT', 'COURIER'];
