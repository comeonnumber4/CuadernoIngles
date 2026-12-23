// Guarda el cuaderno para usarlo sin conexión. Lo genera separar.py: cada versión lleva la huella de sus archivos.
const VERSION = '528ca325f6df';
const FILES = {
 "index.html": "0f60f43cf6b5509d",
 "imagenes-1.js": "158235895e9b33ee",
 "imagenes-2.js": "dc09e3e3e19cb3c6",
 "manifest.webmanifest": "f419f3f5969c845e",
 "icono-192.png": "5b624125ed586d3f",
 "icono-512.png": "b867d1bd91476a2c",
 "icono-maskable.png": "3e92732b780492b7",
 "apple-touch-icon.png": "5d804eae0e44bbbc"
};
const CACHE = 'cuaderno-' + VERSION;
const base = new URL('./', self.location).href;
const keyOf = name => base + name + '?huella=' + FILES[name];
const hex = async buffer => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buffer))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);

// Solo se acepta un archivo si es exactamente el de esta versión: así nunca se mezclan archivos viejos y nuevos.
async function download(name, mode) {
  const response = await fetch(base + name, {cache: mode});
  if (!response.ok) throw new Error(name + ' ' + response.status);
  const body = await response.arrayBuffer();
  if (await hex(body) !== FILES[name]) return null;
  return new Response(body, {headers: {'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream'}});
}
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  for (const name of Object.keys(FILES)) {
    const key = keyOf(name);
    if (await cache.match(key)) continue;
    // Lo que no ha cambiado se aprovecha de la versión anterior, sin volver a descargarlo.
    const response = await caches.match(key) || await download(name, 'default') || await download(name, 'reload');
    if (!response) throw new Error('No coincide: ' + name);
    await cache.put(key, response);
  }
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('cuaderno-') && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('message', event => { if (event.data === 'actualizar') self.skipWaiting(); });
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || !url.href.startsWith(base)) return;
  const name = url.pathname.slice(new URL(base).pathname.length) || 'index.html';
  if (!Object.hasOwn(FILES, name)) return;
  event.respondWith((async () => await (await caches.open(CACHE)).match(keyOf(name)) || fetch(event.request))());
});
