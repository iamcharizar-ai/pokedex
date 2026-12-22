// The Battle Factory in a real browser against a made-up ledger: rent, fight, leave, come back on another device, trade.   node tools/arena-room.mjs
import assert from 'node:assert/strict'
import { withDevices } from './devices.mjs'
import { play } from './player.mjs'
import { arenaFoes, arenaNumber, ARENAS, rentals } from '../core/arena.ts'
import { setupOf } from '../core/trips.ts'

// a first floor that this simple player wins, found beforehand so the browser is not asked to be lucky
const k = { id: 'factory', run: 0, round: 0 }, shelf = rentals(0), sets = []
for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = b + 1; c < 6; c++) if (a !== b && a !== c) sets.push([a, b, c])
const pick = sets.find((s) => play(setupOf({ v: 1, n: arenaNumber(k), place: ARENAS.factory.place, way: 0, squad: s.map((i) => shelf[i]), foes: arenaFoes(k), edges: [], acts: [] }, true), false).over === 'won')
assert.ok(pick)

await withDevices('late', 'frontier', '.r-frontier', async ({ device, did, sent, fold }) => {
  const was = fold(true), a = await device('reduce'), b = await device('reduce', { width: 320, height: 568 }, '16:00:00')
  await a.open()
  await a.page.locator('.h-factory').click(); await a.page.locator('.hall-card .big').click()
  for (const i of pick) await a.page.locator('.six .acard').nth(i).click()
  const acts = play(setupOf({ v: 1, n: arenaNumber(k), place: ARENAS.factory.place, way: 0, squad: pick.map((i) => shelf[i]), foes: arenaFoes(k), edges: [], acts: [] }, true), false, true)
  await a.page.getByRole('button', { name: /^Go in/ }).click()
  // The browser has to reconstruct the run beneath a resumed fight.
  await a.page.locator('.fight').waitFor()
  await a.reload('.fight')
  for (const x of acts) {
    await a.page.waitForFunction(() => document.querySelector('.fight:not(.busy) .mv, .fight:not(.busy) .tray-m'), null, { timeout: 30000 })
    if (x[0] === 's') { if (!(await a.page.locator('.tray-m').count())) await a.page.locator('.act', { hasText: 'Switch' }).click(); await a.page.locator('.tray-m').nth(+x.slice(1)).click() } else await a.page.locator('.mv').nth(+x.slice(1)).click()
    await a.page.waitForTimeout(40)
  }
  await a.page.locator('.result').waitFor({ timeout: 30000 })
  await sent('trip', 1)
  const g = fold(), s = g.trips.arena.factory
  assert.deepEqual([did('trip').length, s.run, s.round, s.best], [1, 0, 1, 1])
  assert.equal(g.trips.bank, was.trips.bank - 1)
  assert.equal(g.queue.length + g.graduates.length, was.queue.length + was.graduates.length, 'nobody rented came home')
  assert.equal(await a.page.locator('.result .gains').count(), 0)
  await a.page.getByRole('button', { name: 'Back to Battle Factory' }).click()
  await a.page.getByText('Floor 2 of 7').waitFor()
  console.log('ok rented three, won a floor, and the run goes on from it')

  // another phone, later: the same three are waiting, and one is traded
  await b.open()
  await b.page.getByText('Floor 2 is next').waitFor()
  await b.page.getByRole('button', { name: 'Go on with the run' }).click()
  await b.page.locator('.cards').first().locator('.acard').nth(1).click()
  assert.equal(await b.page.locator('.arena-panel .big').isEnabled(), false, 'half a trade is not a squad')
  await b.page.locator('.theirs .acard').nth(0).click()
  await b.page.locator('.arena-panel .big').click()
  await b.page.locator('.fight:not(.busy)').waitFor({ timeout: 20000 })
  await b.page.locator('.act', { hasText: 'Leave' }).click()
  await b.page.locator('.result').waitFor({ timeout: 20000 })
  await sent('trip', 2)
  const end = fold().trips
  assert.deepEqual([end.arena.factory.run, end.arena.factory.round, end.arena.factory.best], [1, 0, 1])
  assert.equal(end.bank, g.trips.bank, 'the second floor cost nothing')
  console.log('ok picked up on another device, one traded, and walking out ends the run')
  assert.deepEqual([a.errors, b.errors], [[], []])
})
