/* Lets the app open offline. Always checks with the server first (skipping the browser's own saved copy), so updates show up right away. */
/* The coach page is never stored for offline use. */
const C = 'beat-school-8';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin || /\/coach\.html/.test(e.request.url)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : null) || Response.error())));
});
/* Streak reminders */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.title || 'Time for a beat?', { body: d.body || 'One short lesson keeps your streak going.', icon: 'icon-192.png', tag: 'streak' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(w => { const c = w.find(x => !/coach\.html/.test(x.url)); return c ? c.focus() : self.clients.openWindow('./'); }));
});
