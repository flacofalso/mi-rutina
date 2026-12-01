// Service worker: permite usar la app sin conexión (por ejemplo, en el gimnasio).
// Al publicar cambios, sube VERSION para que los teléfonos descarguen la nueva versión.
// Una variante (por ejemplo /esmeralda/) define self.VARIANTE, self.BASE y self.EXTRA
// y luego importa este archivo.
const VERSION = 'v7';
const VARIANTE = self.VARIANTE || 'base';
const BASE = self.BASE || '';
const PREFIJO = 'mi-rutina-' + VARIANTE + '-';
const CACHE = PREFIJO + VERSION;
const COMUNES = [
  'css/styles.css',
  'js/app.js',
  'js/db.js',
  'js/data.js',
  'js/ui.js',
  'js/timer.js',
  'js/resumen.js',
  'js/xlsx-parser.js',
  'js/vistas/hoy.js',
  'js/vistas/entrenar.js',
  'js/vistas/comidas.js',
  'js/vistas/historial.js',
  'js/vistas/ajustes.js',
];
const PROPIOS = self.EXTRA || [
  './',
  'index.html',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
];
const ARCHIVOS = [
  ...PROPIOS,
  ...COMUNES.map((f) => BASE + f),
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && (k.startsWith(PREFIJO) || (VARIANTE === 'base' && /^mi-rutina-v\d+$/.test(k)))).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Caché primero y actualización en segundo plano ("stale-while-revalidate"):
// la app abre al instante aunque no haya señal en el gimnasio, y lo nuevo que se
// publique queda listo para la siguiente vez que se abra.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const guardado = (await cache.match(req, { ignoreSearch: true }))
      || (req.mode === 'navigate' ? await cache.match('./') || await cache.match('index.html') : null)
      || (await caches.match(req, { ignoreSearch: true }));
    const red = fetch(req).then((r) => {
      if (r.ok && (r.type === 'basic' || r.type === 'cors')) cache.put(req, r.clone());
      return r;
    });
    if (guardado) {
      e.waitUntil(red.catch(() => {}));
      return guardado;
    }
    return red;
  })());
});
