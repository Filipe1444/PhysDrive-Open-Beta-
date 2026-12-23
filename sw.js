/* PhysDrive — service worker: deixa o jogo instalável e funcionando sem internet.
   Sempre tenta a rede primeiro (conferindo se mudou, sem rebaixar o arquivo grande à toa) e usa a cópia guardada se estiver offline. */
const CACHE = 'physdrive-pwa';
const FILES = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;           // fontes do Google etc. seguem direto pela rede
  const nav = req.mode === 'navigate';
  const key = nav ? new Request('index.html') : req;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(nav ? 'index.html' : req, { cache: 'no-cache' });
      if (res && res.ok) cache.put(key, res.clone());
      return res;
    } catch (err) {
      const hit = await cache.match(key, { ignoreSearch: true });
      if (hit) return hit;
      throw err;
    }
  })());
});
