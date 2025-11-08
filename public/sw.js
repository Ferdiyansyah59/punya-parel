const CACHE_NAME = "story-app-static-v4";
const API_BASE = "https://story-api.dicoding.dev/v1";
const OUTBOX_STORE = "outbox";
const DB_NAME = "story-app-db";
const DB_VERSION = 1;

const PRECACHE_URLS = [
  "/",
  "/index.html",
  "/offline.html",
  "/app.css",
  "/manifest.webmanifest",
  "/icons/book.png",
  "/icons/bell.png",
];

// ---------------------
// INSTALL
// ---------------------
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(CACHE_NAME);
        await cache.addAll(PRECACHE_URLS);
        console.log("✅ SW installed & cached");
      } catch (err) {
        console.error("SW install error:", err);
      } finally {
        self.skipWaiting();
      }
    })()
  );
});

// ---------------------
// ACTIVATE
// ---------------------
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(
          keys.map((key) => {
            if (key !== CACHE_NAME) return caches.delete(key);
          })
        );
        console.log("✅ SW activated");
      } catch (err) {
        console.error("SW activate error:", err);
      } finally {
        self.clients.claim();
      }
    })()
  );
});

// ---------------------
// FETCH (Kriteria 3: Offline Cache)
// ---------------------
self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  if (req.method !== "GET") return;

  // Network-first untuk API
  if (url.origin === new URL(API_BASE).origin) {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          const copy = res.clone();
          const cache = await caches.open(CACHE_NAME);
          cache.put(req, copy);
          return res;
        } catch {
          return (
            (await caches.match(req)) || new Response(null, { status: 503 })
          );
        }
      })()
    );
    return;
  }

  // Cache-first untuk asset
  event.respondWith(
    (async () => {
      const cached = await caches.match(req);
      if (cached) return cached;

      try {
        const res = await fetch(req);
        if (req.url.startsWith(self.location.origin)) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(req, res.clone());
        }
        return res;
      } catch {
        if (req.mode === "navigate") {
          const cache = await caches.open(CACHE_NAME);
          const offline = await cache.match("/offline.html");
          return offline || caches.match("/index.html");
        }
        return new Response(null, { status: 503 });
      }
    })()
  );
});

// ---------------------
// BACKGROUND SYNC (Kriteria 4: Sync)
// ---------------------
self.addEventListener("sync", (event) => {
  if (event.tag === "sync-new-story") {
    event.waitUntil(syncOutboxToServer());
  }
});

function openDatabase() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(OUTBOX_STORE)) {
        db.createObjectStore(OUTBOX_STORE, {
          keyPath: "tempId",
          autoIncrement: true,
        });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getAllOutboxItems() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(OUTBOX_STORE, "readonly");
    const store = tx.objectStore(OUTBOX_STORE);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

async function removeOutboxItem(key) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(OUTBOX_STORE, "readwrite");
    tx.objectStore(OUTBOX_STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function syncOutboxToServer() {
  try {
    const items = await getAllOutboxItems();
    if (!items.length) return;

    for (const item of items) {
      try {
        const form = new FormData();
        if (item.description) form.append("description", item.description);
        if (item.lat !== undefined) form.append("lat", String(item.lat));
        if (item.lon !== undefined) form.append("lon", String(item.lon));
        if (item.file)
          form.append("photo", item.file, item.filename || "offline-photo.png");

        const headers = {};
        if (item.token) headers["Authorization"] = `Bearer ${item.token}`;

        const resp = await fetch(`${API_BASE}/stories`, {
          method: "POST",
          headers,
          body: form,
        });

        if (resp.ok) await removeOutboxItem(item.tempId);
        else console.warn("Outbox item rejected:", resp.status);
      } catch (e) {
        console.error("Failed sync item:", e);
      }
    }
  } catch (err) {
    console.error("syncOutboxToServer failed:", err);
  }
}

// ---------------------
// PUSH NOTIFICATION (Kriteria 2: Push)
// ---------------------
self.addEventListener("push", (event) => {
  let payload = {
    title: "Story App",
    options: { body: "Ada cerita baru", data: { url: "/#/home" } },
  };

  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload.options.body = event.data.text();
    }
  }

  const options = {
    body: payload.options?.body || "",
    icon: payload.options?.icon || "/icons/book.png",
    badge: payload.options?.badge || "/icons/bell.png",
    data: payload.options?.data || { url: "/#/home" },
    actions: payload.options?.actions || [{ action: "open", title: "Lihat" }],
  };

  event.waitUntil(
    self.registration.showNotification(payload.title || "Story App", options)
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/#/home";
  event.waitUntil(clients.openWindow(url));
});
