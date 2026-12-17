import { Category, Product } from '../products/product.entity';

// DIQQAT: bu faqat TEST (seed) ma'lumotlari. Haqiqiy backendda PostgreSQL + Prisma ishlatiladi (6-bosqich).

export const categories: Category[] = [
  { id: 'phones', name: { uz: 'Telefonlar', ru: 'Телефоны', en: 'Phones' }, icon: '📱' },
  { id: 'laptops', name: { uz: 'Noutbuklar', ru: 'Ноутбуки', en: 'Laptops' }, icon: '💻' },
  { id: 'audio', name: { uz: 'Audio', ru: 'Аудио', en: 'Audio' }, icon: '🎧' },
  { id: 'home', name: { uz: 'Uy uchun', ru: 'Для дома', en: 'Home' }, icon: '🏠' },
  { id: 'fashion', name: { uz: 'Kiyim-kechak', ru: 'Одежда', en: 'Fashion' }, icon: '👟' },
  { id: 'sport', name: { uz: 'Sport', ru: 'Спорт', en: 'Sports' }, icon: '🏋️' },
];

type Seed = [string, string, string, string, string, number, number, number, number, number, string];
// [id, categoryId, type, brand, name, price, discountPercent, oldPrice(0=yo'q), rating, stock, description]
const seed: Seed[] = [
  ['p001', 'phones', 'smartphone', 'Apple', "iPhone 15 128GB", 13500000, 12, 15341000, 4.8, 3, "Apple iPhone 15, 128GB xotira, 48MP kamera"],
  ['p002', 'phones', 'smartphone', 'Samsung', "Galaxy S24 256GB", 11200000, 15, 13176000, 4.7, 120, "Samsung Galaxy S24, AMOLED ekran, 256GB"],
  ['p003', 'phones', 'smartphone', 'Xiaomi', "Redmi Note 13 Pro", 3900000, 18, 4756000, 4.5, 0, "Xiaomi Redmi Note 13 Pro, 200MP kamera"],
  ['p004', 'phones', 'smartphone', 'Honor', "Honor X8b 256GB", 2800000, 0, 0, 4.3, 60, "Honor X8b, yengil va tezkor"],
  ['p005', 'laptops', 'laptop', 'Lenovo', "IdeaPad Slim 3 15", 6900000, 10, 7667000, 4.4, 8, "Lenovo IdeaPad Slim 3, 16GB RAM, 512GB SSD"],
  ['p006', 'laptops', 'laptop', 'Apple', "MacBook Air M2 13", 17500000, 0, 0, 4.9, 0, "MacBook Air M2, 8GB, 256GB"],
  ['p007', 'laptops', 'laptop', 'ASUS', "TUF Gaming F15", 11900000, 20, 14875000, 4.6, 60, "ASUS TUF Gaming, RTX 3050, 144Hz ekran"],
  ['p008', 'laptops', 'laptop', 'HP', "HP Pavilion 14", 7400000, 8, 8043000, 4.2, 0, "HP Pavilion 14, Core i5, 16GB"],
  ['p009', 'audio', 'headphones', 'Sony', "WH-1000XM5", 4300000, 14, 5000000, 4.8, 25, "Sony shovqinni yo'qotuvchi quloqchin"],
  ['p010', 'audio', 'earbuds', 'Apple', "AirPods Pro 2", 2900000, 0, 0, 4.7, 0, "AirPods Pro 2, USB-C"],
  ['p011', 'audio', 'speaker', 'JBL', "JBL Charge 5", 1900000, 22, 2436000, 4.6, 0, "JBL Charge 5, suvga chidamli kolonka"],
  ['p012', 'audio', 'earbuds', 'Xiaomi', "Redmi Buds 5", 350000, 30, 500000, 4.1, 60, "Xiaomi Redmi Buds 5, ANC"],
  ['p013', 'home', 'vacuum', 'Dyson', "Dyson V12 Detect", 7200000, 0, 0, 4.9, 0, "Dyson V12 simsiz changyutgich"],
  ['p014', 'home', 'kettle', 'Xiaomi', "Smart Kettle Pro", 420000, 25, 560000, 4.3, 60, "Aqlli elektr choynak"],
  ['p015', 'home', 'airfryer', 'Philips', "Air Fryer XL", 1650000, 16, 1964000, 4.6, 3, "Philips Air Fryer, 6.2L"],
  ['p016', 'home', 'lamp', 'Yeelight', "LED Desk Lamp", 290000, 0, 0, 4.2, 120, "Stol uchun LED chiroq"],
  ['p017', 'fashion', 'sneakers', 'Nike', "Air Max 270", 1450000, 20, 1812000, 4.6, 0, "Nike Air Max 270 krossovka"],
  ['p018', 'fashion', 'sneakers', 'Adidas', "Ultraboost Light", 1850000, 0, 0, 4.7, 60, "Adidas Ultraboost Light"],
  ['p019', 'fashion', 'jacket', 'The North Face', "Thermoball Jacket", 2400000, 12, 2727000, 4.5, 0, "Yengil isituvchi kurtka"],
  ['p020', 'fashion', 'backpack', 'Samsonite', "Urban Backpack 25L", 780000, 15, 918000, 4.4, 0, "Shahar uchun ryukzak"],
  ['p021', 'sport', 'dumbbell', 'Domyos', "Gantel to'plami 20kg", 620000, 10, 689000, 4.3, 3, "Sozlanadigan gantel to'plami"],
  ['p022', 'sport', 'bike', 'Giant', "Talon 3 27.5", 8900000, 0, 0, 4.7, 0, "Tog' velosipedi"],
  ['p023', 'sport', 'mat', 'Decathlon', "Yoga gilami 8mm", 190000, 20, 238000, 4.2, 3, "Yoga va fitnes gilami"],
  ['p024', 'sport', 'watch', 'Garmin', "Forerunner 255", 4600000, 9, 5055000, 4.8, 0, "Yugurish uchun aqlli soat"],
];

const reviewsFor = (i: number) => 12 + ((i * 97) % 470);

export const products: Product[] = seed.map(([id, categoryId, type, brand, name, price, discountPercent, oldPrice, rating, stock, description], i) => ({
  id,
  name: { uz: name, ru: name, en: name },
  description: { uz: description, ru: description, en: description },
  type,
  categoryId,
  brand,
  price,
  hasDiscount: discountPercent > 0,
  discountPercent,
  oldPrice: oldPrice > 0 ? oldPrice : null,
  image: `/img/products/${id}.svg`,
  stock,
  rating,
  reviewsCount: reviewsFor(i),
  createdAt: new Date(Date.now() - i * 86_400_000 * 3).toISOString(),
}));
