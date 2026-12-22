// Mega Evolution and the last turn of a raid, with the app closed at the worst moment of each.
//   node tools/mega-room.mjs [1|2]      (made-up data, no network)
import assert from 'node:assert/strict'
import { withDevices } from './devices.mjs'
const kept = (d) => d.page.evaluate(() => JSON.parse(localStorage.getItem('pokedex.trip.v1')))
const ready = (d) => d.page.waitForFunction(() => document.querySelector('.result') || document.querySelector('.tray-m:not([disabled])') || document.querySelector('.fight:not(.busy) .mv:not([disabled])'), null, { timeout: 25000 })
const part1 = () => withDevices('mega', 'gym', '.gym-panel', async ({ device }) => {
  const a = await device('no-preference'); await a.open()
  await a.page.locator('.gym-panel .big').click(); await a.page.locator('.a-mega:not([disabled])').waitFor()
  await a.page.locator('.a-mega').click(); await a.page.locator('.mega-which button').nth(1).click()
  assert.match(await a.page.locator('.mega-say').innerText(), /Mega Charizard Y/)
  await a.page.locator('.mvs .mv').first().evaluate((x) => { x.click(); x.click() })
  await a.page.waitForTimeout(300)
  assert.deepEqual((await kept(a)).acts, ['g0.1'], 'one choice, kept before anything moved')
  await a.reload('.fight'); await ready(a)
  assert.equal(await a.page.locator('.st-mega').count(), 1, 'still a Mega after the reload'); assert.equal(await a.page.locator('.a-mega').count(), 0, 'and the stone is used')
  const sheet = a.page.locator('.f-me .pose-loop')
  await sheet.waitFor()
  assert.match(await sheet.getAttribute('src'), /charizard-megay-back\.png/)
  assert.equal(await sheet.evaluate(el=>getComputedStyle(el).animationName), 'wingbeat24')
  await a.page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await sheet.evaluate(el=>getComputedStyle(el).animationName), 'none')
  assert.deepEqual(a.errors, []); console.log('ok a Mega chosen, closed in the middle of the change, and it is one when you come back')
})
const part2 = () => withDevices('mega', 'boss', '.den24', async ({ device, did, sent, fold }) => {
  const a = await device('reduce'); await a.open(); await a.page.locator('.den-panel .big').click(); await ready(a)
  let cut = false
  for (let i = 0; i < 40 && !cut; i++) {
    await ready(a); assert.equal(await a.page.locator('.result').count(), 0, 'the result showed before the reload could happen')
    const tray = a.page.locator('.tray-m:not([disabled])'), k = i % 4
    const moves = a.page.locator('.mv:not([disabled])')
    await (await tray.count() ? tray.first() : moves.nth(Math.min(k === 3 ? 0 : 1, (await moves.count()) - 1))).evaluate((x) => x.click())
    await a.page.waitForTimeout(60)
    if ((await kept(a)) === null) { assert.equal(await a.page.locator('.result').count(), 0, 'still playing the last turn'); await a.reload('.den24'); cut = true }
  }
  assert.ok(cut, 'it never ended'); await sent('trip', 1); await a.page.waitForTimeout(800)
  assert.equal(did('trip').length, 1); assert.equal(await a.page.locator('.fight').count(), 0, 'no fight is taken up again')
  const log = fold().trips.log.filter((l) => l.raid); assert.equal(log.length, 1); assert.deepEqual(a.errors, [])
  console.log(`ok the raid's last turn was written before it was played: closed at once, one fight, ${log[0].how}`)
})
for (const [n, part] of [['1', part1], ['2', part2]]) if (!process.argv[2] || process.argv[2] === n) await part()
