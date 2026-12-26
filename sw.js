'use strict';

const version = 'bcl-v38';
const geographyPath = /^data\/(rn\/rn-0[1-7]|national\/[a-z]{2})\.json$/;
const root = new URL(self.registration.scope);
const shell = [
  'atlas.html', 'atlas.css', 'index.html', 'copa.css', 'styles.css', 'mtb.js', 'copa.js',
  'manifest.webmanifest', 'assets/icon-192.png', 'assets/icon-512.png',
  'assets/ref-rn-01.webp', 'assets/ref-rn-02.webp', 'assets/ref-rn-03.webp',
  'assets/ref-rn-04.webp', 'assets/ref-rn-06.webp', 'assets/ref-rn-07.webp',
  'assets/brasil-satelite.webp', 'assets/capa-potiguar.webp', 'data/atlas-data.mjs', 'data/photos.mjs',
  'data/colors.mjs', 'data/rn/rn-01.json', 'src/atlas.mjs', 'src/atlas-progress.mjs', 'src/course.mjs', 'src/physics.mjs', 'src/strings.mjs',
  'src/renderer.mjs', 'src/models.mjs', 'src/scenery.mjs', 'src/rn-landscape.mjs', 'src/rider-pose.mjs', 'src/math.mjs', 'vendor/three.module.min.js', 'vendor/three.core.min.js'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(shell)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const current = await caches.open(version);
    const previous = (await caches.keys()).filter(name => name.startsWith('bcl-') && name !== version);
    for (const name of previous) {
      const old = await caches.open(name);
      for (const request of await old.keys()) {
        const url = new URL(request.url);
        const relative = url.pathname.slice(root.pathname.length);
        if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname) || !geographyPath.test(relative)) continue;
        if (await current.match(request)) continue;
        const response = await old.match(request);
        if (response) await current.put(request, response);
      }
      await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return;
  const relative = url.pathname.slice(root.pathname.length);
  const geography = geographyPath.test(relative);
  const photo = /^assets\/ref-rn-0[1-7]\.webp$/.test(relative);
  if (event.request.mode !== 'navigate' && !shell.includes(relative) && !geography && !photo) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    if (event.request.mode === 'navigate') {
      try { return await fetch(event.request); }
      catch { return await cache.match(url.pathname) || await cache.match('atlas.html'); }
    }
    const cached = await cache.match(event.request);
    if (cached) return cached;
    const response = await fetch(event.request);
    if (response.ok) await cache.put(event.request, response.clone());
    return response;
  })());
});
