// The Forge across interruptions and two devices, in real browsers against a made-up ledger kept in this process.   node tools/forge-room.mjs
// No real game is read or written: the rows are the `forge` fixture's, the server is here, and every other address is refused.
import assert from 'node:assert/strict'
import http from 'node:http'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { fixture } from '../src/lib/fixtures.ts'

const f = fixture('forge'), H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'Content-Type': 'application/json' }
const ledger = () => {
  const rows = [f.config, ...f.events].map((e, i) => ({ id: randomUUID(), inserted_at: new Date(Date.parse('2027-05-31T00:00:00Z') + i).toISOString(), ...e }))
  let n = rows.length
  const s = http.createServer((q, r) => {
    if (q.method === 'OPTIONS') { r.writeHead(204, H); return r.end() }
    const p = new URL(q.url, 'http://x').searchParams
    if (q.method === 'POST') { let b = ''; q.on('data', (c) => (b += c)); q.on('end', () => { for (const e of [].concat(JSON.parse(b))) if (!rows.some((x) => x.id === e.id)) rows.push({ id: randomUUID(), ...e, inserted_at: new Date(Date.parse('2027-05-31T12:00:00Z') + n++).toISOString() }); r.writeHead(201, H); r.end('[]') }); return }
    const t = p.get('type') ?? '', since = p.get('inserted_at')?.replace(/^gte?\./, ''), later = p.get('at')?.replace(/^gt\./, ''), [col, way] = (p.get('order') ?? 'at.asc').split(',')[0].split('.')
    const out = rows.filter((x) => (t.startsWith('eq.') ? x.type === t.slice(3) : t.startsWith('in.') ? t.slice(4, -1).split(',').includes(x.type) : true) && (!since || x.inserted_at > since) && (!later || x.at > later)).sort((a, b) => (a[col] < b[col] ? -1 : a[col] > b[col] ? 1 : a.id < b.id ? -1 : 1) * (way === 'desc' ? -1 : 1))
    const o = Number(p.get('offset') ?? 0)
    r.writeHead(200, H); r.end(JSON.stringify(out.slice(o, o + Number(p.get('limit') ?? 1000))))
  })
  return new Promise((done) => s.listen(0, '127.0.0.1', () => done({ s, rows, url: `http://127.0.0.1:${s.address().port}` })))
}
const L = await ledger()
Object.assign(process.env, { VITE_SUPABASE_URL: L.url, VITE_SUPABASE_ANON_KEY: 'made-up', VITE_SUPABASE_DISABLE: '' })
const server = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
let browser
const did = (what) => L.rows.filter((r) => r.type === 'item_use' && r.payload.what === what && r.device !== 'fixture')
try {
  await server.listen()
  const origin = new URL(server.resolvedUrls.local[0]).origin
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined })
  const device = async (reducedMotion = 'no-preference') => {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block', reducedMotion }), page = await ctx.newPage(), d = { page, ctx, errors: [], cut: false }
    await page.clock.install({ time: new Date('2027-05-31T15:00:00') })
    page.on('pageerror', (e) => d.errors.push(e.message))
    await page.route('**/*', (r) => { const o = new URL(r.request().url()).origin; return o === origin || (o === L.url && !d.cut) ? r.continue() : r.abort() })
    d.open = async () => { await page.goto(`${origin}/?go=forge`, { timeout: 60000 }); await page.locator('.forge24').waitFor({ timeout: 30000 }) }
    d.facets = (n) => page.getByText(`${n} of 3 facets`, { exact: true }).waitFor({ timeout: 15000 })
    d.button = (name) => page.locator('.fg-bench').getByRole('button', { name })
    return d
  }
  const a = await device(), b = await device('reduce')
  await Promise.all([a.open(), b.open()])
  await Promise.all([a.facets(2), b.facets(2)])
  // the second device loses the network here, still believing two are set
  b.cut = true

  // two taps at once, and the app closed while the shard is in the air
  await a.page.locator('.fg-bench .big:enabled').waitFor() // it waits for the stone's picture
  await a.page.evaluate(() => { const x = [...document.querySelectorAll('.fg-bench button')].find((e) => e.textContent.startsWith('Set the')); x.click(); x.click() })
  await a.page.waitForTimeout(350)
  assert.equal(await a.page.getByText('2 of 3 facets', { exact: true }).count(), 1, 'the picture waits for the shard')
  await a.page.reload(); await a.page.locator('.forge24').waitFor(); await a.facets(3)
  assert.equal(did('facet').length, 1, 'one tap’s worth in the ledger')
  console.log('ok a facet is kept though the app was closed in mid-air, and two taps are one')

  // the other device sets the same place without knowing
  await b.button(/^Set the/).click(); await b.facets(3)
  b.cut = false
  await b.page.reload(); await b.page.locator('.forge24').waitFor(); await b.facets(3)

  // the last step has to be asked for, and can be refused
  await a.button('Light the forge').click(); await a.button('Not yet').click(); await a.facets(3)
  assert.equal(did('forge').length, 0)
  await a.button('Light the forge').click(); await a.button('Set the Key Stone').click()
  await a.page.waitForTimeout(1500)
  assert.equal(did('forge').length, 1)
  await a.page.reload(); await a.page.locator('.forge24').waitFor()
  await a.page.locator('.fg-item.made').first().click()
  await a.page.getByText('Charizard’s, for good').waitFor()
  await a.page.getByText(/^Forged 31 May, from green, green, red/).waitFor()
  console.log('ok forged though the app was closed in the middle of it')

  // the other device, not yet told, forges it again
  await b.button('Light the forge').click(); await b.button('Set the Key Stone').click(); await b.button(/^See /).waitFor({ timeout: 15000 })
  await a.page.waitForTimeout(500); await a.page.reload(); await a.page.locator('.forge24').waitFor()
  const { ingest } = await import('../src/lib/ingest.ts'), { buildFacts } = await import('../core/facts.ts'), { foldGame } = await import('../core/fold.ts')
  const fold = (rows) => foldGame(buildFacts(ingest(rows.filter((r) => r.type !== 'config'), f.config, f.today)))
  const was = fold(L.rows.filter((r) => r.device === 'fixture')), now = fold(L.rows), shards = (g) => Object.entries(g.inv).reduce((n, [k, v]) => n + (/-shard$/.test(k) ? v : 0), 0)
  assert.equal(shards(now), shards(was) - 1, 'one shard, whoever set it')
  assert.equal(now.wallet.coins, was.wallet.coins - 1500, 'one fee')
  assert.deepEqual([now.partner, ...now.queue, ...now.graduates].filter((m) => m.megas?.includes('charizard-megax')).length, 1)
  console.log('ok two devices, one shard, one fee, one stone')
  assert.deepEqual([a.errors, b.errors], [[], []])
} finally { await browser?.close(); await server.close(); L.s.close() }
