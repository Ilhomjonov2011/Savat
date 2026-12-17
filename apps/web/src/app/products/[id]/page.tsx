import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductDetails } from '@/components/products/ProductDetails';
import { siteConfig } from '@/config/site';
import { getServerProduct } from '@/lib/server-products';

type Props = { params: Promise<{ id: string }> };
const abs = (p: string) => (p.startsWith('http') ? p : `${siteConfig.url}${p}`);

// SEO: har bir mahsulot uchun alohida title, description va Open Graph (ijtimoiy tarmoqlarda chiroyli havola)
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const r = await getServerProduct(id);
  if (r.state !== 'ok') return { title: 'Mahsulot' };
  const p = r.product;
  return {
    title: p.name.uz,
    description: p.description.uz,
    alternates: { canonical: `/products/${p.id}` },
    openGraph: { title: p.name.uz, description: p.description.uz, images: [abs(p.image)], type: 'website', url: `/products/${p.id}` },
    twitter: { card: 'summary_large_image', title: p.name.uz, description: p.description.uz, images: [abs(p.image)] },
  };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const r = await getServerProduct(id);
  if (r.state === 'missing') notFound(); // qidiruv tizimlariga to'g'ri 404 holati qaytadi

  // Google qidiruvida narx va mavjudlik ko'rinishi uchun (structured data)
  const jsonLd = r.state === 'ok' ? {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: r.product.name.uz,
    description: r.product.description.uz,
    image: abs(r.product.image),
    sku: r.product.id,
    brand: { '@type': 'Brand', name: r.product.brand },
    aggregateRating: r.product.reviewsCount > 0 ? { '@type': 'AggregateRating', ratingValue: r.product.rating, reviewCount: r.product.reviewsCount } : undefined,
    offers: { '@type': 'Offer', url: `${siteConfig.url}/products/${r.product.id}`, priceCurrency: 'UZS', price: r.product.price, availability: r.product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
  } : null;

  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />}
      <ProductDetails id={id} />
    </>
  );
}
