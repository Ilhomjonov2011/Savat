import { relations, sql } from 'drizzle-orm';
import { boolean, check, index, integer, jsonb, pgEnum, pgTable, primaryKey, real, serial, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

type Localized = { uz: string; ru: string; en: string };

export const userRole = pgEnum('user_role', ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'PRODUCT_MANAGER', 'ORDER_MANAGER', 'SUPPORT', 'COURIER', 'CUSTOMER']);
export const orderStatus = pgEnum('order_status', ['PLACED', 'CONFIRMED', 'PREPARING', 'HANDED_TO_COURIER', 'ON_THE_WAY', 'DELIVERED', 'CANCELLED']);

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  phone: text('phone').notNull().unique(), // 998901234567
  email: text('email').unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: userRole('role').notNull().default('CUSTOMER'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Refresh token sessiyalari. Tokenning o'zi emas, faqat SHA-256 hash'i saqlanadi. */
export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    family: uuid('family').notNull(), // token rotatsiyasi zanjiri; qayta ishlatilsa butun zanjir bekor qilinadi
    tokenHash: text('token_hash').notNull(),
    userAgent: text('user_agent'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('sessions_token_hash_idx').on(t.tokenHash), index('sessions_user_idx').on(t.userId), index('sessions_family_idx').on(t.family)],
);

export const categories = pgTable('categories', {
  id: text('id').primaryKey(), // slug
  nameUz: text('name_uz').notNull(),
  nameRu: text('name_ru').notNull(),
  nameEn: text('name_en').notNull(),
  icon: text('icon').notNull().default(''),
  parentId: text('parent_id'),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const products = pgTable(
  'products',
  {
    id: text('id').primaryKey(),
    nameUz: text('name_uz').notNull(),
    nameRu: text('name_ru').notNull(),
    nameEn: text('name_en').notNull(),
    descriptionUz: text('description_uz').notNull(),
    descriptionRu: text('description_ru').notNull(),
    descriptionEn: text('description_en').notNull(),
    type: text('type').notNull(),
    categoryId: text('category_id').notNull().references(() => categories.id),
    brand: text('brand').notNull(),
    price: integer('price').notNull(), // so'm
    discountPercent: integer('discount_percent').notNull().default(0),
    oldPrice: integer('old_price'),
    image: text('image').notNull(),
    stock: integer('stock').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true), // arxivlangan mahsulot do'konda ko'rinmaydi
    rating: real('rating').notNull().default(0),
    reviewsCount: integer('reviews_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('products_category_idx').on(t.categoryId),
    index('products_brand_idx').on(t.brand),
    index('products_price_idx').on(t.price),
    index('products_created_idx').on(t.createdAt),
    // Ombor hech qachon manfiy bo'la olmaydi: bir vaqtda ko'p buyurtma kelganda ham baza o'zi himoya qiladi
    check('products_stock_nonneg', sql`${t.stock} >= 0`),
  ],
);

export const addresses = pgTable(
  'addresses',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    regionId: text('region_id').notNull(),
    districtId: text('district_id').notNull(),
    street: text('street').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('addresses_user_idx').on(t.userId)],
);

export const favorites = pgTable(
  'favorites',
  {
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    productId: text('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.productId] })],
);

export const orders = pgTable(
  'orders',
  {
    id: text('id').primaryKey(), // SV-12345678
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }), // mehmon buyurtmasi uchun null
    status: orderStatus('status').notNull().default('PLACED'),
    customerName: text('customer_name').notNull(),
    phone: text('phone').notNull(),
    regionId: text('region_id').notNull(),
    regionName: jsonb('region_name').$type<Localized>().notNull(),
    districtName: text('district_name').notNull(),
    address: text('address').notNull(),
    method: text('method').$type<'standard' | 'express'>().notNull(),
    fee: integer('fee').notNull(),
    daysMin: integer('days_min').notNull(),
    daysMax: integer('days_max').notNull(),
    paymentMethod: text('payment_method').$type<'cash'>().notNull().default('cash'),
    subtotal: integer('subtotal').notNull(),
    discount: integer('discount').notNull().default(0), // kupon chegirmasi (so'm)
    couponCode: text('coupon_code'),
    total: integer('total').notNull(),
    comment: text('comment'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('orders_status_idx').on(t.status), index('orders_user_idx').on(t.userId), index('orders_phone_idx').on(t.phone), index('orders_created_idx').on(t.createdAt)],
);

export const orderItems = pgTable(
  'order_items',
  {
    id: serial('id').primaryKey(),
    orderId: text('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
    productId: text('product_id').notNull().references(() => products.id),
    // Buyurtma vaqtidagi nusxa: keyin mahsulot narxi/nomi o'zgarsa ham eski buyurtma buzilmaydi
    name: jsonb('name').$type<Localized>().notNull(),
    image: text('image').notNull(),
    price: integer('price').notNull(),
    quantity: integer('quantity').notNull(),
  },
  (t) => [index('order_items_order_idx').on(t.orderId), check('order_items_qty_pos', sql`${t.quantity} > 0`)],
);

export const orderEvents = pgTable(
  'order_events',
  {
    id: serial('id').primaryKey(),
    orderId: text('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
    status: orderStatus('status').notNull(),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('order_events_order_idx').on(t.orderId)],
);

export const ordersRelations = relations(orders, ({ many }) => ({ items: many(orderItems), events: many(orderEvents) }));
export const orderItemsRelations = relations(orderItems, ({ one }) => ({ order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }) }));
export const orderEventsRelations = relations(orderEvents, ({ one }) => ({ order: one(orders, { fields: [orderEvents.orderId], references: [orders.id] }) }));

/** Admin amallari jurnali: kim, nima, qachon qildi */
export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    actorId: uuid('actor_id').references(() => users.id, { onDelete: 'set null' }),
    actorName: text('actor_name').notNull(), // xodim keyin o'chirilsa ham jurnalda ismi qoladi
    action: text('action').notNull(),
    entity: text('entity').notNull(),
    entityId: text('entity_id'),
    meta: jsonb('meta').$type<Record<string, unknown>>(),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('audit_at_idx').on(t.at)],
);

