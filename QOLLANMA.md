# SAVAT: TO‘LIQ QO‘LLANMA

Bu qo‘llanma dasturlashni bilmagan odam ham saytni boshqara olishi uchun yozilgan. Bo‘limlar tartib bilan: avval kompyuterda ishga tushirish, keyin ma’lumot joylash, keyin internetga chiqarish.

---

## 1. Tizim nimadan iborat (oddiy tilda)

| Qism | Nima qiladi | Qayerda |
|---|---|---|
| **Sayt** (frontend) | Mijoz ko‘radigan sahifalar: mahsulotlar, savatcha, buyurtma | `apps/web`, manzil `:3000` |
| **Backend** (API) | Barcha qoidalar: narx hisoblash, ombor, login, buyurtma | `apps/api`, manzil `:4000` |
| **Baza** (PostgreSQL) | Hamma ma’lumot saqlanadigan joy: mahsulot, mijoz, buyurtma | Docker ichida |
| **Admin panel** | Siz saytni boshqaradigan joy | `/admin` (saytning ichida) |

Siz ma’lumotni **faqat admin panel orqali** kiritasiz. Kodga yoki bazaga qo‘l tegizish shart emas.

---

## 2. Kompyuterda birinchi marta ishga tushirish

**Kerak bo‘ladigan dasturlar** (bir marta o‘rnatiladi):
1. **Node.js 22** (nodejs.org dan)
2. **Docker Desktop** (docker.com dan) bazani ishga tushirish uchun

**Qadamlar.** Loyiha papkasini oching, terminalda:

```bash
npm install            # kerakli kutubxonalarni yuklaydi (bir necha daqiqa)
npm run db:up          # bazani ishga tushiradi (Docker ochiq bo‘lishi kerak)
npm run db:setup       # jadvallarni yaratadi + test mahsulotlar + SIZNING ADMIN HISOBINGIZ
npm run dev            # sayt va backendni ishga tushiradi
```

Keyin brauzerda: **http://localhost:3000** (sayt) va **http://localhost:3000/admin** (admin panel).

> `npm run dev` ishlab turgan oynani yopmang: yopsangiz sayt o‘chadi. To‘xtatish: `Ctrl + C`.

### Kirish ma’lumotlaringiz

`apps/api/.env` faylida yozilgan (birinchi `npm run db:setup` shu ma’lumotlar bilan admin yaratadi):

- Telefon: **+998 94 105 63 40** (login sahifasida `+998` dan keyin `94 105 63 40` yoziladi)
- Parol: `.env` ichidagi `ADMIN_PASSWORD`
- Email: `.env` ichida saqlanadi, lekin **kirish telefon raqam bilan** bo‘ladi (email orqali kirish va xat yuborish hali yo‘q, 11-bo‘limga qarang)

**Muhim xavfsizlik qoidalari:**
1. `apps/api/.env` faylini **hech qachon** GitHub'ga yoki boshqaga yubormang. U `.gitignore` da, lekin zip qilib jo‘natsangiz ichida ketadi.
2. Parolni bir marta kirgach **o‘zgartiring**: saytda `/account/settings` → "Parolni o‘zgartirish". Shundan keyin `.env` dagi `ADMIN_PASSWORD` qatorini o‘chirib tashlang (u faqat birinchi yaratish uchun kerak).
3. Parol `Ism_Tug‘ilganYil` ko‘rinishida bo‘lsa, taxmin qilish oson. Haqiqiy saytga chiqarishdan oldin uzun, tasodifiy parol qo‘ying.

---

## 3. Admin panelda ma’lumot joylash (asosiy ish)

Ketma-ketlik muhim: **avval kategoriya, keyin mahsulot.**

### 3.1. Kategoriya yaratish
`/admin/categories` → **Kategoriya qo‘shish**
- **Nomi**: 3 tilda (o‘zbekcha, ruscha, inglizcha). Sayt til almashganda mos nom chiqadi.
- **Emoji belgi**: masalan 📱. Bosh sahifadagi kartada ko‘rinadi.
- **Ota kategoriya**: bo‘sh qoldirsangiz, asosiy kategoriya. Tanlasangiz, ichki kategoriya bo‘ladi (masalan, Telefonlar ichida Planshetlar). Ichki kategoriyadagi mahsulotlar ota kategoriyada ham ko‘rinadi.

