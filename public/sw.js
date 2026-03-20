/**
 * Service Worker لـ رفيق — تخزين مؤقت وتدعيم PWA
 * جاهز لتفعيل إشعارات Push لاحقاً
 */
const CACHE_NAME = "rafeeq-v1";

// مسارات تُخزَّن عند التثبيت
const PRECACHE_URLS = [
  "/",
  "/login",
  "/manifest.webmanifest",
  "/rafeeq-logo.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_URLS).catch(() => {
        // تجاهل فشل تخزين بعض الروابط
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((names) => {
      return Promise.all(
        names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n)))
    )
  );
  self.clients.claim();
});

// استقبال إشعار Web Push (يعمل حتى عند إغلاق التطبيق)
self.addEventListener("push", (event) => {
  if (!event.data) return;
  let payload;
  try {
    payload = event.data.json();
  } catch {
    payload = { title: "رفيق", body: event.data.text() || "" };
  }
  const title = payload.title || "رفيق";
  const options = {
    body: payload.body || "",
    icon: payload.icon || "/rafeeq-logo.png",
    tag: payload.tag || "rafeeq-default",
    data: payload.data || { url: "/dashboard" },
  };
  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// عند النقر على إشعار نظامي (Web Push أو من SW)
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const path = (data.url && String(data.url)) || "/dashboard";
  const url = new URL(path, self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      const client = clients.find((c) => "focus" in c);
      if (client && typeof client.navigate === "function") {
        return client.navigate(url).then(() => client.focus());
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
    })
  );
});

// استراتيجية: شبكة أولاً، ثم التخزين المؤقت عند عدم توفر الشبكة
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.url.includes("/api/")) return;
  if (request.mode !== "navigate" && !request.url.match(/\.(js|css|png|jpg|jpeg|svg|webp|woff2?)$/i)) {
    return;
  }
  event.respondWith(
    fetch(request)
      .then((res) => {
        const clone = res.clone();
        if (res.ok && (request.mode === "navigate" || request.url.match(/\.(js|css|png|jpg|jpeg|svg|webp)$/i))) {
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return res;
      })
      .catch(() => caches.match(request).then((cached) => cached || caches.match("/")))
  );
});
