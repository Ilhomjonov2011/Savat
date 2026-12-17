import { cache } from 'react';
import { serverApiUrl } from '@/config/site';
import type { Product } from '@/types/product';

export type ServerProduct = { state: 'ok'; product: Product } | { state: 'missing' } | { state: 'error' };

/** Server tomonda mahsulotni oladi (SEO: title, description, JSON-LD). Bir so'rov ichida bir marta chaqiriladi. */
export const getServerProduct = cache(async (id: string): Promise<ServerProduct> => {
  try {
    const res = await fetch(`${serverApiUrl}/products/${encodeURIComponent(id)}`, { next: { revalidate: 60 } });
    if (res.status === 404) return { state: 'missing' };
    if (!res.ok) return { state: 'error' };
    return { state: 'ok', product: (await res.json()) as Product };
  } catch {
    return { state: 'error' }; // API vaqtincha ishlamasa, sahifa baribir ochiladi (mijoz tomonda yuklanadi)
  }
});