### 3.2. Mahsulot qo‘shish
`/admin/products` → **Mahsulot qo‘shish**. Maydonlar:

| Maydon | Izoh |
|---|---|
| **Nomi, Tavsif** (3 tilda) | Mijoz tanlagan tilda ko‘rinadi. Uchala tilni to‘ldirish shart |
| **Brend** | Masalan: Samsung. Filtrlarda ko‘rinadi, bir xil yozing (Samsung / samsung emas) |
| **Mahsulot turi** | Masalan: smartphone. Qidiruvda ishlaydi |
| **Kategoriya** | Yuqorida yaratganingizdan tanlanadi |
| **Oddiy narx** | Chegirmasiz narx, so‘mda. Masalan 2000000 |
| **Chegirma (%)** | 0 = chegirma yo‘q. 25 yozsangiz, mijoz 1 500 000 to‘laydi va eski narx (2 000 000) chizilib ko‘rinadi. Chegirmali narxni **o‘zingiz hisoblamaysiz**, sistema hisoblaydi (formada ko‘rinib turadi) |
| **Omborda (dona)** | Soni. Buyurtma kelganda avtomatik kamayadi, bekor qilinsa qaytadi. 0 bo‘lsa "Mavjud emas" |
| **Rasm** | "Rasm yuklash" tugmasi. PNG, JPG yoki WebP, 2 MB gacha. Kvadrat rasm yaxshi chiqadi |
| **Faol** | O‘chirsangiz mahsulot do‘kondan yashiriladi (arxiv) |

### 3.3. Mahsulotni o‘zgartirish, arxivlash, o‘chirish
- **Qalamcha**: tahrirlash. **Arxiv belgisi**: do‘kondan vaqtincha yashirish (qaytarish mumkin). **Chelak**: butunlay o‘chirish.
- Birorta buyurtmada bo‘lgan mahsulotni o‘chirib **bo‘lmaydi** (eski buyurtmalar tarixi buzilmasligi uchun). Uni arxivlang.

### 3.4. Test (demo) mahsulotlarni olib tashlash
Kompyuterdagi ishlab chiqish bazasida `npm run db:setup` 24 ta test mahsulot yuklaydi (emoji rasmli). Ularni `/admin/products` dan arxivlang yoki o‘chiring. **Internetdagi haqiqiy saytda bu test mahsulotlar yo‘q**: u bo‘sh baza bilan boshlanadi (8-bo‘lim).

### 3.5. Ko‘p mahsulotni bir martada kiritish (CSV import)
Yuzlab mahsulotni bittadan kiritish shart emas.
1. `/admin/products` → **CSV import**.
2. **Namuna faylni yuklab oling** va Excel'da oching. Har bir mahsulot bitta qator.
3. `categoryId` ustuniga kategoriyaning o‘zbekcha nomini yozing (kategoriya avval yaratilgan bo‘lishi kerak).
4. `image` ustuniga `https://...` rasm havolasi yozing yoki bo‘sh qoldiring (vaqtincha rasm qo‘yiladi, keyin har bir mahsulotga o‘zingiz yuklaysiz).
5. Faylni **CSV (UTF-8)** qilib saqlang → **Tekshirish**. Xato bo‘lsa, qaysi qatorda va nima xato ekani ko‘rsatiladi. Hammasi to‘g‘ri bo‘lsa → **Yuklash**.

Bir martada 500 tagacha mahsulot. Hammasi yoki hech biri yoziladi: bitta qatorda xato bo‘lsa, hech narsa yuklanmaydi (yarim-yorti ma’lumot qolmaydi).

---

## 4. Buyurtmalar bilan ishlash

`/admin/orders` (menyuda "Buyurtmalar"). Mijoz buyurtma bersa, ro‘yxatning tepasida **"Qabul qilindi"** holatida paydo bo‘ladi (sahifa 30 soniyada o‘zi yangilanadi).

