import type { Role } from '@/types/admin';
import type { OrderStatus } from '@/types/order';

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: 'Super Admin', ADMIN: 'Admin', MANAGER: 'Menejer', PRODUCT_MANAGER: 'Mahsulot menejeri', ORDER_MANAGER: 'Buyurtma menejeri', SUPPORT: 'Yordam operatori', COURIER: 'Kuryer', CUSTOMER: 'Mijoz (xodim emas)',
};

export const ROLE_HELP: Record<Exclude<Role, 'CUSTOMER'>, string> = {
  SUPER_ADMIN: 'Hammasi, shu jumladan xodimlar va audit jurnali',
  ADMIN: 'Xodimlardan tashqari hammasi',
  MANAGER: 'Statistika, buyurtmalar (holat o‘zgartirish), mijozlar, mahsulotlarni ko‘rish',
  PRODUCT_MANAGER: 'Mahsulotlar va kategoriyalarni boshqarish',
  ORDER_MANAGER: 'Statistika, buyurtmalar, mijozlar',
  SUPPORT: 'Buyurtma va mijozlarni faqat ko‘rish',
  COURIER: 'Buyurtmalarni ko‘rish; faqat "Yo‘lda" va "Yetkazildi" belgilash',
};

export const NEXT_STATUS: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  PLACED: { to: 'CONFIRMED', label: 'Buyurtmani tasdiqlash' },
  CONFIRMED: { to: 'PREPARING', label: 'Tayyorlashni boshlash' },
  PREPARING: { to: 'HANDED_TO_COURIER', label: 'Kuryerga topshirish' },
  HANDED_TO_COURIER: { to: 'ON_THE_WAY', label: 'Yo‘lga chiqdi' },
  ON_THE_WAY: { to: 'DELIVERED', label: 'Yetkazib berildi' },
};

export const ACTION_LABELS: Record<string, string> = {
  'product.create': 'Mahsulot qo‘shildi', 'product.update': 'Mahsulot tahrirlandi', 'product.delete': 'Mahsulot o‘chirildi',
  'category.create': 'Kategoriya qo‘shildi', 'category.update': 'Kategoriya tahrirlandi', 'category.delete': 'Kategoriya o‘chirildi',
  'order.status': 'Buyurtma holati o‘zgardi', 'coupon.create': 'Kupon qo‘shildi', 'coupon.update': 'Kupon tahrirlandi', 'coupon.delete': 'Kupon o‘chirildi', 'review.status': 'Sharh holati o‘zgardi', 'review.delete': 'Sharh o‘chirildi', 'delivery.region': 'Yetkazish narxi o‘zgardi', 'delivery.district.add': 'Tuman qo‘shildi', 'delivery.district.remove': 'Tuman o‘chirildi', 'delivery.settings': 'Yetkazish sozlamalari o‘zgardi', 'product.import': 'Mahsulotlar CSV orqali yuklandi', 'staff.role': 'Xodim roli o‘zgardi',
};

export const ERROR_TEXT: Record<string, string> = {
  PRODUCT_IN_USE: 'Bu mahsulot buyurtmalarda ishlatilgan, o‘chirib bo‘lmaydi. Uni arxivlang.',
  CATEGORY_NOT_EMPTY: 'Kategoriyada mahsulot yoki ichki kategoriya bor. Avval ularni ko‘chiring.',
  INVALID_PARENT: 'Kategoriya o‘zining ichki kategoriyasiga ota bo‘la olmaydi.',
  INVALID_TRANSITION: 'Bu holatga o‘tib bo‘lmaydi (boshqa xodim allaqachon o‘zgartirgan bo‘lishi mumkin).',
  FORBIDDEN: 'Bu amal uchun ruxsatingiz yo‘q.',
  USER_NOT_FOUND: 'Bu raqam bilan ro‘yxatdan o‘tgan foydalanuvchi topilmadi. Avval u saytda ro‘yxatdan o‘tishi kerak.',
  SELF_ROLE: 'O‘zingizning rolingizni o‘zgartira olmaysiz.',
  LAST_SUPER_ADMIN: 'Oxirgi Super Adminni olib tashlab bo‘lmaydi.',
  COUPON_EXISTS: 'Bunday kod allaqachon mavjud.',
  COUPON_USED: 'Bu kupon ishlatilgan, o‘chirib bo‘lmaydi. Uni o‘chirib qo‘ying (faolsizlantiring).',
  INVALID_PERCENT: 'Foiz 1 dan 90 gacha bo‘lishi kerak.',
  DISTRICT_EXISTS: 'Bu tuman allaqachon qo‘shilgan.',
  INVALID_DAYS: 'Muddat: eng kam kun eng ko‘p kundan katta bo‘lmasin.',
  EMPTY_FILE: 'Fayl bo‘sh yoki faqat sarlavhadan iborat.',
  MISSING_COLUMNS: 'CSV faylda kerakli ustunlar yo‘q. Namuna faylni yuklab oling.',
  TOO_MANY_ROWS: 'Bir martada 500 tadan ortiq mahsulot yuklab bo‘lmaydi. Faylni bo‘lib yuklang.',
  INVALID_FILE: 'Bu fayl matnli CSV emas.',
  NO_FILE: 'Fayl tanlanmadi.',
  INVALID_IMAGE: 'Faqat PNG, JPG yoki WebP rasm yuklash mumkin.',
};

export const errorText = (e: unknown) => {
  const err = e as { status?: number; code?: string };
  if (err.status === 0) return 'Serverga ulanib bo‘lmadi.';
  if (err.status === 413) return 'Rasm hajmi 2 MB dan oshmasligi kerak.';
  if (err.status === 429) return 'Juda ko‘p so‘rov. Bir oz kuting.';
  return (err.code && ERROR_TEXT[err.code]) || 'Xatolik yuz berdi. Qayta urinib ko‘ring.';
};
