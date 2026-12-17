import { siteConfig } from '@/config/site';
import { useAuth } from '@/store/auth';
import type { Address, User } from '@/types/auth';
import type { CreateOrderPayload, DeliveryInfo, Order } from '@/types/order';
import type { MetaResponse, MyReview, Product, ProductsResponse, ReviewsResponse } from '@/types/product';

export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string, public body?: unknown) {
    super(message);
  }
}

interface Options {
  method?: string;
  body?: unknown;
  /** 'required': token shart. 'optional': bor bo'lsa yuboriladi (masalan, checkout) */
  auth?: 'required' | 'optional';
  retried?: boolean;
}

let refreshing: Promise<boolean> | null = null;

/** Access token eskirganda cookie'dagi refresh token bilan yangisini oladi. Bir vaqtda bitta so'rov ketadi. */
export function refreshSession(): Promise<boolean> {
  refreshing ??= (async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(`${siteConfig.apiUrl}/auth/refresh`, { method: 'POST', credentials: 'include' });
        if (res.ok) {
          const data = (await res.json()) as { user: User; accessToken: string };
          useAuth.getState().setSession(data.user, data.accessToken);
          return true;
        }
        const body = await res.json().catch(() => ({}));
        if (body?.code === 'REFRESH_RACE' && attempt === 0) { await new Promise((r) => setTimeout(r, 400)); continue; } // boshqa oyna yangiladi, qayta urinamiz
        break;
      } catch {
        return false; // tarmoq xatosi: sessiyani o'chirmaymiz
      }
    }
    useAuth.getState().clear();
    return false;
  })().finally(() => { refreshing = null; });
  return refreshing;
}

/** Barcha API chaqiruvlari shu service layer orqali o'tadi. */
export async function request<T>(path: string, opts: Options = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers['content-type'] = 'application/json';
  const token = useAuth.getState().accessToken;
  if (opts.auth && token) headers.authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${siteConfig.apiUrl}${path}`, { method: opts.method, headers, credentials: 'include', body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined });
  } catch {
    throw new ApiError(0, 'network');
  }

  // Token eskirgan bo'lsa bir marta yangilab qayta urinamiz
  if (res.status === 401 && opts.auth && !opts.retried && (token || opts.auth === 'required')) {
    if (await refreshSession()) return request<T>(path, { ...opts, retried: true });
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, res.status === 429 ? 'rate_limit' : 'server', body?.code);
  }
  return res.status === 204 ? (undefined as T) : (res.json() as Promise<T>);
}

export type ProductQuery = Record<string, string | number | boolean | undefined>;

export const toQuery = (q: ProductQuery) => {
  const p = new URLSearchParams();
  Object.entries(q).forEach(([k, v]) => v !== undefined && v !== '' && p.set(k, String(v)));
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const productsApi = {
  list: (q: ProductQuery) => request<ProductsResponse>(`/products${toQuery(q)}`),
  meta: () => request<MetaResponse>('/products/meta'),
  get: (id: string) => request<Product>(`/products/${encodeURIComponent(id)}`),
};

export const deliveryApi = {
  regions: () => request<DeliveryInfo>('/delivery/regions'),
};

export const ordersApi = {
  create: (payload: CreateOrderPayload) => request<Order>('/orders', { method: 'POST', body: payload, auth: 'optional' }),
  track: (id: string, phone?: string) => request<Order>(`/orders/${encodeURIComponent(id)}${phone ? `?phone=${phone}` : ''}`, { auth: 'optional' }),
};

export const authApi = {
  register: (b: { name: string; phone: string; password: string; email?: string }) => request<{ user: User; accessToken: string }>('/auth/register', { method: 'POST', body: b }),
  login: (b: { phone: string; password: string }) => request<{ user: User; accessToken: string }>('/auth/login', { method: 'POST', body: b }),
  logout: () => request<void>('/auth/logout', { method: 'POST' }),
};

export const accountApi = {
  orders: () => request<Order[]>('/account/orders', { auth: 'required' }),
  addresses: () => request<Address[]>('/account/addresses', { auth: 'required' }),
  addAddress: (b: { label: string; regionId: string; districtId: string; street: string }) => request<Address>('/account/addresses', { method: 'POST', body: b, auth: 'required' }),
  removeAddress: (id: string) => request<void>(`/account/addresses/${id}`, { method: 'DELETE', auth: 'required' }),
  favoriteIds: () => request<{ ids: string[] }>('/account/favorites/ids', { auth: 'required' }),
  favorites: () => request<Product[]>('/account/favorites', { auth: 'required' }),
  addFavorite: (id: string) => request<void>(`/account/favorites/${id}`, { method: 'PUT', auth: 'required' }),
  removeFavorite: (id: string) => request<void>(`/account/favorites/${id}`, { method: 'DELETE', auth: 'required' }),
  updateProfile: (b: { name?: string; email?: string }) => request<User>('/account/profile', { method: 'PATCH', body: b, auth: 'required' }),
  changePassword: (b: { current: string; next: string }) => request<void>('/account/password', { method: 'POST', body: b, auth: 'required' }),
};

export const couponsApi = {
  preview: (code: string, items: { productId: string; quantity: number }[]) => request<{ code: string; subtotal: number; discount: number }>('/coupons/preview', { method: 'POST', body: { code, items } }),
};

export const reviewsApi = {
  list: (productId: string, page = 1) => request<ReviewsResponse>(`/products/${encodeURIComponent(productId)}/reviews?page=${page}`),
  mine: (productId: string) => request<MyReview>(`/products/${encodeURIComponent(productId)}/reviews/me`, { auth: 'required' }),
  create: (productId: string, body: { rating: number; text: string }) => request<MyReview>(`/products/${encodeURIComponent(productId)}/reviews`, { method: 'POST', body, auth: 'required' }),
};