**Holatlar ketma-ketligi** (faqat shu tartibda, sakrab bo‘lmaydi):

`Qabul qilindi → Tasdiqlandi → Tayyorlanmoqda → Kuryerga topshirildi → Yo‘lda → Yetkazib berildi`

Buyurtmani oching → o‘ng tomondagi tugma navbatdagi qadamni bajaradi. Mijoz o‘z kabinetida va "Buyurtmani kuzatish" sahifasida shu holatni ko‘radi.

- **Bekor qilish**: yetkazilmagan istalgan buyurtmani bekor qilish mumkin. Mahsulotlar **omborga qaytadi**.
- Mijoz telefon raqami havola bo‘lib turadi: bosganda telefondan qo‘ng‘iroq qilinadi.
- To‘lov hozircha faqat **naqd** (yetkazilganda). Click/Payme/Uzum 11-bo‘limda.

### Kuponlar (promokodlar)
`/admin/coupons` → **Kupon qo‘shish**: kod (masalan, YOZ2026), turi (foiz yoki qat‘iy summa), minimal buyurtma summasi, necha marta ishlatilishi, amal qilish muddati. Mijoz checkout'da kodni yozadi (katta-kichik harfi farq qilmaydi), chegirmani sistema o‘zi hisoblaydi. Bir martalik kodni ikki kishi bir vaqtda ishlata olmaydi. Ishlatilgan kuponni o‘chirib bo‘lmaydi, uni **"O‘chirib qo‘yish"** (faolsizlantirish) bilan to‘xtatasiz.

### Sharhlar
Sharhni **faqat mahsulotni olgan** (buyurtmasi "Yetkazib berildi" bo‘lgan) mijoz qoldira oladi, shuning uchun soxta sharh yo‘q. Mahsulot reytingi sharhlardan avtomatik hisoblanadi. Nomaqbul sharhni `/admin/reviews` da **yashiring** (saytda va reytingda ko‘rinmaydi, keyin qaytarish mumkin) yoki o‘chiring. Mijozning ismi saytda qisqartirilib ko‘rinadi (masalan, "Ali V.").

### Yetkazish narxlari
`/admin/delivery`: har bir viloyat uchun narx va muddatni o‘zgartirasiz, tuman qo‘shasiz yoki olib tashlaysiz, bepul yetkazish chegarasini (hozir 1 000 000) va ekspress narxi necha baravar ekanini belgilaysiz. O‘zgarish **faqat yangi buyurtmalarga** ta‘sir qiladi: eski buyurtmalarda narx buyurtma vaqtidagicha qoladi. (Ommaviy saytda o‘zgarish ~30 soniyada ko‘rinadi.)

---

## 5. Xodimlar va rollar

Boshqa odamga admin panelga kirish berish:
1. U odam saytda oddiy mijoz sifatida **ro‘yxatdan o‘tadi** (`/register`).
2. Siz `/admin/staff` → **Xodim qo‘shish** → uning telefon raqami + rol.

| Rol | Nima qila oladi |
|---|---|
| **Super Admin** | Hammasi, xodimlar va audit jurnali ham |
| **Admin** | Xodimlardan tashqari hammasi (kuponlar, sharhlar, yetkazish narxlari ham) |
| **Menejer** | Statistika, buyurtmalar (holat o‘zgartirish), mijozlar, mahsulotlarni ko‘rish, kuponlar, sharhlar |
| **Mahsulot menejeri** | Faqat mahsulot va kategoriyalar |
| **Buyurtma menejeri** | Statistika, buyurtmalar, mijozlar |
| **Yordam operatori** | Buyurtma va mijozlarni faqat ko‘rish, sharhlarni moderatsiya qilish |
| **Kuryer** | Buyurtmalarni ko‘rish, faqat "Yo‘lda" va "Yetkazildi" belgilash |

Xodimni lavozimdan olish: rolni "Xodimlikdan olib tashlash" ga o‘zgartiring (kirish **darhol** yopiladi). O‘zingizning rolingizni o‘zgartira olmaysiz va oxirgi Super Adminni olib tashlab bo‘lmaydi.

