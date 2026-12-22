// Offline app shell.
//  • install precaches the page and the build assets it references, so the very first
//    offline start works (not only after a second online visit). If the shell or one of its
//    scripts/styles cannot be cached the install fails and the previous worker keeps serving:
//    a half-cached shell would be worse than the old one.
//  • hashed build assets (/assets/*) never change → cache-first, instant loads
//  • the page itself → network-first with a short timeout, cached fallback
//  • sprites never change either → cache-first, in their own cache so a shell update does not
//    throw away every sprite already seen
//  • /api/* is never touched: a signed-in response must not outlive the session in a cache
// Only good responses are cached: ok, HTML for the shell, nothing marked no-store.
// Bump CACHE when this file's strategy changes; old caches are dropped on activate.
const CACHE = 'pokedex-shell-v7'
const SPRITES = 'pokedex-sprites-v1'
const PAGE_TIMEOUT_MS = 2500

// A build asset is never a web page: a file that is gone from the host is answered with the app page (200, HTML) by the
// host's fallback, and kept as the script it was asked for that would leave the app blank for good (the poisoned-cache
// blank screen of 4 Nov 2026).
const isPage = (res) => /text\/html/i.test(res.headers.get('content-type') || '')
const cacheable = (res, shell, asset) =>
  res.ok &&
  !/no-store/i.test(res.headers.get('cache-control') || '') &&
  (!shell || isPage(res)) &&
  (!asset || !isPage(res))

// A sprite is cached for good, so only an image may be: a sprites host that is down can answer 200 with a web page, and that
// page must never be kept as the picture (it was, on 2 Nov 2026: a broken Steelix that stayed broken after the host was fixed).
const validSprite = (req, res) => res.ok && (/\.json$/.test(new URL(req.url).pathname) ? /json/i.test(res.headers.get('content-type') || '') : /^image\//i.test(res.headers.get('content-type') || ''))

// The browser's own HTTP cache can hold a wrong answer for a sprite for a year (the host marks them immutable, and a page kept under a
// picture's address is "fresh" for as long). When the answer is not the right kind of file, ask again past that cache.
async function spriteFetch(req) {
  const res = await fetch(req)
  if (validSprite(req, res)) return res
  try {
    const again = await fetch(req, { cache: 'reload' })
    if (validSprite(req, again)) return again
  } catch { /* offline: the first answer stands, and the page falls back to a stand-in */ }
  return res
}

const offline = () => new Response('Offline', { status: 503, statusText: 'Offline' })

// A failed cache write (quota, closed cache) must never fail the response it belongs to.
const put = (req, res, name = CACHE) =>
  caches.open(name).then((c) => c.put(req, res)).catch(() => {})

/** Keep a page that came from the network, after everything it cannot start without: a line that drops between a new page and
 *  its scripts must leave the version that was there, not a page with nothing behind it. */
const validBuildFile = (path, res) => cacheable(res) &&
  (path.endsWith('.css') ? /^text\/css\b/i : /(?:java|ecma)script\b/i).test(res.headers.get('content-type') || '')
async function keepPage(page) {
  const c = await caches.open(CACHE)
  const html = await page.clone().text()
  const needs = [...new Set(html.match(/\/assets\/[^"'\s)<>]+\.(?:js|css)\b/g) || [])]
  await Promise.all(needs.map(async (a) => {
    const hit = await c.match(a)
    if (hit && validBuildFile(a, hit)) return
    const res = await fetch(a)
    if (!res.ok) throw new Error(a + ' ' + res.status)
    if (!validBuildFile(a, res)) throw new Error('Cannot keep ' + a)
    await c.put(a, res)
  }))
  await c.put('/', page)
}

async function precache() {
  const c = await caches.open(CACHE)
  const page = await fetch('/', { cache: 'reload' })
  if (!cacheable(page, true)) throw new Error('the shell is not cacheable HTML (' + page.status + ')')
  const html = await page.clone().text()
  await c.put('/', page)
  // essential = scripts and styles: without them the shell cannot start. Fonts and images a
  // stylesheet pulls in are best effort, as is anything the server marked no-store.
  const grab = async (path, essential) => {
    try {
      const res = await fetch(path)
      if (essential && !validBuildFile(path, res)) throw new Error('Invalid build file ' + path)
      if (!res.ok) throw new Error(path + ' ' + res.status)
      if (!cacheable(res, false, true)) { if (essential) throw new Error(path + ' is not a build file'); return null }
      await c.put(path, res.clone())
      return res
    } catch (err) {
      if (essential) throw err
      return null
    }
  }
  const assets = new Set(html.match(/\/assets\/[^"'\s)<>]+/g) || [])
  await Promise.all([...assets].map(async (a) => {
    const res = await grab(a, /\.(js|css)$/.test(a))
    if (!res || !a.endsWith('.css')) return
    const css = await res.text()
    const urls = [...css.matchAll(/url\(\s*['"]?([^'")]+)/g)].map((m) => new URL(m[1], self.location.origin + a).pathname)
    await Promise.all(urls.filter((p) => p.startsWith('/assets/')).map((p) => grab(p, false)))
  }))
}

// Anything in the sprite cache that is not an image (a page kept by an older worker) is thrown out; the pictures stay.
async function purgeSprites() {
  try {
    const c = await caches.open(SPRITES)
    for (const req of await c.keys()) {
      const res = await c.match(req)
      if (!res || !validSprite(req, res)) await c.delete(req)
    }
  } catch { /* a cache that cannot be read is left alone */ }
}

self.addEventListener('install', (e) => {
  e.waitUntil(precache().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== SPRITES).map((k) => caches.delete(k))))
      .then(purgeSprites)
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/ai/')) return

  // Keep the mutable back-view index network-first. Only request a specific
  // pose on demand, and let the same image validation protect it offline.
  const art = url.pathname.startsWith('/sprites/') || url.pathname.startsWith('/poses/')
  const fixed = art ? SPRITES : url.pathname.startsWith('/assets/') ? CACHE : null
  if (fixed) {
    e.respondWith(
      caches.match(req).then((hit) => hit || (fixed === SPRITES ? spriteFetch(req) : fetch(req)).then((res) => {
        if (cacheable(res, false, fixed === CACHE) && (fixed !== SPRITES || validSprite(req, res))) e.waitUntil(put(req, res.clone(), fixed))
        return res
      }).catch(offline)),
    )
    return
  }

  const nav = req.mode === 'navigate'
  const key = nav ? '/' : req
  let write = Promise.resolve()
  const network = fetch(req).then((res) => {
    if (cacheable(res, nav)) write = nav ? keepPage(res.clone()).catch(() => {}) : put(key, res.clone())
    return res
  })
  // keep the worker alive until the cache write finishes, without making the response wait for it
  e.waitUntil(network.then(() => write, () => {}))
  e.respondWith(
    Promise.race([network, new Promise((_, reject) => setTimeout(reject, PAGE_TIMEOUT_MS))]).catch(async () =>
      (await caches.match(key)) ||
      (nav ? await caches.match('/') : undefined) ||
      offline(),
    ),
  )
})
