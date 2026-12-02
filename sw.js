/* Gestão — funciona sem internet e se atualiza sozinho.
   Ao mandar uma versão nova, troque o número abaixo (-v1 → -v2). */
const CACHE = "unidade-v7";
const ARQUIVOS = [
  "./", "./index.html", "./manifest.webmanifest",
  "./icone-180.png", "./icone-192.png", "./icone-512.png"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  if (new URL(req.url).hostname.endsWith("supabase.co")) return;   /* dados da nuvem: sempre da internet, nunca da cópia */
  /* páginas: tenta a internet primeiro (pega a versão nova), sem internet usa a guardada */
  if (req.mode === "navigate" || req.destination === "document") {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)); return r; })
      .catch(() => caches.match(req).then(r => r || caches.match("./index.html"))));
    return;
  }
  /* demais arquivos (ícones, fontes, biblioteca de PDF): usa o guardado e atualiza por trás */
  e.respondWith(caches.match(req).then(cached => {
    const rede = fetch(req).then(r => { if (r && (r.ok || r.type === "opaque")) { const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)); } return r; }).catch(() => cached);
    return cached || rede;
  }));
});
