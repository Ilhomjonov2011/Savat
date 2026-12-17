import type { MetadataRoute } from 'next';
import { serverApiUrl, siteConfig } from '@/config/site';
import type { MetaResponse, ProductsResponse } from '@/types/product';

// Build paytida emas, so'rov paytida tuziladi (build vaqtida API ishlamasligi mumkin). Ma'lumot soatiga bir marta keshdan yangilanadi.
export const dynamic = 'force-dynamic';

async function get<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${serverApiUrl}${path}`, { next: { revalidate: 3600 } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    { url: siteConfig.url, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${siteConfig.url}/products`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${siteConfig.url}/products?discount=true`, lastModified: now, changeFrequency: 'daily', priority: 0.7 },
  ];

  const meta = await get<MetaResponse>('/products/meta');
  meta?.categories.forEach((c) => entries.push({ url: `${siteConfig.url}/products?category=${c.id}`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 }));

  for (let page = 1; page <= 50; page++) {
    const r = await get<ProductsResponse>(`/products?limit=48&page=${page}&sort=newest`);
    if (!r) break;
    r.items.forEach((p) => entries.push({ url: `${siteConfig.url}/products/${p.id}`, lastModified: new Date(p.createdAt), changeFrequency: 'weekly', priority: 0.6 }));
    if (page >= r.pages) break;
  }
  return entries;
}
