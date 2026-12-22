// A search for a legend in a real browser: begun once, its fight written once, the wound the same everywhere, and given up only when asked twice.
//   node tools/quest-room.mjs      (made-up data, no network)
import assert from 'node:assert/strict'
import { withDevices } from './devices.mjs'
await withDevices('lair', 'map', '.maptab', async ({ device, did, sent, fold }) => {
  const a = await device(); await a.open()
  await a.page.locator('.map-quest').click(); await a.page.locator('.quest-panel .big').click()
  // two moves, then the app is closed; it comes back to the same fight, and leaving it is one try
  await a.page.locator('.mvs button').first().click({ timeout: 20000 }); await a.page.waitForTimeout(4500)
  await a.reload('.w-shell'); await a.page.locator('.o-battle').waitFor({ timeout: 20000 }); await a.page.waitForTimeout(1500)
  // whoever was sent may have fallen: then the next one goes in first
  if (await a.page.locator('.tray-m:not([disabled])').count()) { await a.page.locator('.tray-m:not([disabled])').first().click(); await a.page.waitForTimeout(3000) }
  await a.page.locator('.mv:not([disabled])').first().click({ timeout: 20000 }); await a.page.waitForTimeout(4500); if (await a.page.locator('.tray-m:not([disabled])').count()) { await a.page.locator('.tray-m:not([disabled])').first().click(); await a.page.waitForTimeout(3000) }
  await a.page.locator('.act', { hasText: 'Leave' }).click(); await a.page.locator('.result .big').click({ timeout: 20000 }); await sent('trip', 1)
  let q = fold().trips.quests.now; assert.equal(q.tries, 2); assert.equal(did('trip').length, 1); assert.ok(q.hp < fold(true).trips.quests.now.hp, 'the wound is kept')
  console.log(`ok a try interrupted, taken up and written once (${Math.round(q.hp * 100)}% left)`)
  const b = await device('reduce', undefined, '17:00:00'); await b.open()
  await b.page.locator('.map-quest').click(); await b.page.locator('.quest-drop').click(); await b.page.waitForTimeout(500); assert.equal(did('quest').length, 0, 'asked first')
  await b.page.locator('.quest-drop').evaluate((x) => { x.click(); x.click() }); await sent('quest', 1); await b.page.waitForTimeout(600); assert.equal(did('quest').length, 1)
  assert.equal(fold().trips.quests.now, null); assert.equal(fold().inv['blue-orb'], 1)
  await b.page.locator('.rumour button', { hasText: 'Blue Orb' }).first().evaluate((x) => x.click()); await b.page.locator('.rumour-go button').evaluate((x) => { x.click(); x.click() }); await sent('quest', 2); await b.page.waitForTimeout(600)
  q = fold().trips.quests; assert.equal(did('quest').length, 2); assert.equal(q.begun, 2); assert.equal(q.now.signs, 0); assert.equal(fold().inv['blue-orb'] ?? 0, 0)
  console.log('ok given up when asked twice, the key back once, and begun again from the start')
  assert.deepEqual([...a.errors, ...b.errors], [])
})
