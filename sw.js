// Deixa abrir a app sem rede: tenta a rede primeiro e usa a cópia guardada se falhar ou demorar
const CAIXA = 'talisma-24';
const FICHEIROS = ['./', 'estilo.css?v=24', 'app.js?v=24', 'bola.js?v=24', 'config.js', 'manifest.webmanifest', 'icone-campo-180.png', 'icone-campo-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CAIXA).then(c => c.addAll(FICHEIROS.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('talisma-') && k !== CAIXA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), fixo = u.hostname === 'fonts.gstatic.com' || u.pathname.startsWith('/firebasejs/');
  if (e.request.method !== 'GET' || u.pathname.endsWith('/assistencias.json') || !(u.origin === location.origin || fixo || u.hostname === 'fonts.googleapis.com')) return;
  e.respondWith((async () => {
    const c = await caches.open(CAIXA), cop = await c.match(e.request, { ignoreSearch: e.request.mode === 'navigate' });
    if (cop && fixo) return cop;
    // A página vem sempre fresca; sem isto, o telemóvel podia ficar 10 minutos com a versão antiga
    const rede = (e.request.mode === 'navigate' ? fetch(u.href, { cache: 'no-cache' }) : fetch(e.request)).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!cop) return rede;
    rede.catch(() => {});
    return Promise.race([rede.catch(() => cop), new Promise(r => setTimeout(() => r(cop), 3500))]);
  })());
});