/** Promokodlar. Chegirmani va ishlatilgan sonini faqat server hisoblaydi. */
export const coupons = pgTable(
  'coupons',
  {
    id: serial('id').primaryKey(),
    code: text('code').notNull(), // doim KATTA harflarda
    type: text('type').$type<'percent' | 'fixed'>().notNull(),
    value: integer('value').notNull(), // percent: 1..90, fixed: so'm
    minOrder: integer('min_order').notNull().default(0),
    maxUses: integer('max_uses'), // null = cheklanmagan
    usedCount: integer('used_count').notNull().default(0),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('coupons_code_idx').on(t.code), check('coupons_value_pos', sql`${t.value} > 0`)],
);

/** Mahsulot sharhlari. Bitta mijoz bitta mahsulotga bir marta sharh yozadi va faqat uni olgan bo'lsa. */
export const reviews = pgTable(
  'reviews',
  {
    id: serial('id').primaryKey(),
    productId: text('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(),
    text: text('text').notNull(),
    status: text('status').$type<'visible' | 'hidden'>().notNull().default('visible'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('reviews_user_product_idx').on(t.userId, t.productId), index('reviews_product_idx').on(t.productId), check('reviews_rating_range', sql`${t.rating} between 1 and 5`)],
);

/** Yetkazish hududlari: narx va muddatni admin paneldan o'zgartirish mumkin. Eski buyurtmalarda narx buyurtma vaqtida saqlangan. */
export const deliveryRegions = pgTable('delivery_regions', {
  id: text('id').primaryKey(),
  nameUz: text('name_uz').notNull(),
  nameRu: text('name_ru').notNull(),
  nameEn: text('name_en').notNull(),
  fee: integer('fee').notNull(),
  daysMin: integer('days_min').notNull(),
  daysMax: integer('days_max').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const deliveryDistricts = pgTable(
  'delivery_districts',
  {
    regionId: text('region_id').notNull().references(() => deliveryRegions.id, { onDelete: 'cascade' }),
    id: text('id').notNull(),
    name: text('name').notNull(),
  },
  (t) => [primaryKey({ columns: [t.regionId, t.id] })],
);

/** Oddiy kalit-qiymat sozlamalar (bepul yetkazish chegarasi va h.k.) */
export const settings = pgTable('settings', { key: text('key').primaryKey(), value: jsonb('value').$type<unknown>().notNull() });
