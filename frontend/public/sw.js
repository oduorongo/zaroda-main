// Service worker. Needed by Chrome/Edge/Android before they offer "Install app", and keeps
// teacher pages usable with no connection (Enter marks offline).
//   • /_next/static/* (hashed program files) and a few images: kept once, served from the phone.
//   • /teacher/* pages: always from the network when it answers within a few seconds; the
//     last copy is used only when it does not.
// School data never goes in here: the app keeps that itself (lib/offline), per signed-in user.
const STATIC = 'zs-static-v1';
const PAGES = 'zs-pages-v1';
const KEEP = [STATIC, PAGES];
const IMAGES = ['/zaroda-logo.png', '/favicon.ico', '/apple-touch-icon.png', '/manifest.json'];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('zs-') && !KEEP.includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));

async function trim(name, max) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

async function cacheFirst(req) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) { cache.put(req, res.clone()); trim(STATIC, 400); }
  return res;
}

const OFFLINE_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Offline · ZARODA School</title></head><body style="margin:0;font-family:system-ui,sans-serif;background:#0f1f45;color:#fff;display:flex;min-height:100vh;align-items:center;justify-content:center;text-align:center;padding:24px">
<div><h1 style="color:#d4af37;font-size:20px">You are offline</h1><p>This page has not been opened on this phone with internet yet.</p>
<p><a href="/teacher/enter-marks" style="color:#f5820a;font-weight:bold">Open Enter marks</a></p></div></body></html>`;

async function page(req) {
  const url = new URL(req.url);
  const key = url.origin + url.pathname;
  const cache = await caches.open(PAGES);
  const network = fetch(req).then((res) => {
    if (res.ok && res.type === 'basic') cache.put(key, res.clone());
    return res;
  });
  network.catch(() => {});
  const timeout = new Promise((resolve) => setTimeout(resolve, 6000));
  try {
    const res = await Promise.race([network, timeout]);
    if (res) return res;
    const hit = await cache.match(key);
    return hit || await network;
  } catch {
    const hit = await cache.match(key);
    return hit || new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/_next/static/') || IMAGES.includes(url.pathname)) {
    event.respondWith(cacheFirst(req));
  } else if (req.mode === 'navigate' && url.pathname.startsWith('/teacher')) {
    event.respondWith(page(req));
  }
});