**Audit jurnali** (`/admin/audit`): kim, qachon, nimani o‘zgartirgani yozilib boradi (mahsulot, narx, buyurtma holati, rol). Biror narsa "o‘zi o‘zgarib qolsa", shu yerdan topasiz.

---

## 6. Boshqaruv paneli (statistika)

`/admin` da: umumiy daromad (bekor qilinganlarsiz), buyurtmalar soni, kutilayotgan va yo‘ldagilar, mijozlar, zaxirasi kam mahsulotlar (5 va undan kam), kunlik savdo grafigi, eng ko‘p sotilgan 5 mahsulot, hududlar bo‘yicha buyurtmalar, holatlar diagrammasi.

---

## 7. Sozlamalar: qayerdan nima o‘zgartiriladi

Bular kod fayllari. O‘zgartirgach saytni qayta ishga tushiring (`npm run dev` o‘zi yangilaydi).

| Nimani | Qaysi fayl |
|---|---|
| Brend nomi, telefon, email (footer) | `apps/web/src/config/site.ts` |
| Logo | `apps/web/public/img/logo.png` va `logo-mark.png` |
| Matnlar va tarjimalar (UZ/RU/EN) | `apps/web/src/i18n/uz.ts`, `ru.ts`, `en.ts` |
| Ranglar | `apps/web/src/app/globals.css` (yuqoridagi `--primary`, `--accent`) |
| Yetkazish narxi, muddati, tumanlar, bepul yetkazish chegarasi | **Admin panel → Yetkazish** (kod kerak emas) |
| So‘rov limitlari (rate limit) | `apps/api/src/app.module.ts` va controllerlardagi `@Throttle` |

---

## 8. Internetga chiqarish: serverga joylash

Hamma narsani bitta skript qiladi (`deploy.sh`). Sizdan faqat server olish, (ixtiyoriy) domen va bir necha buyruq kerak.

### 8.1. Nima kerak
1. **Server (VPS)**: Ubuntu 22.04 yoki 24.04, **kamida 2 GB RAM** (1 GB bo‘lsa ham ishlaydi, skript o‘zi swap qo‘shadi, lekin sekinroq quriladi), 20 GB disk. Oyiga taxminan 5–10 $ (Hetzner, DigitalOcean, Contabo, Vultr va h.k.). O‘zbekistondagi mijozlar uchun Yevropadagi server ham yetarli tez.
2. **Domen** (masalan, `savat.uz`): ixtiyoriy. Domen bo‘lmasa, saytni IP manzil orqali **HTTP-test rejimida** sinab ko‘rasiz (haqiqiy mijozlar uchun domen va HTTPS shart).

### 8.2. Server olish
Provayder saytida "Create server" → **Ubuntu 24.04** → 2 GB RAM → parol yoki SSH kalit → yaratilgach sizga **IP manzil** beriladi (masalan, `203.0.113.10`).
Kompyuteringizdan ulaning (Windows'da PowerShell, Mac/Linux'da Terminal):
```bash
ssh root@203.0.113.10
```

### 8.3. Domen (agar bor bo‘lsa)
Domen sotuvchisi paneliga kiring → DNS → **A yozuvi** qo‘shing: nomi `@` (va ixtiyoriy `www`), qiymati server IP si. Yangilanishi 5–30 daqiqa oladi. (Cloudflare ishlatsangiz, birinchi marta "Proxy"ni o‘chirib, **DNS only** qiling.)

### 8.4. Loyihani serverga yuklash
Avval **o‘z kompyuteringizda** (zip turgan papkada):
```bash
scp savat.zip root@203.0.113.10:/root/
```
Keyin **serverda** (`ssh` oynasida):
```bash
apt-get update && apt-get install -y unzip
cd /root && unzip savat.zip && cd savat
rm -f apps/api/.env          # kompyuteringizdagi shaxsiy fayl serverda kerak emas
chmod +x deploy.sh
```

