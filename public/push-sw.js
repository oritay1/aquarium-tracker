// Service worker for task notifications (Web Push via Firebase Cloud Messaging).
// Messages are data-only ({ title, body, url, tag, lang }) and sent by scripts/notify; this worker
// displays them itself, so it needs no Firebase SDK. Scope: the app base path (/aquarium-tracker/).

const BASE = new URL('./', self.location.href).href;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { data: { body: event.data ? event.data.text() : '' } };
  }
  const data = payload.data || payload.notification || {};
  const lang = data.lang === 'en' ? 'en' : 'he';
  event.waitUntil(
    self.registration.showNotification(data.title || 'Aquarium Tracker', {
      body: data.body || '',
      icon: `${BASE}icons/icon-192.png`,
      badge: `${BASE}icons/badge-96.png`,
      tag: data.tag || undefined,
      lang,
      dir: lang === 'he' ? 'rtl' : 'ltr',
      data: { url: data.url || BASE },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || BASE;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of windows) {
        if (client.url.startsWith(BASE) && 'focus' in client) {
          if ('navigate' in client) await client.navigate(target).catch(() => {});
          return client.focus();
        }
      }
      return self.clients.openWindow(target);
    })(),
  );
});
