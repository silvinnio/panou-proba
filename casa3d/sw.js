// Network first, checked with the server every time (never the browser's own copy), so all files are always of one version.
// The cache only lets the app shell start offline. Homey data is never cached here.
const V = '0.9.0', C = 'casa3d-' + V, J = ['app.js', 'casa.js', 'reguli.js', 'homey.js', 'demo.js', 'editor.js', 'geom.js', 'stari.js', 'iconuri.js', 'forme.js', 'explod.js', 'ferestre.js', 'mesaje.js', 'modele.js', 'piese.js', 'real.js', 'piese_real.js', 'efecte.js', 'stiluri.js', 'masina.js', 'dale.js', 'foi.js', 'ziduri.js', 'config.js', 'cauta.js', 'grup.js', 'teme.js', 'bara.js', 'camere.js', 'RoomEnvironment.js', 'RoundedBoxGeometry.js', 'gltf.min.js', 'OrbitControls.js', 'three.module.min.js'].map(f => `${f}?v=${V}`), F = ['./', ...J, 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('casa3d-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), cod = e.request.mode === 'navigate' || /\.(js|html|webmanifest)$/.test(u.pathname); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope) || u.pathname.endsWith('versiune.json') || e.request.mode === 'navigate' && u.search) return;
  e.respondWith(fetch(e.request, cod ? { cache: 'no-cache' } : {}).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))) } return r }).catch(() => caches.match(e.request, { ignoreSearch: true })))
});