### 8.5. Ishga tushirish: bitta buyruq
```bash
sudo ./deploy.sh
```
Skript sizdan so‘raydi: domen (yo‘q bo‘lsa Enter), admin ismi, telefoni, emaili va paroli. Keyin o‘zi:
- Docker'ni o‘rnatadi (agar yo‘q bo‘lsa), xotira kam bo‘lsa swap qo‘shadi;
- baza paroli va xavfsizlik kalitini **tasodifiy** yaratadi va `.env.production` ga yozadi (faqat root o‘qiy oladi);
- saytni quradi va ishga tushiradi (birinchi marta 5–10 daqiqa);
- bazani yaratadi (migratsiya), admin hisobingizni ochadi, so‘ng admin parolini fayldan o‘chiradi;
- har kuni tunda avtomatik zaxira olishni yoqadi (tasdiqlasangiz) va brandmauerni sozlaydi (tasdiqlasangiz).

Oxirida sayt va admin panel manzillarini ko‘rsatadi.

### 8.6. Tekshirish
- Brauzerda sayt manzili ochiladi (domen bo‘lsa qulf belgisi bilan).
- `/api/health` → `{"status":"ok"}`.
- `/admin` ga kiring → kategoriyalar va mahsulotlar qo‘shing (**yangi sayt bo‘sh boshlanadi**, test mahsulotlar yo‘q).
- Test buyurtma bering va admin panelda holatini o‘zgartirib ko‘ring.

### 8.7. Domensiz testdan haqiqiy domenga o‘tish
Domenni olib, DNS ni sozlagach, serverda `nano .env.production` va uchta qatorni o‘zgartiring:
```
DOMAIN=savat.uz
PUBLIC_URL=https://savat.uz
COOKIE_SECURE=true
```
Keyin `sudo ./deploy.sh update`. HTTPS sertifikatni Caddy o‘zi oladi.

### 8.8. Kundalik ish
```bash
sudo ./deploy.sh status      # nima ishlayapti
sudo ./deploy.sh logs        # backend loglari (xato qidirish uchun)
sudo ./deploy.sh update      # yangi kod kelgach qayta quradi (baza va rasmlar saqlanadi)
```
**Yangi versiya zipini o‘rnatish:** yangi `savat.zip` ni serverga `scp` qiling, keyin `cd /root && unzip -o savat.zip && cd savat && rm -f apps/api/.env && sudo ./deploy.sh update`. Sozlamalaringiz (`.env.production`), baza va rasmlar o‘chmaydi.

### 8.9. ZAXIRA (backup): eng muhim narsa
Baza va yuklangan rasmlar yo‘qolsa, hamma narsa yo‘qoladi.
- **Avtomatik:** `deploy.sh` yoqib bergan bo‘lsa, har kuni 03:15 da `/var/backups/savat` ga baza va rasmlar nusxasi olinadi (14 kun saqlanadi).
- **Qo‘lda:** `./deploy/backup.sh`
- **MUHIM:** bu nusxalar **shu serverning o‘zida** turadi. Server butunlay yo‘qolsa, ular ham yo‘qoladi. Haftasiga bir marta o‘z kompyuteringizga ko‘chiring: `scp -r root@203.0.113.10:/var/backups/savat ./zaxira`. Provayderning "snapshot/backup" xizmati ham foydali.
- **Tiklash:** `./deploy/restore.sh /var/backups/savat/db-2026-12-20_0315.sql.gz` (HA deb tasdiqlaysiz; hozirgi baza o‘rniga fayldagi holat tiklanadi).
- Zaxira ishlashini **kamida bir marta sinab ko‘ring** (boshqa serverga tiklab). Tiklab ko‘rilmagan zaxira ishonchsiz.

### 8.10. Joylashda uchraydigan muammolar

