/* Service Worker: macht die App offline nutzbar (keine Daten verlassen das Gerät).
 * Seite und Daten: zuerst Netz, sonst Cache. Gehashte Assets: zuerst Cache. */
const CACHE = 'aromapaare-v1'
const VORAB = ['./', './index.html', './manifest.webmanifest', './icon.svg', './data/ingredients.json', './data/compounds.json', './data/recipes.json', './data/meta.json']

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(VORAB)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return
  const asset = new URL(req.url).pathname.includes('/assets/')
  e.respondWith(asset ? cacheZuerst(req) : netzZuerst(req))
})

async function cacheZuerst(req) {
  const hit = await caches.match(req)
  if (hit) return hit
  const res = await fetch(req)
  if (res.ok) (await caches.open(CACHE)).put(req, res.clone())
  return res
}

async function netzZuerst(req) {
  try {
    const res = await fetch(req)
    if (res.ok) (await caches.open(CACHE)).put(req, res.clone())
    return res
  } catch (err) {
    const hit = (await caches.match(req)) || (req.mode === 'navigate' ? await caches.match('./index.html') : undefined)
    if (hit) return hit
    throw err
  }
}
