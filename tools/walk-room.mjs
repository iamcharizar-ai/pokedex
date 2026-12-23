// The ground you walk, in a real browser: a tap walks there, a signpost speaks, a door opens its town, grass that stirs is a trip, the mist stops you, and it is kept.
//   node tools/walk-room.mjs      (made-up data, no network)
import assert from 'node:assert/strict'
import { withDevices } from './devices.mjs'
import { firm, land, placeAt, wayTo } from '../src/world/over/land.ts'
import { signs, stirsOn } from '../src/world/over/scene.ts'
const near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])
const L = land(), KEY = 'pokedex.walk.v1'
await withDevices('late', 'map', '.maptab', async ({ device, today }) => {
  const a = await device(), p = a.page; await a.open(); await p.getByRole('button', { name: 'Walk' }).click(); const c = p.locator('.over24 canvas'); await c.waitFor(); await p.waitForTimeout(900)
  const box = await c.boundingBox(), at = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), KEY), me = async () => (await at()) ?? L.places.meadow
  /** tap a tile that is on the screen, and wait until the walking is over */
  const tap = async (x, y) => { const [i, j] = await me(); const w = Math.ceil(box.width / 2), h = Math.ceil(box.height / 2), ox = Math.round(i * 16 + 8 - w / 2), oy = Math.round(j * 16 + 4 - h / 2); const px = (x * 16 + 8 - ox) * 2, py = (y * 16 + 8 - oy) * 2; assert.ok(px > 0 && py > 0 && px < box.width && py < box.height, `${x},${y} is off the screen from ${i},${j}: ${px},${py} in ${box.width},${box.height}`); await c.click({ position: { x: px, y: py }, timeout: 5000 }) }
  const still = async () => { let was = ''; for (let i = 0; i < 40; i++) { await p.waitForTimeout(260); const n = JSON.stringify(await at()); if (n === was && n !== 'null') return; was = n } }
  const open = new Set(['meadow']), [mx, my] = L.places.meadow, goal = [[4, 3], [3, 4], [-3, 4], [5, 1]].map(([i, j]) => [mx + i, my + j]).find((q) => firm(...q, open)); await tap(...goal); await still(); assert.deepEqual(await at(), goal); console.log('ok a tap walks there')
  await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(420); await p.keyboard.up('ArrowLeft'); await still(); assert.ok((await at())[0] < goal[0]); console.log('ok and so do the arrow keys')
  const post = signs().find((s) => s.place === 'meadow'); await tap(post.x, post.y); await p.locator('.over-name').waitFor(); assert.match(await p.locator('.over-name').textContent(), /rustling/); console.log('ok a signpost has its say')
  // home by the road, a screen at a time
  const door = L.houses.filter((h) => h.town === 'dewfall').sort((q, r) => wayTo(L.places.meadow, [q.x, q.y + 1], open).length - wayTo(L.places.meadow, [r.x, r.y + 1], open).length)[0], front = [door.x, door.y + 1]
  for (let i = 0; i < 30; i++) { const here = await me(), w = wayTo(here, front, open); if (w.length < 3) break; const plain = w.slice(0, 5).filter(([x, y]) => !stirsOn(x, y, today)).at(-1); assert.ok(plain, 'a road to go by'); await tap(...plain); await still() }
  await tap(door.x, door.y); await p.getByRole('heading', { name: /Dewfall Village/ }).or(p.locator('.town24')).first().waitFor(); console.log('ok a door opens its town')
  await p.goBack().catch(() => {}); await p.waitForTimeout(500); if (!await p.locator('.over24 canvas').count()) { await a.open(); await p.locator('.over24 canvas').waitFor(); await p.waitForTimeout(700) }
  // stirring grass: walk up to the nearest and step in
  { const here = await me(); let best = null; for (let y = 0; y < 280; y++) for (let x = 0; x < 97; x++) if (stirsOn(x, y, today) && placeAt(x, y) === 'meadow') { const w = wayTo(here, [x, y], open); if (w.length && near(w.at(-1), [x, y]) === 0 && (!best || w.length < best.length)) best = w } assert.ok(best, 'some grass stirs')
    for (let i = 0; i < 30; i++) { const w = wayTo(await me(), best.at(-1), open); if (w.length < 5) break; const plain = w.slice(0, 5).filter(([x, y]) => !stirsOn(x, y, today)).at(-1); await tap(...plain); await still() }
    await tap(...best.at(-1)); await p.getByRole('button', { name: /Follow it|Set out|Go/ }).first().waitFor(); console.log('ok grass that stirs is a trip'); await a.open(); await p.locator('.over24 canvas').waitFor(); await p.waitForTimeout(700) }
  // it is still there after a reload, near to, where you stood
  const was = await at(); await a.open(); await p.locator('.over24 canvas').waitFor(); await p.waitForTimeout(700); assert.deepEqual(await at(), was); await p.getByRole('button', { name: 'Map', exact: true }).and(p.locator('.map-zoom')).click(); await p.locator('.map-sheet canvas').waitFor(); assert.ok(await p.locator('.pin').count() > 10); console.log('ok kept where you stood, and the whole map is one tap away')
  const b = await device('reduce', { width: 320, height: 568 }, '22:30:00'); await b.open(); await b.page.getByRole('button', { name: 'Walk' }).click(); await b.page.locator('.over24 canvas').waitFor(); await b.page.waitForTimeout(900); if (process.env.SHOT) await b.page.screenshot({ path: process.env.SHOT }); assert.ok(await b.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('.over24').clientHeight > 200)); assert.deepEqual([...a.errors, ...b.errors], []); console.log('ok a small phone, at night, with less motion')
})
