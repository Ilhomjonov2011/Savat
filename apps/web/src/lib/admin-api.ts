import { siteConfig } from '@/config/site';
import { useAuth } from '@/store/auth';
import type { AdminReview, Coupon, CouponInput, ImportResult, AdminCategory, AdminMe, AdminOrder, AdminProduct, AuditRow, CategoryInput, CustomerRow, OrderRow, Paged, ProductInput, Role, StaffRow, Stats } from '@/types/admin';
import type { DeliveryInfo, OrderStatus } from '@/types/order';
import { ApiError, ProductQuery, refreshSession, request, toQuery } from './api';

const auth = { auth: 'required' } as const;

/** Fayl yuborish (multipart). Token eskirgan bo'lsa bir marta yangilab qayta urinadi. */
async function postFile<T>(path: string, file: File): Promise<T> {
  const send = () => {
    const fd = new FormData();
    fd.append('file', file);
    return fetch(`${siteConfig.apiUrl}${path}`, { method: 'POST', body: fd, credentials: 'include', headers: { authorization: `Bearer ${useAuth.getState().accessToken}` } });
  };
  let res: Response;
  try { res = await send(); } catch { throw new ApiError(0, 'network'); }
  if (res.status === 401 && (await refreshSession())) res = await send();
  if (!res.ok) { const body = await res.json().catch(() => ({})); throw new ApiError(res.status, 'server', body.code, body); }
  return res.json();
}

export const adminApi = {
  me: () => request<AdminMe>('/admin/me', auth),
  stats: () => request<Stats>('/admin/stats', auth),

  products: (q: ProductQuery) => request<Paged<AdminProduct>>(`/admin/products${toQuery(q)}`, auth),
  product: (id: string) => request<AdminProduct>(`/admin/products/${id}`, auth),
  createProduct: (body: ProductInput) => request<AdminProduct>('/admin/products', { ...auth, method: 'POST', body }),
  updateProduct: (id: string, body: Partial<ProductInput>) => request<AdminProduct>(`/admin/products/${id}`, { ...auth, method: 'PATCH', body }),
  deleteProduct: (id: string) => request<void>(`/admin/products/${id}`, { ...auth, method: 'DELETE' }),

  categories: () => request<AdminCategory[]>('/admin/categories', auth),
  createCategory: (body: CategoryInput) => request<AdminCategory>('/admin/categories', { ...auth, method: 'POST', body }),
  updateCategory: (id: string, body: Partial<CategoryInput>) => request<AdminCategory>(`/admin/categories/${id}`, { ...auth, method: 'PATCH', body }),
  deleteCategory: (id: string) => request<void>(`/admin/categories/${id}`, { ...auth, method: 'DELETE' }),

  orders: (q: ProductQuery) => request<Paged<OrderRow>>(`/admin/orders${toQuery(q)}`, auth),
  order: (id: string) => request<AdminOrder>(`/admin/orders/${encodeURIComponent(id)}`, auth),
  setStatus: (id: string, status: OrderStatus) => request<AdminOrder>(`/admin/orders/${encodeURIComponent(id)}/status`, { ...auth, method: 'PATCH', body: { status } }),

  coupons: () => request<Coupon[]>('/admin/coupons', auth),
  createCoupon: (body: CouponInput) => request<Coupon>('/admin/coupons', { ...auth, method: 'POST', body }),
  updateCoupon: (id: number, body: Partial<CouponInput>) => request<Coupon>(`/admin/coupons/${id}`, { ...auth, method: 'PATCH', body }),
  deleteCoupon: (id: number) => request<void>(`/admin/coupons/${id}`, { ...auth, method: 'DELETE' }),

  reviews: (q: ProductQuery) => request<Paged<AdminReview>>(`/admin/reviews${toQuery(q)}`, auth),
  setReviewStatus: (id: number, status: 'visible' | 'hidden') => request<{ id: number; status: string }>(`/admin/reviews/${id}/status`, { ...auth, method: 'PATCH', body: { status } }),
  deleteReview: (id: number) => request<void>(`/admin/reviews/${id}`, { ...auth, method: 'DELETE' }),

  delivery: () => request<DeliveryInfo>('/admin/delivery', auth),
  updateRegion: (id: string, body: { fee?: number; daysMin?: number; daysMax?: number }) => request<DeliveryInfo>(`/admin/delivery/regions/${id}`, { ...auth, method: 'PATCH', body }),
  addDistrict: (regionId: string, name: string) => request<DeliveryInfo>(`/admin/delivery/regions/${regionId}/districts`, { ...auth, method: 'POST', body: { name } }),
  removeDistrict: (regionId: string, districtId: string) => request<DeliveryInfo>(`/admin/delivery/regions/${regionId}/districts/${districtId}`, { ...auth, method: 'DELETE' }),
  updateDeliverySettings: (body: { freeFrom?: number; expressMultiplier?: number }) => request<DeliveryInfo>('/admin/delivery/settings', { ...auth, method: 'PATCH', body }),

  customers: (q: ProductQuery) => request<Paged<CustomerRow>>(`/admin/customers${toQuery(q)}`, auth),
  staff: () => request<StaffRow[]>('/admin/staff', auth),
  addStaff: (phone: string, role: Role) => request<StaffRow>('/admin/staff', { ...auth, method: 'POST', body: { phone, role } }),
  setRole: (id: string, role: Role) => request<StaffRow>(`/admin/staff/${id}`, { ...auth, method: 'PATCH', body: { role } }),
  audit: (page: number) => request<Paged<AuditRow>>(`/admin/audit?page=${page}`, auth),

  /** Rasm yuklash. */
  upload: (file: File) => postFile<{ url: string }>('/admin/uploads', file),
  /** CSV orqali ommaviy mahsulot yuklash. dryRun=true bo'lsa faqat tekshiradi. */
  importProducts: (file: File, dryRun: boolean) => postFile<ImportResult>(`/admin/products/import${dryRun ? '?dryRun=true' : ''}`, file),
};
