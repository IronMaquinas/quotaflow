// sw.js — etapa M4: 📲 QuotaFlow instalável (PWA). Service worker SIMPLES e seguro:
//   • NUNCA guarda a API (/api) nem nada de outro domínio — dado sempre vem fresco do servidor
//   • arquivos com hash do build (/assets/…) → guardados (abrem rápido); o resto → rede primeiro, cópia só se cair a rede
//   • página: rede primeiro; sem rede, abre a última versão guardada (o app mostra o aviso de sem conexão nas chamadas)
//   • versão nova do site: o navegador troca este arquivo, apagamos o cache velho e assumimos na hora
const CACHE = 'qf-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
async function aparar(c) { const ks = await c.keys(); for (const k of ks.slice(0, Math.max(0, ks.length - 120))) await c.delete(k); }
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== self.location.origin || u.pathname.startsWith('/api')) return;
  if (u.pathname.startsWith('/assets/') || u.pathname.startsWith('/icones/')) {
    e.respondWith(caches.open(CACHE).then(async (c) => { const ok = await c.match(r); if (ok) return ok; const res = await fetch(r); if (res.ok) { c.put(r, res.clone()); aparar(c); } return res; }));
    return;
  }
  e.respondWith((async () => {
    try { const res = await fetch(r); if (res.ok && (r.mode === 'navigate' || u.pathname === '/')) (await caches.open(CACHE)).put(r.mode === 'navigate' ? '/' : r, res.clone()); return res; }
    catch (err) { const c = await caches.open(CACHE); return (await c.match(r.mode === 'navigate' ? '/' : r)) || (await c.match('/')) || Response.error(); }
  })());
});
