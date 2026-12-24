const CACHE_NAME = 'signal-desk-shell-v1';
const BASE_URL = new URL('./', self.location.href).href;
const SHELL_ASSETS = [
  new URL('./', BASE_URL).href,
  new URL('./manifest.json', BASE_URL).href,
  new URL('./icons/icon-192.svg', BASE_URL).href,
  new URL('./icons/icon-512.svg', BASE_URL).href,
];
const ICON_URL = new URL('./icons/icon-192.svg', BASE_URL).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/api/')) return;

  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const copy = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return networkResponse;
      })
      .catch(() =>
        caches
          .match(request)
          .then((cached) => cached || caches.match(new URL('./', BASE_URL).href)),
      ),
  );
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'Signal Desk Alert',
    body: 'A new market signal was dispatched.',
    side: 'BUY',
    tag: 'signal-desk-push',
    url: new URL('./?tab=feed', BASE_URL).href,
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: ICON_URL,
      badge: ICON_URL,
      tag: payload.tag || `signal-${Date.now()}`,
      renotify: true,
      vibrate: payload.side === 'SELL' ? [180, 80, 180] : [120, 60, 120],
      data: {
        url: payload.url || new URL('./?tab=feed', BASE_URL).href,
        side: payload.side,
        symbol: payload.symbol,
      },
      actions: [
        { action: 'open', title: 'Open Feed' },
        { action: 'dismiss', title: 'Dismiss' },
      ],
    }),
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || data.type !== 'SIGNAL_DESK_LOCAL_NOTIFY') return;

  const payload = data.payload || {};
  event.waitUntil(
    self.registration.showNotification(payload.title || 'Signal Desk Test Alert', {
      body: payload.body || 'Push pipeline verified on this device.',
      icon: ICON_URL,
      badge: ICON_URL,
      tag: payload.tag || `signal-local-${Date.now()}`,
      renotify: true,
      vibrate: [120, 60, 120],
      data: {
        url: payload.url || new URL('./?tab=feed', BASE_URL).href,
      },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'dismiss') return;

  const targetUrl =
    (event.notification.data && event.notification.data.url) || BASE_URL;

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            client.navigate(targetUrl).catch(() => {});
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      }),
  );
});
