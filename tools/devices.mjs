// Phones for a browser test: a made-up ledger kept in this process, the app against it, and as many devices as the test asks for.
// No real game is read or written: the rows are a fixture's, the server is here, and every other address is refused.
import http from 'node:http'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer, preview } from 'vite'
import { fixture } from '../src/lib/fixtures.ts'
import { read } from '../src/lib/ingest.ts'
import { buildFacts } from '../core/facts.ts'
import { foldGame } from '../core/fold.ts'

const H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'Content-Type': 'application/json' }
// the made-up past reached the server as it happened, and what a device sends now reaches it half a second later; its own clock only goes forward
const ledger = (f) => {
  const rows = [f.config, ...f.events].map((e, i) => ({ id: randomUUID(), inserted_at: new Date(Math.min(Date.parse(e.at), Date.parse(f.today + 'T00:00:00Z')) + (i % 1000)).toISOString(), ...e }))
  let clock = 0
  const s = http.createServer((q, r) => {
    if (q.method === 'OPTIONS') { r.writeHead(204, H); return r.end() }
    const p = new URL(q.url, 'http://x').searchParams
    if (q.method === 'POST') { let b = ''; q.on('data', (c) => (b += c)); q.on('end', () => { for (const e of [].concat(JSON.parse(b))) if (!rows.some((x) => x.id === e.id)) rows.push({ id: randomUUID(), ...e, inserted_at: new Date(clock = Math.max(clock + 1, Date.parse(e.at) + 500)).toISOString() }); r.writeHead(201, H); r.end('[]') }); return }
    const t = p.get('type') ?? '', since = p.get('inserted_at')?.replace(/^gte?\./, ''), later = p.get('at')?.replace(/^gt\./, ''), [col, way] = (p.get('order') ?? 'at.asc').split(',')[0].split('.')
    const out = rows.filter((x) => (t.startsWith('eq.') ? x.type === t.slice(3) : t.startsWith('in.') ? t.slice(4, -1).split(',').includes(x.type) : true) && (!since || x.inserted_at > since) && (!later || x.at > later)).sort((a, b) => (a[col] < b[col] ? -1 : a[col] > b[col] ? 1 : a.id < b.id ? -1 : 1) * (way === 'desc' ? -1 : 1))
    const o = Number(p.get('offset') ?? 0)
    r.writeHead(200, H); r.end(JSON.stringify(out.slice(o, o + Number(p.get('limit') ?? 1000))))
  })
  return new Promise((done) => s.listen(process.env.ROOM_BUILT ? 47913 : 0, '127.0.0.1', () => done({ s, rows, url: `http://127.0.0.1:${s.address().port}` })))
}
/** A device's clock starts when its page opens, so one that acts after another needs a later `clock`: the game replays by the time on each row.
 *  (A clock with a date in it is another day.) `room`: what opens first. `cardio`: a day's exercise, water and a meal in the fixture. `run` gets { device, rows, fold, did }. */
export async function withDevices(name, room, ready, run, journey = null, cardio = null) {
  const f = fixture(name, null, null, cardio, journey), L = await ledger(f)
  Object.assign(process.env, { VITE_SUPABASE_URL: L.url, VITE_SUPABASE_ANON_KEY: 'made-up', VITE_SUPABASE_DISABLE: '' })
  // ROOM_BUILT=<folder>: against a finished build of the app, which is far lighter on the computer. One at a time, for its ledger is always at the same address:
  //   VITE_SUPABASE_URL=http://127.0.0.1:47913 VITE_SUPABASE_ANON_KEY=made-up npx vite build --outDir <folder>
  const root = fileURLToPath(new URL('..', import.meta.url)), built = process.env.ROOM_BUILT, prev = built && await preview({ root, build: { outDir: built }, preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
  const server = prev ? { listen: async () => {}, resolvedUrls: prev.resolvedUrls, close: () => prev.close() } : await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), cacheDir: process.env.ROOM_CACHE || undefined, server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' })
  let browser
  try {
    await server.listen()
    const origin = new URL(server.resolvedUrls.local[0]).origin
    browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined })
    const device = async (reducedMotion = 'no-preference', viewport = { width: 375, height: 812 }, clock = '15:00:00') => {
      const ctx = await browser.newContext({ viewport, serviceWorkers: 'block', reducedMotion }), page = await ctx.newPage(), d = { page, ctx, errors: [], cut: false }
      await page.clock.install({ time: new Date(clock.includes('T') ? clock : `${f.today}T${clock}`) })
      page.on('pageerror', (e) => d.errors.push(e.message))
      await page.route('**/*', (r) => { const o = new URL(r.request().url()).origin; return o === origin || (o === L.url && !d.cut) ? r.continue() : r.abort() })
      d.open = async (to = room) => { await page.goto(`${origin}/?go=${to}`, { timeout: 60000 }); await page.locator(ready).waitFor({ timeout: 30000 }) }
      d.reload = async (to = ready) => { await page.reload(); await page.locator(to).waitFor({ timeout: 30000 }) }
      return d
    }
    const did = (what) => L.rows.filter((r) => r.type === 'item_use' && r.payload.what === what && r.device !== 'fixture')
    await run({
      device, rows: L.rows, today: f.today,
      /** what the devices wrote */
      did,
      /** wait until that many have reached the ledger: a screen can be ahead of the network */
      sent: async (what, n) => { for (let i = 0; i < 100 && did(what).length < n; i++) await new Promise((r) => setTimeout(r, 100)); if (did(what).length < n) throw new Error(`${did(what).length} of ${n} ${what} sent`) },
      /** the game as the ledger has it now, or as it was before any device touched it */
      fold: (before, day = f.today, look = null) => foldGame(buildFacts(read(L.rows.filter((r) => r.type !== 'config' && (!before || r.device === 'fixture')), f.config, day, look).input)),
    })
  } finally { await browser?.close(); await server.close(); L.s.close() }
}
