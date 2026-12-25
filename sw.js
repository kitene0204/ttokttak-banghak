// 인터넷이 끊겨도 열리게 하고, 알림을 화면에 띄운다
const BOX = 'ttokttak-1';
const FILES = ['/', '/css/style.css', '/js/app.js', '/js/acts.js', '/js/alarm.js', '/js/config.js', '/js/dial.js', '/js/looks.js', '/js/plan.js', '/js/poster.js', '/js/sound.js', '/js/store.js', '/js/teacher.js', '/vendor/qrcode.js', '/favicon.svg', '/icon-192.png', '/manifest.webmanifest'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(BOX).then((c) => c.addAll(FILES))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== BOX && k !== 'ttokttak-font').map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) {
    // 새 것을 먼저, 안 되면 저장해 둔 것
    e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(BOX).then((c) => c.put(u.pathname, k))); } return r; }).catch(async () => (await caches.match(u.pathname)) || (e.request.mode === 'navigate' ? caches.match('/') : Response.error())));
  } else if (['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'].includes(u.hostname)) {
    e.respondWith(caches.open('ttokttak-font').then(async (c) => (await c.match(e.request)) || fetch(e.request).then((r) => { if (r.ok) e.waitUntil(c.put(e.request, r.clone())); return r; })));
  }
});
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch { /* 빈 알림 */ }
  e.waitUntil(self.registration.showNotification(d.title || '⏰ 계획한 시간이에요!', { body: d.body || '', icon: '/icon-192.png', badge: '/badge.png', tag: 'ttokttak', renotify: true, vibrate: [200, 100, 200], data: '/#today' }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((ws) => { const w = ws[0]; if (!w) return self.clients.openWindow('/#today'); w.postMessage('today'); return w.focus(); }));
});
