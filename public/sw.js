// PRISME — chargement immédiat, même wifi lent, même ancienne version.
// Règles : la page gardée sur le téléphone s'affiche tout de suite si le
// réseau met plus de 2,5 s ; la nouvelle version se prépare en arrière-plan
// et prend la main proprement. Les fichiers numérotés (moteur, styles) sont
// gardés et réutilisés. Les vidéos en flux et les fichiers de l'utilisateur
// ne sont jamais gardés.
const CACHE = 'prisme-v22-supprimer-anneaux';
const COQUILLE = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then(async (c) => {
        let liste = COQUILLE;
        try { liste = [...new Set([...COQUILLE, ...(await (await fetch('./precache.json', { cache: 'no-store' })).json())])]; } catch (_) {}
        await Promise.allSettled(liste.map((u) => c.add(u)));
      })
      .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k.startsWith('prisme-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()));
});

function garder(cache, requete, reponse) {
  if (reponse && reponse.status === 200) {
    cache.put(requete, reponse.clone()).catch(() => {});
  }
  return reponse;
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || e.request.headers.has('range')) return;
  const url = new URL(e.request.url);
  const memeSite = url.origin === self.location.origin;
  const moteurLieu = url.hostname === 'sparkjs.dev';
  if (!memeSite && !moteurLieu) return; // le reste : réseau direct, rien gardé
  const page = e.request.mode === 'navigate';

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (page) {
      // Page : réseau d'abord, mais jamais plus de 2,5 s d'attente si une
      // copie est déjà sur le téléphone. La copie se met à jour derrière.
      const copie = await cache.match('./index.html');
      const reseau = fetch(e.request)
        .then((r) => garder(cache, './index.html', r));
      if (!copie) {
        try { return await reseau; } catch (_) { throw _; }
      }
      e.waitUntil(reseau.catch(() => {}));
      return Promise.race([
        reseau.catch(() => copie),
        new Promise((resoudre) => setTimeout(() => resoudre(copie), 2500)),
      ]);
    }
    // Fichiers numérotés seulement : copie d'abord. Le reste (manifeste,
    // icônes, liens de l'utilisateur) n'est jamais gardé sans revalidation.
    const numerote = url.pathname.includes('/assets/');
    if (numerote) {
      const garde = await cache.match(e.request);
      if (garde) return garde;
    }
    try {
      const reponse = await fetch(e.request);
      return numerote || moteurLieu ? garder(cache, e.request, reponse) : reponse;
    } catch (err) {
      const secours = await cache.match('./index.html');
      if (secours && e.request.destination === 'document') return secours;
      throw err;
    }
  })());
});
