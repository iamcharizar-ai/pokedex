// Things to hold, teams, stones and treats, in a real browser: written once however often tapped, kept through a reload, the same on a second device.
//   node tools/kit-room.mjs      (made-up data, no network)
import assert from 'node:assert/strict'
import { withDevices } from './devices.mjs'
await withDevices('kit', 'party', '.partytab', async ({ device, did, sent }) => {
  const more = (w) => did(w).length
  const a = await device(); await a.open()
  // a belt on the second of the party, by a double tap
  await a.page.locator('.pm-1').click(); await a.page.locator('.hold24').click()
  await a.page.locator('.gear-list button', { hasText: 'Expert Belt' }).evaluate((x) => { x.click(); x.click() })
  await a.page.locator('.hold24 b', { hasText: 'Expert Belt' }).waitFor()
  await sent('equip', 1); await a.page.waitForTimeout(700); assert.equal(more('equip'), 1, 'one belt, one row')
  await a.page.locator('.mon24 .w-back').click()
  // a team, saved and kept
  await a.page.locator('.team-new').click(); await a.page.locator('.team-edit input').fill('Rain'); await a.page.getByRole('button', { name: 'Save', exact: true }).evaluate((x) => { x.click(); x.click() })
  await a.page.locator('.teams24 li b', { hasText: 'Rain' }).waitFor(); await sent('preset', 1); await a.page.waitForTimeout(700); assert.equal(more('preset'), 1)
  await a.reload(); await a.page.locator('.teams24 li b', { hasText: 'Rain' }).waitFor()
  console.log('ok a belt and a team, each written once and there after a reload')
  // another device sees both, and moves the belt: it leaves the first holder
  const b = await device('reduce', undefined, '16:00:00'); await b.open()
  await b.page.locator('.teams24 li b', { hasText: 'Rain' }).waitFor(); await b.page.locator('.pm-2').click(); await b.page.locator('.hold24').click()
  const belt = b.page.locator('.gear-list li', { hasText: 'Expert Belt' }); assert.match(await belt.innerText(), /With /); await belt.locator('button').click(); await b.page.locator('.hold24 b', { hasText: 'Expert Belt' }).waitFor()
  await b.page.locator('.mon24 .w-back').click(); await b.page.locator('.pm-1').click(); await b.page.locator('.hold24 b', { hasText: 'Holds nothing' }).waitFor()
  await b.page.locator('.mon24 .w-back').click()
  console.log('ok one belt between two devices')
  // a stone: asked twice, used once, and the app closed in the middle of the show
  await a.page.locator('.box-only button', { hasText: 'Can evolve' }).click(); await a.page.locator('.bxcell').first().click(); await a.page.getByRole('tab', { name: 'Growth' }).click()
  await a.page.locator('.use24', { hasText: 'Stone' }).first().click(); await a.page.waitForTimeout(300); assert.equal(more('evolve'), 0, 'the first tap only asks')
  await a.page.locator('.use24.sure').evaluate((x) => { x.click(); x.click() }); await a.page.locator('.evolve24').waitFor(); await sent('evolve', 1); await a.page.waitForTimeout(700); assert.equal(more('evolve'), 1)
  await a.reload(); await a.page.locator('.partytab').waitFor(); await a.page.waitForTimeout(800); assert.equal(more('evolve'), 1); assert.equal(await a.page.locator('.evolve24').count(), 0)
  console.log('ok a stone used once, though the app was closed in the middle')
  // holding a berry feeds, letting go stops
  await a.page.locator('.pm-3').click(); const berry = a.page.locator('.berries button').first(); await berry.scrollIntoViewIfNeeded(); await berry.dispatchEvent('pointerdown', { pointerId: 1 }); await a.page.waitForTimeout(1500); await berry.dispatchEvent('pointerup', { pointerId: 1 }); await a.page.waitForTimeout(1500)
  const fed = more('feed'); assert.ok(fed >= 2, `fed ${fed}`); await a.page.waitForTimeout(900); assert.equal(more('feed'), fed)
  console.log(`ok held down, it ate ${fed}; let go, it stopped`)
})