| Belgi | Sabab va yechim |
|---|---|
| Domen ochilmayapti / "sertifikat xatosi" | DNS A yozuvi server IP siga qaramayapti yoki hali yangilanmagan; 80 va 443 portlar yopiq (provayderning brandmauerida ham ochiq bo‘lsin). Tekshirish: `sudo ./deploy.sh logs` va `docker compose -f docker-compose.prod.yml logs caddy` |
| `port 80 already in use` | Serverda boshqa veb-server (nginx/apache) ishlayapti: `systemctl disable --now nginx apache2`, keyin `sudo ./deploy.sh update` |
| Qurish "Killed" yoki xotira xatosi bilan to‘xtadi | RAM yetmadi. Skript swap taklif qiladi: "ha" deng. Yoki 2 GB li serverga o‘ting |
| HTTP-test rejimida login ishlamayapti | `.env.production` da `COOKIE_SECURE=false` bo‘lishi kerak (skript domensiz rejimda o‘zi qo‘yadi) |
| Domen olgach login ishlamayapti | `COOKIE_SECURE=true` va `PUBLIC_URL=https://...` ekanini tekshiring, so‘ng `./deploy.sh update` |
| Rasmlar ko‘rinmayapti | `PUBLIC_URL` noto‘g‘ri (u qurish paytida saytga joylanadi): to‘g‘rilab `./deploy.sh update` |
| "Juda ko‘p so‘rov" hamma uchun | Odatda `TRUST_PROXY` ishlamayapti; `docker-compose.prod.yml` da `TRUST_PROXY: 1` borligini tekshiring |
| Admin parolini unutdim | Serverda: `ADMIN_PASSWORD='YangiKuchliParol1' ADMIN_PHONE=998901234567 docker compose -f docker-compose.prod.yml --env-file .env.production run --rm -e ADMIN_PASSWORD -e ADMIN_PHONE api node dist/db/create-admin.js --reset-password`. Parol yangilanadi va eski sessiyalar yopiladi. (Kompyuterda: `ADMIN_PHONE=... ADMIN_PASSWORD=... npm run admin:create -w apps/api -- --reset-password`) |

## 9. Testlar

```bash
npm run test:e2e -w apps/api      # backend: 40 ta test (alohida test bazasida, ishlab turgan bazaga tegmaydi)
```
Brauzer testlari (sayt ishlab turganda): `npx playwright install chromium` (bir marta), keyin `npm run test:e2e -w apps/web`. Admin testlari uchun `E2E_ADMIN_PHONE` va `E2E_ADMIN_PASSWORD` muhit o‘zgaruvchilarini bering. Kodni o‘zgartirgach shu testlarni ishga tushirish: biror narsa buzilsa darhol bilasiz.

---

## 10. Tez-tez uchraydigan muammolar

| Belgi | Sabab va yechim |
|---|---|
| Saytda "Mahsulotlarni yuklab bo‘lmadi" | Backend ishlamayapti yoki baza o‘chiq. `npm run db:up` va `npm run dev` ni tekshiring |
| `DATABASE_URL topilmadi` | `apps/api/.env` fayli yo‘q. `.env.example` dan nusxa oling |
| `connection refused ...5432` | Baza ishga tushmagan: Docker Desktop ochiqmi? `npm run db:up` |
| Port band (`EADDRINUSE`) | 3000 yoki 4000 portni boshqa dastur ishlatyapti. Eski `npm run dev` ni yoping |
| "Juda ko‘p so‘rov" (429) | Rate limit ishladi: bir daqiqa kuting. Ishlab chiqishda tez-tez sinasangiz shunday bo‘ladi |
| Admin panelga kirganda "Ruxsat yo‘q" | Bu hisob xodim emas. `npm run db:setup` yoki 8.6 dagi admin yaratish buyrug‘ini ishlating |
| Yuklangan rasm ko‘rinmayapti (haqiqiy sayt) | `NEXT_PUBLIC_API_URL` to‘g‘ri domenga qaragan bo‘lishi kerak; `.env.production` da `DOMAIN` ni tekshirib, qayta `up -d --build` |
| Haqiqiy saytda login ishlamayapti | Brauzer cookie'ni faqat HTTPS da beradi: sayt `https://` bilan ochilganini tekshiring |

---

## 11. Hali yo‘q narsalar (halol ro‘yxat)

