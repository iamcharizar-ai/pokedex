// A gym leader fought in a real browser against a made-up ledger: a battle closed half way, a win, and a second device that did not know.   node tools/gym-room.mjs
import assert from 'node:assert/strict'
import { withDevices } from './devices.mjs'

await withDevices('late', 'gym', '.gym24', async ({ device, did, fold }) => {
  const before = fold(true), a = await device('reduce'), b = await device('reduce', { width: 320, height: 568 })
  await Promise.all([a.open(), b.open()])
  b.cut = true
  /** Play by hitting hardest, `turns` at most, or until it is over. */
  const play = async (d, turns = 99) => {
    for (let i = 0; i < turns; i++) {
      const s = await d.page.waitForFunction(() => { const r = document.querySelector('.result'); if (r) return 'over'; if (document.querySelector('.fight.busy')) return false; return document.querySelector('.mv:enabled, .tray-m:enabled') ? 'turn' : false }, null, { timeout: 40000 }).then((h) => h.jsonValue())
      if (s === 'over') return true
      await d.page.evaluate(() => { const t = document.querySelector('.tray-m:enabled'); if (t) { t.click(); return } const mv = [...document.querySelectorAll('.mv:enabled')].filter((x) => !/k-(guard|heal|setup|status)/.test(x.className)); (mv.find((x) => x.querySelector('.good')) ?? mv.find((x) => /k-heavy/.test(x.className)) ?? mv[0] ?? document.querySelector('.mv:enabled')).click() })
      await d.page.waitForTimeout(60)
    }
    return false
  }
  await a.page.clock.runFor(10)
  await a.page.getByRole('button', { name: /^Challenge/ }).click()
  await a.page.locator('.fight').waitFor()
  assert.equal(await play(a, 2), false, 'two turns are not a whole gym')
  await a.reload('.fight')
  assert.equal(did('trip').length, 0, 'nothing is written half way')
  await play(a)
  await a.page.waitForTimeout(400)
  assert.equal(did('trip').length, 1)
  const g = fold(), log = g.trips.log.at(-1)
  assert.ok(log.gym, 'it was the leader’s')
  console.log(`ok a gym picked up where it was left, and written once (${log.how}, ${log.gym.down} of ${log.gym.of} down)`)
  if (log.how === 'won') { assert.equal(g.league.slot, before.league.slot + 1); assert.equal(g.trips.badges, before.trips.badges + 1) } else assert.equal(g.league.tries, 1)

  // the second device fights the same leader without knowing
  await b.page.getByRole('button', { name: /^Challenge/ }).click()
  await play(b)
  b.cut = false
  await b.reload('.gym24')
  await b.page.waitForTimeout(1500)
  const now = fold()
  assert.equal(did('trip').length, 2, 'it was sent')
  assert.deepEqual([now.league.index, now.league.slot, now.league.tries, now.trips.badges, now.trips.bank], [g.league.index, g.league.slot, g.league.tries, g.trips.badges, g.trips.bank])
  console.log('ok two devices, one challenge, one badge at most')
  assert.deepEqual([a.errors, b.errors], [[], []])
})
