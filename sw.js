const CACHE_NAME = 'sio-app-v5';
const API_URL = 'https://script.google.com/macros/s/AKfycbzBVJf0N2LOS__B7oF7O9H2oNrTTrrtYaYnM0P4udjsI6mF42Eci4_bRX2fnviRAU_D/exec';
const APP_SHELL = [
  './',
  './index.html',
  './sio-logo.jpg',
  './sio-track-mark.jpg',
  './icon-192.png',
  './icon-512.png',
  './manifest.json'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  // 대회/참가 데이터(Apps Script)는 항상 최신이어야 하므로 캐시하지 않고 네트워크로 바로 보냄
  if (e.request.method !== 'GET' || e.request.url.includes('script.google.com')) return;

  // 네트워크와 짧은 타임아웃(1.2초)을 경쟁시켜서: 회선이 괜찮으면 항상 최신 버전을,
  // 회선이 느릴 때만 캐시를 우선 보여주고 네트워크는 백그라운드에서 계속 캐시를 갱신함
  e.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const networkPromise = fetch(e.request)
      .then((res) => { cache.put(e.request, res.clone()); return res; })
      .catch(() => null);
    const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(null), 1200));

    const fast = await Promise.race([networkPromise, timeoutPromise]);
    if (fast) return fast;

    const cached = await cache.match(e.request);
    return cached || networkPromise || fetch(e.request);
  })());
});

// ===== 신청 알림 (FCM 데이터 메시지) =====
// Apps Script가 보낸 {title, body, link(신청 사이트), appLink(앱의 대회 상세), tag}를 알림으로 띄움
self.addEventListener('push', (e) => {
  let d = {};
  try { const j = e.data ? e.data.json() : {}; d = j.data || (j.notification ? { ...j.notification, ...(j.data || {}) } : j); }
  catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  const link = d.link || './', appLink = d.appLink || link;
  const opts = {
    body: d.body || '',
    icon: 'icon-192.png',
    badge: 'badge-96.png',            // 안드로이드 상태바용 한 색 실루엣 (SIO 알약)
    tag: d.tag || 'sio',
    renotify: true,
    requireInteraction: true,          // 눌러서 확인하기 전까지 남겨 둠 (지원하는 폰에서)
    vibrate: [300, 120, 300, 120, 300],
    data: { link, appLink, mute: d.mute || '', sig: d.sig || '' }
  };
  if (d.mute) opts.actions = [{ action: 'site', title: link !== appLink ? '신청 사이트' : '앱에서 보기' }, { action: 'stop', title: '반복 그만' }];
  else if (link !== appLink) opts.actions = [{ action: 'site', title: '신청 사이트' }, { action: 'app', title: '앱에서 보기' }];
  e.waitUntil(self.registration.showNotification(d.title || 'SIO 신청 알림', opts));
});

// 알림을 누르면 신청 사이트를 엶. '앱에서 보기'를 누르면 앱의 대회 상세
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const data = e.notification.data || {};
  // 반복 알림: 어떤 식으로든 누르면 이 대회의 남은 반복을 멈춤
  const mute = data.mute ? fetch(API_URL + '?action=mute&m=' + encodeURIComponent(data.mute) + '&s=' + encodeURIComponent(data.sig), { mode: 'no-cors' }).catch(() => {}) : Promise.resolve();
  if (e.action === 'stop') { e.waitUntil(mute); return; }
  const target = new URL((e.action === 'app' ? data.appLink : data.link) || './', self.registration.scope).href;
  e.waitUntil(Promise.all([mute, (async () => {
    if (target.startsWith(self.registration.scope)) {   // 앱 안의 주소면 열려 있는 앱 창을 씀
      const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const c of list) {
        if (c.url.startsWith(self.registration.scope) && 'focus' in c) {
          await c.focus();
          c.postMessage({ sioLink: target });
          return;
        }
      }
    }
    return self.clients.openWindow(target);
  })()]));
});