| Narsa | Nima kerak |
|---|---|
| **Click / Payme / Uzum to‘lovi** | Ular bilan **shartnoma** tuzib, merchant kalitlari olish kerak. Kalitlar bo‘lgach, backendda rasmiy hujjat bo‘yicha qo‘shiladi. Hozir faqat naqd |
| **SMS tasdiqlash** (ro‘yxatdan o‘tishda) | SMS provayder (masalan, Eskiz) bilan shartnoma |
| **Email xatlar, parolni tiklash** | SMTP xizmati (Gmail "App password" yoki Resend/Mailgun). Email maydoni bazada saqlanadi, lekin xat yuborilmaydi |
| **Xaritadan manzil tanlash** | Google Maps kaliti yoki OpenStreetMap integratsiyasi (hozir manzil matn bilan yoziladi) |
| **Bosh sahifa bannerlari** | Dasturlash kerak (hozir bosh sahifa tuzilmasi koddan) |
| **Admin panel RU/EN tillari** | Hozir faqat o‘zbekcha (sayt 3 tilda) |
| **Rasmlarni bulutga (S3) saqlash** | Hozir serverning o‘zida; zaxirasini olib turing |
| **Redis kesh, navbatlar** | Hozirgi yuk uchun shart emas; sayt ko‘payganda qo‘shiladi |
| **Real vaqt kuryer kuzatuvi, mobil ilova** | Alohida loyiha. Sayt hozir telefonga ilova kabi o‘rnatiladi (PWA) |

---|---|
| **Click / Payme / Uzum to‘lovi** | Ular bilan **shartnoma** tuzib, merchant kalitlari olish kerak. Kalitlar bo‘lgach, backendda rasmiy hujjat bo‘yicha qo‘shiladi. Hozir faqat naqd |
| **SMS tasdiqlash** (ro‘yxatdan o‘tishda) | SMS provayder (masalan, Eskiz) bilan shartnoma |
| **Email xatlar, parolni tiklash** | SMTP xizmati (Gmail "App password" yoki Resend/Mailgun). Email maydoni bazada saqlanadi, lekin xat yuborilmaydi |
| **Xaritadan manzil tanlash** | Google Maps kaliti yoki OpenStreetMap integratsiyasi |
| **Sharhlar, kuponlar, bannerlar** | Dasturlash kerak (keyingi bosqich) |
| **Ommaviy mahsulot yuklash (CSV)** | Dasturlash kerak |
| **Yetkazish narxlarini admin paneldan o‘zgartirish** | Hozir kod faylida (7-bo‘lim) |
| **Admin panel RU/EN tillari** | Hozir faqat o‘zbekcha |
| **Rasmlarni bulutga (S3) saqlash** | Hozir serverning o‘zida; zaxirasini olib turing |
| **Redis kesh, navbatlar** | Hozirgi yuk uchun shart emas; sayt ko‘payganda qo‘shiladi |
| **Real vaqt kuryer kuzatuvi, mobil ilova** | Alohida loyiha. Sayt hozir telefonga ilova kabi o‘rnatiladi (PWA) |

---

## 12. Loyiha tuzilmasi

```
savat/
├─ apps/
│  ├─ web/                     # SAYT (Next.js)
│  │  ├─ src/app/              # sahifalar (bosh, products, checkout, account, admin ...)
│  │  ├─ src/components/       # bo‘laklar (header, mahsulot kartasi, admin jadvallari ...)
│  │  ├─ src/i18n/             # tarjimalar
│  │  ├─ public/               # logo, ikonkalar, sw.js (oflayn rejim)
│  │  └─ e2e/                  # brauzer testlari
│  └─ api/                     # BACKEND (NestJS)
│     ├─ src/auth, account, orders, products, delivery, admin  # modullar
│     ├─ src/db/schema.ts      # baza jadvallari
│     ├─ drizzle/              # baza migratsiyalari
│     └─ test/                 # backend testlari
├─ docker-compose.yml          # kompyuterda baza uchun
├─ docker-compose.prod.yml     # haqiqiy server uchun
├─ deploy/Caddyfile            # HTTPS sozlamasi
└─ .env.production.example     # server sozlamalari namunasi
```
