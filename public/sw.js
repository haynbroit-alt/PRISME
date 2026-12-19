// PRISME — hors-ligne honnête : la coquille et le moteur restent sur le
// téléphone après la première ouverture. Les vidéos en flux ne sont jamais
// mises en cache (réponses partielles), les fichiers de l'utilisateur non plus.
const CACHE = 'prisme-v5';
const COQUILLE = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(COQUILLE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || e.request.headers.has('range')) return;
  const url = new URL(e.request.url);
  const memeSite = url.origin === self.location.origin;
  const moteur = url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'sparkjs.dev';
  if (!memeSite && !moteur) return; // le reste : réseau direct, rien gardé
  const page = e.request.mode === 'navigate';
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (!page) {
      const garde = await cache.match(e.request);
      if (garde) return garde; // fichiers numérotés + moteur : cache d'abord
    }
    try {
      const reponse = await fetch(e.request);
      if (reponse.status === 200) cache.put(e.request, reponse.clone()).catch(() => {});
      return reponse;
    } catch (_) {
      const garde = await cache.match(e.request) || await cache.match('./index.html');
      if (garde) return garde;
      throw _;
    }
  })());
});
