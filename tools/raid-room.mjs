// A raid in a real browser: Dynamax once, the app closed in the middle, and the star paid once however many devices try for it.
//   node tools/raid-room.mjs      (made-up data, no network)
import assert from 'node:assert/strict'
import { withDevices } from './devices.mjs'
import { begin, step } from '../core/battle.ts'
import { setupOf } from '../core/trips.ts'
const ready = (p) => p.waitForFunction(() => document.querySelector('.result') || document.querySelector('.tray-m:not([disabled])') || document.querySelector('.fight:not(.busy) .mv:not([disabled])'), null, { timeout: 25000 })
await withDevices('kit', 'boss', '.den24', async ({ device, did, sent, fold }) => {
  const a = await device('reduce'), enter = async (d) => { await d.page.locator('.den-panel .big').click(); await d.page.locator('.raid24').waitFor() }
  await a.open(); await enter(a); await ready(a.page)
  await a.page.locator('.a-max').click(); await a.page.locator('.mv:not([disabled])').first().evaluate((x) => { x.click(); x.click() }); await ready(a.page)
  assert.ok(await a.page.locator('.a-max').isDisabled(), 'once a battle')
  const kept = JSON.parse(await a.page.evaluate(() => localStorage.getItem('pokedex.trip.v1'))); assert.equal(kept.acts.length, 1); assert.match(kept.acts[0], /^d/)
  await a.reload('.raid24'); await ready(a.page); assert.ok(await a.page.locator('.a-max').isDisabled(), 'and still, after a reload')
  const b = await device('reduce', undefined, '16:00:00'); await b.open(); await enter(b)
  // both play it to its end, one after the other
  const finish = async (d) => { for (let i = 0; i < 40; i++) { await ready(d.page); if (await d.page.locator('.result').count()) return; const tray = d.page.locator('.tray-m:not([disabled])'); await (await tray.count() ? tray.first() : d.page.locator('.mv:not([disabled])').first()).evaluate((x) => x.click()); await d.page.waitForTimeout(120) } throw new Error('it never ended') }
  await finish(a); await sent('trip', 1); await finish(b); await b.page.waitForTimeout(1500)
  const g = fold(), logs = g.trips.log.filter((l) => l.raid), t = JSON.parse(did('trip')[0].payload.to); let x = begin(setupOf(t, true)); for (const m of t.acts) x = step(x, m).next
  assert.equal(logs[0].how, x.over); assert.ok(g.trips.raid.stars <= 1 || logs.length === g.trips.raid.stars); assert.ok(new Set(logs.map((l) => l.n)).size === logs.length)
  assert.deepEqual([...a.errors, ...b.errors], [])
  console.log(`ok Dynamax once, taken up after a reload, ${logs.length} ${logs.length === 1 ? 'fight' : 'fights'} counted from two devices (${logs.map((l) => l.how).join(', ')}, ${g.trips.raid.stars} stars)`)
})
