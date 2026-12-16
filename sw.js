/* Golden Valley Heights PWA & Background Push Notification Service Worker */
const CACHE_NAME = "gvh-society-v44";
const APP_SHELL = ["./index.html", "./styles.css?v=20261216v44", "./app.js?v=20261216v44", "./manifest.json"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(APP_SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const reqUrl = new URL(event.request.url);
  const isSameOrigin = reqUrl.origin === self.location.origin;
  const isAppAsset = isSameOrigin && (
    event.request.mode === "navigate" ||
    /\/(index\.html)?$|\.(html|js|css|json)$/i.test(reqUrl.pathname)
  );

  if (isAppAsset) {
    event.respondWith(
      fetch(event.request.url, { cache: "no-store", credentials: "same-origin" })
        .then(resp => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then(c => c.put(event.request, copy)).catch(() => {});
          }
          return resp;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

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
    data = payload.data || {};
    const notif = payload.notification || {};
    title = notif.title || data.title || title;
    body = notif.body || data.body || body;
  } catch (e) {
    if (event.data) body = event.data.text();
  }

  const pushType = String(data.type || "").toUpperCase();
  const isVisitor = pushType === "VISITOR_ENTRY";
  const isPendency = pushType === "PENDENCY";

  const options = {
    body,
    icon: "./Header.jpg",
    badge: "./Header.jpg",
    silent: false,
    vibrate: isVisitor ? [500, 150, 500, 150, 500, 150, 500, 150, 500] : [250, 100, 250],
    requireInteraction: true,
    renotify: true,
    tag: isVisitor
      ? ("visitor-" + (data.requestId || Date.now()))
      : (isPendency ? ("pendency-" + (data.flatNo || "all")) : ("gvh-" + Date.now())),
    data
  };

  if (isVisitor) {
    if (data.photoUrl) options.image = data.photoUrl;
    options.actions = [
      { action: "approve", title: "✅ Approve Entry" },
      { action: "reject", title: "❌ Reject Entry" }
    ];
  }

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
  const action = event.action || "";
  const data = event.notification.data || {};
  event.notification.close();

  const quickAction = action === "approve" ? "Approved" : (action === "reject" ? "Rejected" : "");

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(clientList => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.postMessage({ type: "GVH_PUSH_CLICKED", data, quickAction });
          return client.focus();
        }
      }
      if (clients.openWindow) {
        const params = new URLSearchParams();
        if (data.type) params.set("pushType", data.type);
        if (data.requestId) params.set("reqId", data.requestId);
        if (quickAction) params.set("quickAction", quickAction);
        const q = params.toString() ? ("?" + params.toString()) : "";
        return clients.openWindow("./index.html" + q);
      }
    })
  );
});
