'use client';

import { useT } from '@/i18n';
import { Benefits } from './Benefits';
import { CategoryRail } from './CategoryRail';
import { Hero } from './Hero';
import { ProductRail } from './ProductRail';

export function HomeSections() {
  const t = useT();
  return (
    <div className="space-y-16 pb-4">
      <Hero />
      <CategoryRail />
      <ProductRail title={t.sections.deals} query={{ discount: true, sort: 'popular' }} href="/products?discount=true" />
      <ProductRail title={t.sections.popular} query={{ sort: 'popular' }} href="/products" />
      <ProductRail title={t.sections.newest} query={{ sort: 'newest' }} href="/products?sort=newest" />
      <Benefits />
    </div>
  );
}
