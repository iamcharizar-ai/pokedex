// The nursery, the garden, the picnic, the Mart, today's move and the journal, in a real browser: each tap is written once, holds through a reload and on a
// second device, and watching something again pays nothing.      node tools/homes-room.mjs [1|2]      (made-up data, no network)
import assert from 'node:assert/strict'
import { withDevices } from './devices.mjs'
const twice = (l) => l.evaluate((x) => { x.click(); x.click() })
const part = process.argv[2]
if (part !== '2') await withDevices('late', 'garden', '.gard24', async ({ device, did, sent, rows, fold }) => {
  const a = await device(), once = async (w, n = 1) => { await sent(w, n); await a.page.waitForTimeout(700); assert.equal(did(w).length, n, w) }
  await a.open()
  // the garden: one harvest a day, whatever is tapped after it
  await a.page.getByRole('tab', { name: /Garden/ }).click(); const before = fold(true).inv
  await a.page.locator('.bed-1').click(); const id = (await a.page.locator('.bed-1').getAttribute('aria-label')).split(':')[0]
  await twice(a.page.getByRole('button', { name: /^Pick one/ })); await a.page.getByRole('button', { name: 'Picked today', exact: true }).waitFor(); await once('harvest')
  await a.reload('.gard24'); await a.page.getByRole('tab', { name: /Garden/ }).click(); await a.page.getByRole('button', { name: 'Picked today', exact: true }).waitFor()
  await a.page.locator('.bed-2').click(); assert.equal(await a.page.getByRole('button', { name: 'Picked today', exact: true }).isDisabled(), true, 'a bed can be looked at, not picked again')
  const got = did('harvest')[0].payload.to; assert.equal((fold().inv[got] ?? 0) - (before[got] ?? 0), 1, id)
  // the picnic
  await a.page.getByRole('tab', { name: /Picnic/ }).click(); await twice(a.page.getByRole('button', { name: /^Eat with/ })); await a.page.locator('.gard-done').waitFor(); await once('picnic')
  const b = await device('reduce', { width: 320, height: 568 }, '16:00:00'); await b.open(); await b.page.getByRole('button', { name: 'Picked today', exact: true }).waitFor(); await b.page.getByRole('tab', { name: /Picnic/ }).click(); await b.page.locator('.gard-done').waitFor()
  console.log('ok one harvest and one picnic a day, on both devices')
  // an egg goes in the nest once, and out of the Bag
  await a.open('nursery').catch(() => undefined); await a.page.locator('.nurs-pick button').first().waitFor(); await a.page.locator('.nurs-pick button').first().evaluate((x) => { x.click(); x.click() }); await a.page.locator('.nurs-bar').waitFor(); await once('warm')
  const n = rows.length; await a.page.locator('.nurs-born button').first().click(); await a.page.locator('.hatch24').waitFor(); await a.page.locator('.hatch24').click(); await a.page.getByRole('button', { name: 'Say hello', exact: true }).click(); assert.equal(await a.page.locator('.hatch24').count(), 0)
  await a.page.waitForTimeout(700); assert.equal(rows.length, n, 'seeing it again writes nothing'); console.log('ok an egg in the nest once; a hatch watched again writes nothing')
}, null, 'run')
if (part !== '1') await withDevices('kit', 'mart', '.w-shell', async ({ device, did, sent, rows, fold }) => {
  const a = await device(); await a.open(); const was = fold(true), page = a.page
  await page.locator('.goods button', { hasText: '150' }).first().click(); await page.getByRole('button', { name: /^Buy · / }).click(); await sent('buy', 1)
  await page.getByRole('button', { name: 'Buy 5', exact: true }).click(); await sent('buy', 6); const now = fold(); assert.equal(was.wallet.coins - now.wallet.coins, 900); assert.equal(now.inv['great-ball'] - (was.inv['great-ball'] ?? 0), 6)
  assert.equal(await page.locator('.goods .got').first().getAttribute('aria-label').then((x) => /yours already/.test(x)), true); await page.locator('.goods .got').first().click(); assert.equal(await page.getByRole('button', { name: 'Yours already', exact: true }).isDisabled(), true)
  console.log('ok six balls for six prices, and what is yours is not sold twice')
  await a.page.goto(page.url().replace('go=mart', 'go=day')); await page.locator('.move24').waitFor()
  if (await page.locator('.moves3 button:not([disabled])').count()) { await page.locator('.moves3 button:not([disabled])').first().click(); await twice(page.locator('.move24 .big')); await sent('technique', 1); await page.waitForTimeout(700); assert.equal(did('technique').length, 1); assert.equal(await page.locator('.move24 .big').count(), 0); console.log('ok one move a day') }
  await page.goto(page.url().replace('go=day', 'go=trainer')); await page.getByRole('tab', { name: 'Journal' }).click(); await page.locator('.journal24 section').first().waitFor(); await page.getByRole('searchbox').fill('evolved'); const n = rows.length
  await page.locator('.j-again').first().click(); await page.locator('.evolve24').waitFor(); await page.locator('.evolve24').click(); await page.locator('.evolve24 .big').click(); assert.equal(await page.locator('.evolve24').count(), 0); await page.waitForTimeout(700); assert.equal(rows.length, n)
  assert.deepEqual(a.errors, []); console.log('ok an evolution found in the journal and watched again, writing nothing')
})
