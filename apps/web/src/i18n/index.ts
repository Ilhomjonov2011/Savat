import type { Lang } from '@/types/product';
import { useSettings } from '@/store/settings';
import { en } from './en';
import { ru } from './ru';
import { uz } from './uz';

export type Dict = typeof uz;

export const dictionaries: Record<Lang, Dict> = { uz, ru, en };
export const languages: { code: Lang; label: string }[] = [
  { code: 'uz', label: 'UZ' },
  { code: 'ru', label: 'RU' },
  { code: 'en', label: 'EN' },
];

/** Komponentlarda: const t = useT(); t.hero.title */
export function useT(): Dict {
  const lang = useSettings((s) => s.lang);
  return dictionaries[lang];
}
