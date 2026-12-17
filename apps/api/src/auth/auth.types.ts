export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'MANAGER' | 'PRODUCT_MANAGER' | 'ORDER_MANAGER' | 'SUPPORT' | 'COURIER' | 'CUSTOMER';

export interface AuthUser {
  id: string;
  role: Role;
}

export interface PublicUser {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: Role;
  createdAt: string;
}

export const REFRESH_COOKIE = 'savat_rt';
export const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;
