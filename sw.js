// SIO 대회 현황은 https://sio-crew.github.io/ 로 옮김.
// 예전 주소의 서비스워커: 저장해 둔 예전 앱(sio- 캐시)을 지우고 스스로 해제한 뒤, 열려 있는 화면을 새로 고쳐 이동 안내 페이지를 받게 함
// 같은 주소의 다른 앱(PIO 등) 캐시는 건드리지 않음
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => /^sio-/.test(k)).map((k) => caches.delete(k)));
    await self.registration.unregister();
    const cs = await self.clients.matchAll({ type: 'window' });
    cs.forEach((c) => { try { c.navigate(c.url); } catch (_) {} });
  })());
});
// 해제되기 전에 온 알림은 그대로 보여 주고, 누르면 새 주소로
self.addEventListener('push', (e) => {
  let d = {}; try { d = (e.data && e.data.json()) || {}; d = d.data || d; } catch (_) {}
  e.waitUntil(self.registration.showNotification(d.title || 'SIO 대회 현황', { body: d.body || '', icon: 'icon-192.png', badge: 'badge-96.png', data: { url: 'https://sio-crew.github.io/' } }));
});
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.openWindow('https://sio-crew.github.io/')); });
