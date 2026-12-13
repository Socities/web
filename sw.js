/* Golden Valley Heights PWA & Background Push Notification Service Worker */
const CACHE_NAME = "gvh-society-v4";
const APP_SHELL = ["./index.html", "./styles.css", "./app.js", "./manifest.json"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(APP_SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});

/* Background Push Notification Handler (Android Chrome, iOS 16.4+ PWA & Desktop) */
self.addEventListener("push", event => {
  let title = "Golden Valley Heights Society";
  let body = "You have a new society notification.";
  let data = {};
  try {
    const payload = event.data ? event.data.json() : {};
    const notif = payload.notification || payload.data || {};
    title = notif.title || title;
    body = notif.body || body;
    data = payload.data || {};
  } catch (e) {
    if (event.data) body = event.data.text();
  }

  const isVisitor = String(data.type || "").toUpperCase() === "VISITOR_ENTRY";
  const isPendency = String(data.type || "").toUpperCase() === "PENDENCY";

  const options = {
    body,
    icon: "./Header.jpg",
    badge: "./Header.jpg",
    vibrate: isVisitor ? [450, 150, 450, 150, 450, 150, 450] : [250, 100, 250],
    requireInteraction: true,
    renotify: true,
    tag: isVisitor ? ("visitor-" + (data.requestId || Date.now())) : (isPendency ? ("pendency-" + (data.flatNo || "all")) : "gvh-alert"),
    data
  };

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(title, options),
      clients.matchAll({ type: "window", includeUncontrolled: true }).then(clientList => {
        clientList.forEach(c => c.postMessage({ type: "GVH_PUSH_RECEIVED", title, body, data }));
      })
    ])
  );
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const data = event.notification.data || {};
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(clientList => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.postMessage({ type: "GVH_PUSH_CLICKED", data });
          return client.focus();
        }
      }
      if (clients.openWindow) {
        const q = data.type ? `?pushType=${encodeURIComponent(data.type)}&reqId=${encodeURIComponent(data.requestId || "")}` : "";
        return clients.openWindow("./index.html" + q);
      }
    })
  );
});
