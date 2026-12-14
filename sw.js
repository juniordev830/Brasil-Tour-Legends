'use strict';

const version = 'bcl-v1';
const root = new URL(self.registration.scope);
const shell = [
  'atlas.html', 'atlas.css', 'index.html', 'copa.css', 'styles.css', 'mtb.js', 'copa.js',
  'manifest.webmanifest', 'assets/icon-192.png', 'assets/icon-512.png',
  'assets/ref-rn-01.webp', 'assets/ref-rn-02.webp', 'assets/ref-rn-03.webp',
  'assets/ref-rn-04.webp', 'assets/ref-rn-06.webp', 'assets/ref-rn-07.webp',
  'assets/brasil-satelite.webp', 'assets/capa-potiguar.webp', 'data/atlas-data.mjs', 'data/photos.mjs',
  'data/colors.mjs', 'data/rn/rn-01.json', 'src/atlas.mjs', 'src/course.mjs', 'src/physics.mjs', 'src/strings.mjs',
  'src/renderer.mjs', 'src/models.mjs', 'src/scenery.mjs', 'vendor/three.module.min.js', 'vendor/three.core.min.js'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(shell)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(names.filter(name => name.startsWith('bcl-') && name !== version)
    .map(name => caches.delete(name)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return;
  const relative = url.pathname.slice(root.pathname.length);
  const geography = /^data\/(rn\/rn-0[1-7]|national\/[a-z]{2})\.json$/.test(relative);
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
