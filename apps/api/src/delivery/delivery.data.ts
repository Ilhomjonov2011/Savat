import { Localized } from '../products/product.entity';

export interface District { id: string; name: string }
export interface Region {
  id: string;
  name: Localized;
  fee: number; // standart yetkazib berish narxi (so'm)
  days: [number, number]; // taxminiy muddat (kun)
  districts: District[];
}

const slug = (s: string) => s.toLowerCase().replace(/[‘’ʻ'`]/g, '').replace(/\s+/g, '-');

type Row = [string, string, string, string, number, number, number, string[]];

// DIQQAT: tumanlar ro'yxati asosiy hududlarni qamrab oladi, to'liq rasmiy ro'yxat emas. Admin panelda to'ldiriladi (7-bosqich).
const rows: Row[] = [
  ['toshkent-shahri', 'Toshkent shahri', 'город Ташкент', 'Tashkent city', 20000, 1, 1, ['Bektemir', 'Chilonzor', 'Yashnobod', 'Yakkasaroy', 'Mirobod', 'Mirzo Ulug‘bek', 'Olmazor', 'Sergeli', 'Shayxontohur', 'Uchtepa', 'Yunusobod', 'Yangihayot']],
  ['toshkent-viloyati', 'Toshkent viloyati', 'Ташкентская область', 'Tashkent region', 30000, 1, 2, ['Nurafshon', 'Angren', 'Chirchiq', 'Olmaliq', 'Bekobod', 'Bo‘ka', 'Bo‘stonliq', 'Chinoz', 'Qibray', 'Ohangaron', 'Oqqo‘rg‘on', 'Parkent', 'Piskent', 'Quyi Chirchiq', 'O‘rta Chirchiq', 'Yangiyo‘l', 'Yuqori Chirchiq', 'Zangiota']],
  ['andijon', 'Andijon viloyati', 'Андижанская область', 'Andijan region', 40000, 2, 3, ['Andijon shahri', 'Asaka', 'Baliqchi', 'Bo‘z', 'Buloqboshi', 'Izboskan', 'Jalaquduq', 'Xo‘jaobod', 'Qo‘rg‘ontepa', 'Marhamat', 'Oltinko‘l', 'Paxtaobod', 'Shahrixon', 'Ulug‘nor', 'Xonobod shahri']],
  ['fargona', 'Farg‘ona viloyati', 'Ферганская область', 'Fergana region', 40000, 2, 3, ['Farg‘ona shahri', 'Marg‘ilon', 'Qo‘qon', 'Quvasoy', 'Beshariq', 'Bag‘dod', 'Buvayda', 'Dang‘ara', 'Furqat', 'Oltiariq', 'O‘zbekiston tumani', 'Qo‘shtepa', 'Rishton', 'So‘x', 'Toshloq', 'Uchko‘prik', 'Yozyovon']],
  ['namangan', 'Namangan viloyati', 'Наманганская область', 'Namangan region', 40000, 2, 3, ['Namangan shahri', 'Chortoq', 'Chust', 'Kosonsoy', 'Mingbuloq', 'Namangan tumani', 'Norin', 'Pop', 'To‘raqo‘rg‘on', 'Uchqo‘rg‘on', 'Uychi', 'Yangiqo‘rg‘on']],
  ['samarqand', 'Samarqand viloyati', 'Самаркандская область', 'Samarkand region', 40000, 2, 3, ['Samarqand shahri', 'Kattaqo‘rg‘on', 'Bulung‘ur', 'Ishtixon', 'Jomboy', 'Narpay', 'Nurobod', 'Oqdaryo', 'Pastdarg‘om', 'Paxtachi', 'Payariq', 'Qo‘shrabot', 'Samarqand tumani', 'Toyloq', 'Urgut']],
  ['buxoro', 'Buxoro viloyati', 'Бухарская область', 'Bukhara region', 50000, 3, 4, ['Buxoro shahri', 'Kogon', 'Olot', 'G‘ijduvon', 'Jondor', 'Peshku', 'Qorako‘l', 'Qorovulbozor', 'Romitan', 'Shofirkon', 'Vobkent', 'Buxoro tumani']],
  ['navoiy', 'Navoiy viloyati', 'Навоийская область', 'Navoi region', 50000, 3, 4, ['Navoiy shahri', 'Zarafshon', 'Karmana', 'Konimex', 'Navbahor', 'Nurota', 'Qiziltepa', 'Tomdi', 'Uchquduq', 'Xatirchi']],
  ['qashqadaryo', 'Qashqadaryo viloyati', 'Кашкадарьинская область', 'Kashkadarya region', 50000, 3, 4, ['Qarshi shahri', 'Shahrisabz', 'Dehqonobod', 'G‘uzor', 'Kasbi', 'Kitob', 'Koson', 'Mirishkor', 'Muborak', 'Nishon', 'Qamashi', 'Yakkabog‘', 'Chiroqchi']],
  ['surxondaryo', 'Surxondaryo viloyati', 'Сурхандарьинская область', 'Surkhandarya region', 60000, 4, 5, ['Termiz shahri', 'Angor', 'Boysun', 'Denov', 'Jarqo‘rg‘on', 'Muzrabot', 'Oltinsoy', 'Qiziriq', 'Qumqo‘rg‘on', 'Sariosiyo', 'Sherobod', 'Sho‘rchi', 'Uzun']],
  ['jizzax', 'Jizzax viloyati', 'Джизакская область', 'Jizzakh region', 35000, 2, 3, ['Jizzax shahri', 'Arnasoy', 'Baxmal', 'Do‘stlik', 'Forish', 'G‘allaorol', 'Zomin', 'Mirzacho‘l', 'Paxtakor', 'Yangiobod', 'Zafarobod', 'Zarbdor']],
  ['sirdaryo', 'Sirdaryo viloyati', 'Сырдарьинская область', 'Syrdarya region', 30000, 1, 2, ['Guliston shahri', 'Yangiyer', 'Shirin', 'Boyovut', 'Guliston tumani', 'Mirzaobod', 'Oqoltin', 'Sardoba', 'Sayxunobod', 'Sirdaryo tumani', 'Xovos']],
  ['xorazm', 'Xorazm viloyati', 'Хорезмская область', 'Khorezm region', 60000, 4, 5, ['Urganch shahri', 'Xiva', 'Bog‘ot', 'Gurlan', 'Qo‘shko‘pir', 'Shovot', 'Urganch tumani', 'Xonqa', 'Yangiariq', 'Yangibozor', 'Hazorasp']],
  ['qoraqalpogiston', 'Qoraqalpog‘iston Respublikasi', 'Республика Каракалпакстан', 'Republic of Karakalpakstan', 70000, 4, 6, ['Nukus shahri', 'Amudaryo', 'Beruniy', 'Qanliko‘l', 'Qo‘ng‘irot', 'Qorao‘zak', 'Xo‘jayli', 'Mo‘ynoq', 'Nukus tumani', 'Taxiatosh', 'Taxtako‘pir', 'To‘rtko‘l', 'Chimboy', 'Ellikqal‘a', 'Shumanay', 'Kegeyli', 'Bo‘zatov']],
];

export const regions: Region[] = rows.map(([id, uz, ru, en, fee, d1, d2, ds]) => ({
  id,
  name: { uz, ru, en },
  fee,
  days: [d1, d2],
  districts: ds.map((name) => ({ id: slug(name), name })),
}));
