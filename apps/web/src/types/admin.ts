import type { Order, OrderStatus } from './order';
import type { Localized, Product } from './product';

export type Permission = 'dashboard:view' | 'products:read' | 'products:write' | 'categories:write' | 'orders:read' | 'orders:write' | 'orders:deliver' | 'customers:read' | 'coupons:manage' | 'reviews:moderate' | 'delivery:manage' | 'staff:manage';
export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'MANAGER' | 'PRODUCT_MANAGER' | 'ORDER_MANAGER' | 'SUPPORT' | 'COURIER' | 'CUSTOMER';

export interface AdminMe { id: string; name: string; role: Role; permissions: Permission[] }
export interface Paged<T> { items: T[]; total: number; page: number; limit: number; pages: number }
export type AdminProduct = Product & { isActive: boolean; regularPrice: number };
export interface AdminCategory { id: string; name: Localized; icon: string; parentId: string | null; sortOrder: number; count: number }

export interface ProductInput {
  nameUz: string; nameRu: string; nameEn: string;
  descriptionUz: string; descriptionRu: string; descriptionEn: string;
  type: string; categoryId: string; brand: string;
  price: number; discountPercent: number; stock: number; image: string; isActive: boolean;
}
export interface CategoryInput { nameUz: string; nameRu: string; nameEn: string; icon: string; parentId: string | null }

export interface OrderRow { id: string; status: OrderStatus; customerName: string; phone: string; region: string; total: number; createdAt: string; method: string; itemsCount: number }
export type AdminOrder = Order;
export interface CustomerRow { id: string; name: string; phone: string; email: string | null; createdAt: string; ordersCount: number; spent: number }
export interface StaffRow { id: string; name: string; phone: string; role: Role; createdAt: string }
export interface AuditRow { id: number; actor: string; action: string; entity: string; entityId: string | null; meta: Record<string, unknown> | null; at: string }

export interface Stats {
  totals: { revenue: number; orders: number; pending: number; inDelivery: number; customers: number; products: number; lowStock: number };
  daily: { day: string; orders: number; revenue: number }[];
  topProducts: { id: string; name: string; image: string; qty: number; revenue: number }[];
  regions: { region: string; orders: number; revenue: number }[];
  statuses: { status: OrderStatus; count: number }[];
}

export interface ImportResult { ok: boolean; dryRun: boolean; total: number; valid: number; imported: number; errors: { row: number; errors: string[] }[]; preview: string[] }

export interface Coupon { id: number; code: string; type: 'percent' | 'fixed'; value: number; minOrder: number; maxUses: number | null; usedCount: number; expiresAt: string | null; isActive: boolean; createdAt: string }
export interface CouponInput { code: string; type: 'percent' | 'fixed'; value: number; minOrder: number; maxUses: number | null; expiresAt: string | null; isActive: boolean }

export interface AdminReview { id: number; rating: number; text: string; status: 'visible' | 'hidden'; createdAt: string; productId: string; product: string; author: string; phone: string }
