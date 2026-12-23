/* SOCITIES by Dixit — PWA & Persistent WhatsApp-Style Push Notification Service Worker */
const CACHE_NAME = "socities-by-dixit-v103";
const AI_MODEL_CACHE = "socities-ai-models-v1";
const APP_SHELL = [
  "./index.html",
  "./styles.css?v=20261219v103",
  "./app.js?v=20261219v103",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-180.png"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(APP_SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME && k !== AI_MODEL_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const reqUrl = new URL(event.request.url);
  const isSameOrigin = reqUrl.origin === self.location.origin;
  // V18.4: Versioned JS/CSS (?v=...) & icons are immutable -> Cache-First (<35ms instant boot!)
  const isVersionedImmutable = isSameOrigin && (
    (/\.(js|css)$/i.test(reqUrl.pathname) && reqUrl.searchParams.has("v")) ||
    /\.(png|jpg|jpeg|webp|svg|ico)$/i.test(reqUrl.pathname)
  );
  if (isVersionedImmutable) {
    event.respondWith(
      caches.open(CACHE_NAME).then(cache =>
        cache.match(event.request).then(hit => {
          if (hit) return hit;
          return fetch(event.request, { credentials: "same-origin" }).then(resp => {
            if (resp && resp.ok) cache.put(event.request, resp.clone()).catch(() => {});
            return resp;
          });
        })
      )
    );
    return;
  }

  // index.html & version.json stay Network-First (with fast cache fallback) so updates arrive immediately
  const isFreshDoc = isSameOrigin && (
    event.request.mode === "navigate" ||
    /\/(index\.html)?$|\.(html|json)$/i.test(reqUrl.pathname)
  );
  if (isFreshDoc) {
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

  const isAiModelAsset = /vladmandic[\/@]face-api/i.test(reqUrl.href);
  if (isAiModelAsset) {
    event.respondWith(
      caches.open(AI_MODEL_CACHE).then(cache =>
        cache.match(event.request).then(hit => {
          if (hit) return hit;
          return fetch(event.request).then(resp => {
            if (resp && resp.ok) cache.put(event.request, resp.clone()).catch(() => {});
            return resp;
          });
        })
      )
    );
    return;
  }

  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});

/* Background Push Notification Handler — WhatsApp-Style Persistent Alerts */
self.addEventListener("push", event => {
  let title = "SOCITIES by Dixit";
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
  const isChat = pushType === "SECURE_CHAT" || pushType === "CHAT";
  const uniqueTag = isVisitor
    ? ("visitor-" + (data.requestId || Date.now()))
    : ("socities-" + (data.notifId || data.msgId || (pushType + "-" + Date.now() + "-" + Math.floor(Math.random() * 1000))));

  const options = {
    body,
    icon: "./icon-192.png",
    badge: "./icon-192.png",
    silent: false,
    timestamp: Date.now(),
    vibrate: isVisitor ? [500, 150, 500, 150, 500, 150, 500] : [180, 80, 180],
    requireInteraction: isVisitor,
    renotify: true,
    tag: uniqueTag,
    data
  };

  const isIncomingCall = pushType === "INCOMING_VOICE_CALL" || pushType === "INCOMING_VIDEO_CALL";
  if (isVisitor) {
    if (data.photoUrl) options.image = data.photoUrl;
    options.actions = [
      { action: "approve", title: "✅ Approve Entry" },
      { action: "reject", title: "❌ Reject Entry" }
    ];
  } else if (isIncomingCall) {
    options.requireInteraction = true;
    options.vibrate = [600, 200, 600, 200, 600, 200, 600];
    options.actions = [
      { action: "answer_call", title: "✅ Receive" },
      { action: "decline_call", title: "📵 Hang Up" },
      { action: "decline_msg", title: "💬 Busy (Msg)" }
    ];
  } else {
    options.actions = [
      { action: "open", title: isChat ? "💬 Open Chat" : "📱 Open Alert" },
      { action: "dismiss", title: "✓ Dismiss" }
    ];
  }

  if (pushType === "CALL_ENDED") {
    const hasCustomDecline = Boolean(String(data.declineMessage || "").trim());
    event.waitUntil(
      Promise.all([
        self.registration.getNotifications().then(notifs => {
          notifs.forEach(n => {
            const nt = String(n.data?.type || "").toUpperCase();
            if (nt === "INCOMING_VOICE_CALL" || nt === "INCOMING_VIDEO_CALL") n.close();
          });
        }).catch(() => {}),
        clients.matchAll({ type: "window", includeUncontrolled: true }).then(clientList => {
          clientList.forEach(c => c.postMessage({ type: "GVH_PUSH_RECEIVED", title, body, data }));
        }),
        hasCustomDecline ? self.registration.showNotification(title, options) : Promise.resolve()
      ])
    );
    return;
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
  if (action === "dismiss") return;

  const quickAction = action === "approve"
    ? "Approved"
    : (action === "reject"
      ? "Rejected"
      : (action === "answer_call"
        ? "ANSWER"
        : (action === "decline_call"
          ? "DECLINE"
          : (action === "decline_msg" ? "DECLINE_MSG" : ""))));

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
        if (data.callId) params.set("callId", data.callId);
        if (quickAction) params.set("quickAction", quickAction);
        const q = params.toString() ? ("?" + params.toString()) : "";
        return clients.openWindow("./index.html" + q);
      }
    })
  );
});
