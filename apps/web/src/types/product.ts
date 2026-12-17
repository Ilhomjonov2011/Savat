export type Lang = 'uz' | 'ru' | 'en';
export type Localized = Record<Lang, string>;

export interface Product {
  id: string;
  name: Localized;
  description: Localized;
  type: string;
  categoryId: string;
  brand: string;
  price: number;
  hasDiscount: boolean;
  discountPercent: number;
  oldPrice: number | null;
  image: string;
  stock: number;
  rating: number;
  reviewsCount: number;
  createdAt: string;
}

export interface ProductsResponse {
  items: Product[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface MetaResponse {
  categories: { id: string; name: Localized; icon: string; count: number }[];
  brands: { name: string; count: number }[];
  priceRange: { min: number; max: number };
}

export type SortKey = 'popular' | 'newest' | 'price_asc' | 'price_desc' | 'rating';

export interface Review { id: number; rating: number; text: string; author: string; createdAt: string }
export interface ReviewsResponse { items: Review[]; summary: { average: number; total: number; counts: { rating: number; count: number }[] }; page: number; pages: number }
export interface MyReview { canReview: boolean; purchased: boolean; review: { id: number; rating: number; text: string; status: string } | null }
