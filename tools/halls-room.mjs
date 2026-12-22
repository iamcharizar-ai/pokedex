// The Pike and the Pyramid in a real browser: a quiet door, closed at once; the same run on another phone; a double tap; climbing out once.
//   node tools/halls-room.mjs [pike|pyramid|arena]      (made-up data, no network)
import assert from 'node:assert/strict'
import { withDevices } from './devices.mjs'
import { doorsOf } from '../core/halls.ts'
const only = process.argv[2]
const ready = (d) => d.page.waitForFunction(() => document.querySelector('.result') || document.querySelector('.tray-m:not([disabled])') || document.querySelector('.fight:not(.busy) .mv:not([disabled])'), null, { timeout: 25000 })
const enter = async (d, id) => { await d.page.locator(`.h-${id}`).click(); await d.page.locator('.hall-card .big').click(); await d.page.locator(`.a-${id}`).waitFor() }
const finish = async (d) => { for (let i = 0; i < 60; i++) { await ready(d); if (await d.page.locator('.result').count()) return; const tray = d.page.locator('.tray-m:not([disabled])'); await (await tray.count() ? tray.first() : d.page.locator('.mv:not([disabled])').nth(i % 3 ? 1 : 0)).evaluate((x) => x.click()).catch(() => {}); await d.page.waitForTimeout(60) } throw new Error('it never ended') }

if (!only || only === 'pike') await withDevices('mega', 'frontier', '.r-frontier', async ({ device, did, sent, fold }) => {
  const doors = doorsOf(0, 0), quiet = doors.findIndex((x) => ['rest', 'ail', 'gift', 'skip'].includes(x.kind)), a = await device('reduce'), was = fold(true)
  await a.open(); await enter(a, 'pike')
  assert.equal(await a.page.locator('.arena-panel .big').isEnabled(), false, 'a door has to be chosen')
  await a.page.locator('.way24').nth(quiet).click(); await a.page.locator('.arena-panel .big').evaluate((x) => { x.click(); x.click() })
  await a.page.locator('.roam-said').waitFor(); await a.reload('.r-frontier'); await sent('trip', 1)
  const s = fold().trips.arena.pike; assert.ok(s.round >= 1); assert.equal(did('trip').length, 1, 'one door, once'); assert.equal(fold().trips.bank, was.trips.bank - 1)
  const b = await device('reduce', { width: 320, height: 568 }, '16:00:00'); await b.open(); await b.page.getByText(`Hall ${s.round + 1} is next`).waitFor(); await b.page.getByRole('button', { name: 'Go on with the run' }).click(); await b.page.locator('.a-pike').waitFor()
  assert.equal(await b.page.locator('.worn').count(), 3); assert.deepEqual([...a.errors, ...b.errors], [])
  console.log(`ok the Pike: ${doors[quiet].hint} was ${doors[quiet].kind}, taken once, and the run goes on from hall ${s.round + 1} on another phone`)
})
if (!only || only === 'pyramid') await withDevices('mega', 'frontier', '.r-frontier', async ({ device, did, sent, fold }) => {
  const a = await device('reduce'), was = fold(true); await a.open(); await enter(a, 'pyramid')
  await a.page.locator('.way24').nth(1).click(); await a.page.locator('.arena-panel .big').click(); await a.page.locator('.fight').waitFor()
  await ready(a); await a.reload('.fight'); await finish(a); await sent('trip', 1)
  const s = fold().trips.arena.pyramid; assert.equal(s.round, 1, 'this player wins the first floor'); assert.equal(s.pack.length, 1)
  await a.page.locator('.result .big').click(); await a.page.locator('.pack24 .out').waitFor()
  const hurt = s.squad.findIndex((e) => e.hp !== undefined && e.hp < 1)
  assert.equal(await a.page.locator('.pack24 > button:not(.out)').count(), 1)
  // out, on two phones: the pot is paid once
  const b = await device('reduce', undefined, '16:00:00'); await b.open(); await b.page.getByRole('button', { name: 'Go on with the run' }).click(); await b.page.locator('.pack24 .out').waitFor()
  for (const d of [a, b]) { await d.page.locator('.pack24 .out').click(); await d.page.locator('.pack24 .out').click() }
  await sent('trip', 3); const g = fold(); assert.equal(g.trips.arena.pyramid.run, 1); assert.equal(g.wallet.coins - was.wallet.coins, s.pot, 'paid once'); assert.deepEqual([...a.errors, ...b.errors], [])
  console.log(`ok the Pyramid: a floor won after a reload, ${s.pack[0]} found${hurt >= 0 ? ', the hurt one still hurt' : ''}, and ${s.pot} coins carried out once from two phones`)
})
if (!only || only === 'arena') await withDevices('mega', 'frontier', '.r-frontier', async ({ device, sent, fold }) => {
  const a = await device('reduce'); await a.open(); await enter(a, 'arena'); await a.page.locator('.arena-panel .big').click(); await a.page.locator('.judge24').waitFor(); await ready(a)
  assert.equal(await a.page.locator('.act', { hasText: 'Switch' }).count(), 0); await finish(a); await sent('trip', 1)
  assert.ok(fold().trips.arena.arena.round === 1 || fold().trips.arena.arena.run === 1); assert.deepEqual(a.errors, []); console.log('ok the Arena: no switching, and it ends by itself')
})
