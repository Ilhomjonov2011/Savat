export type Lang = 'uz' | 'ru' | 'en';
export type Localized = Record<Lang, string>;

export interface Product {
  id: string;
  name: Localized;
  description: Localized;
  type: string; // mahsulot turi (masalan: smartphone, sneakers)
  categoryId: string;
  brand: string;
  price: number; // so'm, chegirmadan keyingi narx
  hasDiscount: boolean;
  discountPercent: number; // 0 bo'lsa chegirma yo'q
  oldPrice: number | null; // chegirmadan oldingi narx
  image: string;
  stock: number;
  rating: number;
  reviewsCount: number;
  createdAt: string;
}

export interface Category {
  id: string;
  name: Localized;
  icon: string;
}
