// The cloth at the camp in a real browser: each thing is taken once however it is tapped, a choice is one of two, a second phone agrees, and the cloth is
// folded when nothing is left.      node tools/collect-room.mjs      (made-up data, no network)
import assert from 'node:assert/strict'
import { withDevices } from './devices.mjs'
await withDevices('forge', 'collect', '.gifts24', async ({ device, did, sent, fold }) => {
  const a = await device(), p = a.page, was = fold(true); await a.open(); await p.locator('.gift-all li').first().waitFor()
  const pairs = was.held.filter((h) => h.choice), plain = was.held.filter((h) => !h.choice); assert.ok(pairs.length > 0 && plain.length > 1, 'something of each to take')
  assert.equal(await p.locator('.gift-pair').count(), pairs.length)
  // two taps on one side, and one on the other in the same breath: one of the two is yours
  await p.locator('.gift-pair').first().evaluate((x) => { const [l, r] = x.querySelectorAll('button'); l.click(); l.click(); r.click() }); await sent('claim', 1); await p.waitForTimeout(800)
  const first = did('claim'); assert.equal(new Set(first.map((r) => r.payload.to)).size, 1); assert.equal(fold().held.filter((h) => h.choice).length, pairs.length - 1)
  const one = pairs.find((h) => h.key === first[0].payload.to).choice[Number(first[0].payload.item)], got = fold(); assert.equal(got.wallet.coins - was.wallet.coins, one.coins); assert.equal(got.wallet.gems - was.wallet.gems, one.gems)
  console.log('ok one of two, whatever is tapped')
  for (let i = 1; i < pairs.length; i++) { await p.locator('.gift-pair button').first().click(); await p.waitForTimeout(300) }
  await p.locator('.gifts-do .big').evaluate((x) => { x.click(); x.click() }); await p.locator('.gifts24').waitFor({ state: 'detached' }); await p.waitForTimeout(800)
  const now = fold(); assert.equal(now.held.length, 0); const pay = (k) => plain.reduce((n, h) => n + h[k], 0); assert.ok(now.wallet.coins - got.wallet.coins >= pay('coins'), 'all of it paid'); console.log('ok all of it at once, and the cloth is folded')
  const b = await device('reduce', { width: 320, height: 568 }, '16:00:00'); await b.open(); await b.page.getByText('Nothing here yet').waitFor(); assert.equal(await b.page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  await b.page.getByRole('button', { name: 'Back to camp' }).click(); await b.page.locator('.gifts24').waitFor({ state: 'detached' }); assert.deepEqual([...a.errors, ...b.errors], []); console.log('ok nothing left on a second phone')
})
