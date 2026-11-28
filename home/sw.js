 
self.addEventListener('push', event => {
  let d = { title: '青枫', body: '', url: '/' };
  try { d = Object.assign(d, event.data.json()); } catch (_) {}
  event.waitUntil(
    self.registration.showNotification(d.title || '青枫', {
      body: d.body || '',
      icon: '/icon.svg',
      badge: '/icon.svg',
      tag: 'qingfeng',
      data: { url: d.url || '/' }
    })
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const c of list) { if ('focus' in c) { c.navigate(url); return c.focus(); } }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});
