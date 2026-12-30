/* NIGHTFALL service worker — offline play + update detection.
   Bump CACHE on every release so browsers fetch the new build. */
const CACHE = 'nightfall-arena-v1.1.1';
const ASSETS = ['./', 'index.html', 'game.js', 'update.js', 'version.js',
  'manifest.webmanifest', 'icons/icon.svg', 'three.module.min.js',
  'art/lobby-bg.webp', 'art/loading.webp',  'art/mode-squad.webp', 'art/mode-hotzone.webp', 'art/mode-weapon.webp',
  'art/mode-range.webp', 'art/mode-br.webp', 'art/op-volt.webp',
  'art/op-shade.webp', 'art/op-bastion.webp', 'art/op-mercy.webp', 'art/logo.webp',
  'icons/icon-192.png', 'icons/icon-512.png', 'art/map-yard9.webp',
  'art/map-range.webp', 'art/map-desert.webp', 'art/map-snow.webp',
  'art/map-city.webp', 'art/map-jungle.webp'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.url.includes('api.github.com')) return;
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy));
    return res;
  }).catch(() => caches.match('index.html'))));
});
