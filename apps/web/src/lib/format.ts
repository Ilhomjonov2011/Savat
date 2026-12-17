import type { Lang } from '@/types/product';

const unit: Record<Lang, string> = { uz: 'so‘m', ru: 'сум', en: 'UZS' };

/** 1250000 -> "1 250 000 so'm" */
export function formatPrice(value: number, lang: Lang): string {
  const n = Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${n} ${unit[lang]}`;
}
