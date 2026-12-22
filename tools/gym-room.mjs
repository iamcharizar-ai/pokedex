// A gym leader fought in a real browser against a made-up ledger: a battle closed half way, a second device that did not know, and a loss: the same team waits.   node tools/gym-room.mjs
import assert from 'node:assert/strict'
import { withDevices } from './devices.mjs'

await withDevices('late', 'gym', '.gym24', async ({ device, did, sent, fold }) => {
  const before = fold(true), a = await device('reduce'), b = await device('reduce', { width: 320, height: 568 }, '16:00:00')
  await Promise.all([a.open(), b.open()])
  b.cut = true
  /** Play by hitting hardest, `turns` at most, or until it is over. */
  const play = async (d, turns = 99, lose = false) => {
    for (let i = 0; i < turns; i++) {
      const s = await d.page.waitForFunction(() => { const r = document.querySelector('.result'); if (r) return 'over'; if (document.querySelector('.fight.busy')) return false; return document.querySelector('.mv:enabled, .tray-m:enabled') ? 'turn' : false }, null, { timeout: 40000 }).then((h) => h.jsonValue())
      if (s === 'over') return true
      await d.page.evaluate((lose) => { if (lose) { const m = document.querySelector('.tray-m:enabled') ?? [...document.querySelectorAll('.mv:enabled')].sort((x, y) => Number(/k-(guard|heal|setup|status)/.test(y.className)) - Number(/k-(guard|heal|setup|status)/.test(x.className)) || Number(!!x.querySelector('.good')) - Number(!!y.querySelector('.good')))[0]; m.click(); return } const t = document.querySelector('.tray-m:enabled'); if (t) { t.click(); return } const mv = [...document.querySelectorAll('.mv:enabled')].filter((x) => !/k-(guard|heal|setup|status)/.test(x.className)); (mv.find((x) => x.querySelector('.good')) ?? mv.find((x) => /k-heavy/.test(x.className)) ?? mv[0] ?? document.querySelector('.mv:enabled')).click() }, lose)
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
  await sent('trip', 1)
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
  await sent('trip', 2)
  const now = fold()
  assert.equal(did('trip').length, 2, 'it was sent')
  assert.deepEqual([now.league.index, now.league.slot, now.league.tries, now.trips.badges, now.trips.bank], [g.league.index, g.league.slot, g.league.tries, g.trips.badges, g.trips.bank])
  console.log('ok two devices, one challenge, one badge at most')
  // a loss: nothing about them has changed, the words say what to do about it, and the next try is at the same three
  const c = await device('reduce', { width: 375, height: 812 }, '18:00:00'), shot = (n) => (process.env.SHOT ? c.page.screenshot({ path: `${process.env.SHOT}/${n}.png` }) : null)
  // the three newest and smallest, so that it is lost
  await c.open(); const weak = [now.partner, ...now.queue, ...now.graduates].sort((x, y) => x.xp - y.xp).slice(0, 3).map((m) => m.uid); await c.page.evaluate((w) => localStorage.setItem('pokedex.squad.v1', JSON.stringify(w)), weak); await c.open(); const at = async () => (await c.page.locator('.gym-guard b').innerText()), levels = await at(), text = await c.page.locator('.gym-panel').innerText(); await shot('gym-before')
  assert.match(levels, /^Lv \d+( · \d+){1,2}$/); assert.ok(!/guard/i.test(text), text); assert.equal(await c.page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  await c.page.getByRole('button', { name: /^Challenge/ }).click(); await play(c, 99, true); await sent('trip', 3); const after = fold(), lost = after.trips.log.at(-1); await c.page.waitForTimeout(300); await shot('gym-lost')
  assert.equal(lost.how, 'lost', 'it was lost'); assert.match(await c.page.locator('.result').innerText(), /same team/i); assert.ok(!/weaker/i.test(await c.page.locator('.result').innerText()))
  assert.equal(after.trips.badges, now.trips.badges); assert.equal(after.league.level, now.league.level)
  await c.open(); assert.equal(await at(), levels); assert.match(await c.page.locator('.gym-panel').innerText(), /same team as last time/i); await shot('gym-after')
  await c.page.setViewportSize({ width: 320, height: 568 }); await c.page.waitForTimeout(300); await shot('gym-small'); assert.equal(await c.page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  console.log(`ok lost to ${levels}, and ${levels} again: ${lost.gym.down} of ${lost.gym.of} down`)
  assert.deepEqual([a.errors, b.errors, c.errors], [[], [], []])
})
