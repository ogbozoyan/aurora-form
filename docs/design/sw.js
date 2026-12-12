importScripts("./precache.js", "./routes.js");

const scopePrefix = "aurora-form-design:" + encodeURIComponent(self.registration.scope) + ":";
const cacheName = scopePrefix + precache.version;
const base = new URL("./", self.location.href);
const localPreview = ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname);
const resources = new Map(
  Object.entries(precache.files).map(([path, integrity]) => [new URL(path, base).href, integrity])
);

const legacyScreens = new Map();
for (const screen of designScreens) {
  if (!screen.legacy) continue;
  const [area, directory, filename] = screen.file.split("/");
  const section = screen.legacy.split(".")[0].padStart(2, "0");
  const formerDirectory = directory.replace(/^\d+/, section);
  const formerFile = filename.replace(/^[\d.]+(?=-)/, screen.legacy);
  legacyScreens.set("pages/" + formerFile, screen.file);
  const formerPath = area + "/" + formerDirectory + "/" + formerFile;
  if (formerPath !== screen.file) legacyScreens.set(formerPath, screen.file);
}
legacyScreens.set("pages/objects.html", legacyScreens.get("pages/2-objects.html"));
legacyScreens.set("pages/overview.html", legacyScreens.get("pages/1-overview.html"));

async function fetchStatic(url, integrity) {
  const response = await fetch(url, {
    cache: "no-store",
    credentials: "omit",
    mode: "same-origin",
    redirect: "error",
    integrity
  });
  const cacheControl = response.headers.get("Cache-Control") || "";
  if (response.status !== 200 || /(?:^|,)\s*(?:private|no-store)\b/i.test(cacheControl)) {
    throw new Error("Static resource is unavailable for offline use: " + url);
  }
  return response;
}

async function installVersion() {
  const files = await Promise.all(Array.from(resources, async ([url, integrity]) =>
    [url, await fetchStatic(url, integrity)]
  ));
  const existed = await caches.has(cacheName);
  const cache = await caches.open(cacheName);
  const writes = await Promise.allSettled(files.map(([url, response]) => cache.put(url, response)));
  const failed = writes.find(result => result.status === "rejected");
  if (failed) {
    if (!existed) await caches.delete(cacheName);
    throw failed.reason;
  }
  if (localPreview) await self.skipWaiting();
}

self.addEventListener("install", event => {
  event.waitUntil(installVersion());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const obsolete = (await caches.keys()).filter(name => name.startsWith(scopePrefix) && name !== cacheName);
    await Promise.all(obsolete.map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || request.headers.has("Authorization") || request.headers.has("Range")) return;
  const url = new URL(request.url);
  if (url.origin !== base.origin) return;

  const documentNavigation = request.mode === "navigate" && (url.pathname === base.pathname || url.pathname.endsWith(".html"));
  if (documentNavigation && url.pathname.startsWith(base.pathname)) {
    const path = legacyScreens.get(url.pathname.slice(base.pathname.length));
    if (path) {
      const destination = new URL(path, base);
      destination.search = url.search;
      event.respondWith(Response.redirect(destination.href, 302));
      return;
    }
  }
  if (url.search && !documentNavigation) return;
  if (documentNavigation && url.pathname === base.pathname) url.pathname += "index.html";
  url.search = "";
  url.hash = "";
  const integrity = resources.get(url.href);
  if (!integrity) return;

  event.respondWith((async () => {
    if (localPreview) {
      try {
        const live = await fetch(url.href, {cache: "no-store", credentials: "omit", redirect: "error"});
        if (live.status < 500) return live;
      } catch {}
    }
    const cached = await caches.match(url.href, {cacheName});
    return cached || fetchStatic(url.href, integrity);
  })());
});
