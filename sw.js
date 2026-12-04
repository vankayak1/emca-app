// Guarda la app en el teléfono para que abra sin internet.
// Los datos no pasan por acá: la base (supabase.co) nunca se guarda en esta caché.
const CACHE = 'emca-regatas-v4';
const LIBRERIAS = [
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js'
];
const PROPIOS = ['./', 'config.js', 'logo.jpg', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll([...PROPIOS, ...LIBRERIAS.map(u => new Request(u, { mode: 'cors' }))])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// lo propio: primero internet (así llegan las actualizaciones); si no responde, lo guardado
async function redPrimero(pedido, clave) {
  const c = await caches.open(CACHE);
  const red = fetch(pedido).then(r => { if (r.ok) c.put(clave, r.clone()); return r; });
  const espera = new Promise(ok => setTimeout(ok, 4000));
  const rapida = await Promise.race([red.catch(() => null), espera]);
  if (rapida && rapida.ok) return rapida;
  return (await c.match(clave)) || red;
}

self.addEventListener('fetch', e => {
  const p = e.request;
  if (p.method !== 'GET') return;
  const url = new URL(p.url);
  if (LIBRERIAS.includes(p.url)) return e.respondWith(caches.match(p.url).then(r => r || fetch(p)));
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return e.respondWith(caches.open(CACHE).then(async c => (await c.match(p)) || fetch(p).then(r => { c.put(p, r.clone()); return r; })));
  if (url.origin !== location.origin) return;
  const clave = p.mode === 'navigate' && (url.pathname === new URL('./', location).pathname || url.pathname === new URL('./index.html', location).pathname) ? './' : p;
  e.respondWith(redPrimero(p, clave));
});
