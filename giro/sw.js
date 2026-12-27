// giro/ senza rete (gt62): prima la rete, così un aggiornamento si vede subito; se manca o tarda, la copia sul telefono. Vale solo per questa cartella: il gioco non passa di qui
const CASSA = 'giro-1', COSE = ['./', 'mappa.json', 'chiara.webp', 'scura.webp', 'auto.html', 'rilievo.js', 'strade.json', 'video.json'], qui = new URL('./', self.location).href;
self.addEventListener('install', (e) => e.waitUntil(caches.open(CASSA).then((c) => c.addAll(COSE.map((u) => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((K) => Promise.all(K.filter((k) => k.startsWith('giro-') && k !== CASSA).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(qui)) return; const n = u.href.slice(qui.length).split(/[?#]/)[0], k = n === '' || n === 'index.html' ? './' : n; if (!COSE.includes(k)) return;
  const rete = fetch(new Request(u.origin + u.pathname, { cache: 'no-cache' })).then(async (r) => { if (r.ok) await (await caches.open(CASSA)).put(k, r.clone()).catch(() => { }); return r; }); e.waitUntil(rete.catch(() => { }));
  e.respondWith((async () => { const copia = await caches.open(CASSA).then((c) => c.match(k)).catch(() => null); if (!copia) return rete; return Promise.race([rete.then((r) => r.ok ? r : copia, () => copia), new Promise((r) => setTimeout(r, k === './' ? 3000 : 5000, copia))]); })());
});
