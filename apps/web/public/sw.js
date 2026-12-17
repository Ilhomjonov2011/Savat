/* Savat service worker.
 * Maqsad: sayt tez ochilsin va internet uzilganda "oflayn" sahifa ko'rsatilsin.
 * MUHIM: shaxsiy sahifalar (kabinet, admin, checkout, buyurtma) va API javoblari HECH QACHON keshlanmaydi. */
const VERSION = 'v2';
const STATIC = `savat-static-${VERSION}`;
const PAGES = `savat-pages-${VERSION}`;
const PRIVATE = ['/admin', '/account', '/checkout', '/orders', '/login', '/register', '/api'];

// Oflayn sahifa o'zi ishlashi uchun uning skript va uslub fayllari ham oldindan saqlanadi
async function precacheOffline() {
  const cache = await caches.open(STATIC);
  await cache.addAll(['/offline', '/icons/icon-192.png']);
  const html = await (await cache.match('/offline')).text();
  const assets = [...new Set(html.match(/\/_next\/static\/[^"'\\\s]+\.(?:js|css)/g) || [])];
  await Promise.all(assets.map((a) => cache.add(a).catch(() => {})));
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheOffline().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => ![STATIC, PAGES].includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

const isPrivate = (url) => PRIVATE.some((p) => url.pathname === p || url.pathname.startsWith(p + '/'));

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || isPrivate(url)) return; // brauzer o'zi hal qiladi

  // Statik fayllar (o'zgarmas nomli): avval keshdan
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => { const copy = res.clone(); caches.open(STATIC).then((c) => c.put(req, copy)); return res; })),
    );
    return;
  }

  // Rasmlar: keshdan ko'rsatib, orqada yangilaydi
  if (url.pathname.startsWith('/img/')) {
    event.respondWith(
      caches.open(STATIC).then((cache) => cache.match(req).then((hit) => {
        const net = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => hit);
        return hit || net;
      })),
    );
    return;
  }

  // Oflayn sahifaning o'zi: doim keshdan (?from= parametri e'tiborga olinmaydi)
  if (req.mode === 'navigate' && url.pathname === '/offline') {
    event.respondWith(caches.match('/offline', { ignoreSearch: true }).then((hit) => hit || fetch(req)));
    return;
  }

  // Ommaviy sahifalar: avval internet, uzilsa keshdan, u ham yo'q bo'lsa /offline sahifasiga yo'naltiramiz
  // (boshqa manzilda ko'rsatilsa, Next.js sahifani noto'g'ri deb xato beradi, shuning uchun yo'naltirish kerak)
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(PAGES).then((c) => c.put(req, copy)); } return res; })
        .catch(() => caches.match(req).then((hit) => hit || Response.redirect(new URL('/offline?from=' + encodeURIComponent(url.pathname + url.search), self.location.origin).href, 302))),
    );
  }
});
