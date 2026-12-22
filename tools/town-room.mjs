// A morning, a town and a favour in a real browser, on two phones.   node tools/town-room.mjs      (made-up data, no network)
import assert from 'node:assert/strict'
import { withDevices } from './devices.mjs'
await withDevices('late', 'home', '.home24', async ({ device, did, sent, fold }) => {
  const a = await device('reduce'); await a.open(); await a.page.locator('.morning').waitFor(); const text = await a.page.locator('.morning').innerText(); assert.match(text, /Good morning/)
  await a.page.locator('.morning .big').click(); await a.page.locator('.morning').waitFor({ state: 'detached' }); await a.reload('.home24'); await a.page.waitForTimeout(500); assert.equal(await a.page.locator('.morning').count(), 0, 'told once')
  const night = fold().trips.night; assert.ok(night)
  await a.page.waitForTimeout(1200); const b = await device('reduce', { width: 320, height: 568 }, '16:00:00'); await b.open(); await b.page.waitForTimeout(800); assert.equal(await b.page.locator('.morning').count(), 0, 'and not again on the other phone')
  await a.open('dewfall').catch(() => {}); await a.page.locator('.town24').waitFor(); const f = fold().trips.towns.dewfall.now
  assert.equal(f.kind, 'visit'); await a.page.getByRole('button', { name: 'Go there' }).click(); await a.page.locator('.trail').waitFor()
  // two trips there, turned back from at once: the favour is done by the second
  for (let i = 0; i < 2; i++) { if (i) { await a.open('dewfall').catch(() => {}); await a.page.getByRole('button', { name: 'Go there' }).click() } await a.page.locator('.trail-panel .big, .trail .big').last().click(); await a.page.locator('.fight:not(.busy)').waitFor({ timeout: 20000 }); await a.page.locator('.act', { hasText: 'Leave' }).click(); await a.page.locator('.result').waitFor({ timeout: 20000 }); await sent('trip', i + 1) }
  const g = fold(); assert.equal(g.trips.towns.dewfall.done, 1); assert.equal(g.held.filter((h) => h.key === 'favour:dewfall:0').length, 1); assert.equal(did('trip').length, 2)
  await b.open('dewfall').catch(() => {}); await b.page.getByText('That is all I needed').waitFor({ timeout: 15000 })
  for (const room of ['Lab', 'Garden']) { await b.page.locator('.town-house', { hasText: room }).click(); await b.page.locator('.w-over').nth(1).waitFor(); await b.page.locator('.w-over').last().getByRole('button', { name: 'Back', exact: true }).click(); await b.page.waitForTimeout(200) }
  assert.deepEqual([...a.errors, ...b.errors], []); console.log(`ok a morning (${night.kind}) told once, a favour done by two trips and thanked once, and the houses open`)
})
