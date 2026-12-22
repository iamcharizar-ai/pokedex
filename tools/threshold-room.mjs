// The way into the journey, in real browsers against a made-up ledger of the old game: offered, chosen, the day finished as it was, and open the next
// morning on another device.   node tools/threshold-room.mjs
import assert from 'node:assert/strict'
import { addDays } from '../core/facts.ts'
import { withDevices } from './devices.mjs'

await withDevices('late', '', '.threshold', async ({ device, did, sent, fold, today }) => {
  const badges = (g) => g.moments.filter((m) => m.kind === 'gym').length, was = fold(true), a = await device('reduce'), b = await device('reduce', { width: 320, height: 568 }, '15:30:00')
  assert.equal(was.trips.on, false)
  await Promise.all([a.open(), b.open()])
  assert.equal(await a.page.locator('.home24').count(), 0, 'the old game until then')
  b.cut = true // the second phone goes offline here, still offering it
  await a.page.locator('button.threshold').click()
  await a.page.getByRole('button', { name: 'Not yet' }).click()
  assert.equal(did('journey').length, 0)
  assert.equal(await a.page.locator('.threshold').count(), 0, 'put away for this visit')
  await a.reload()
  await a.page.locator('button.threshold').click()
  await a.page.getByRole('button', { name: 'Begin tomorrow' }).evaluate((x) => { x.click(); x.click() })
  await sent('journey', 1)
  await a.page.waitForTimeout(500)
  assert.equal(did('journey').length, 1, 'one row, however often it was tapped')
  await a.page.getByText(/^The road opens/).waitFor({ timeout: 45000 })
  assert.equal(await a.page.locator('.home24').count(), 0, 'and not today')
  const same = fold()
  assert.deepEqual([same.league, same.wallet, same.inv, badges(same)], [was.league, was.wallet, was.inv, badges(was)])
  console.log('ok chosen once, and the day it was chosen is an old day')

  // the offline phone chooses too; its row arrives after, and changes nothing
  await b.page.locator('button.threshold').click()
  await b.page.getByRole('button', { name: 'Begin tomorrow' }).click()
  await b.page.getByText('Waiting for the ledger').waitFor()
  b.cut = false
  await b.reload()
  await sent('journey', 2)
  await b.page.getByText(/^The road opens/).waitFor({ timeout: 45000 })

  const c = await device('reduce', undefined, `${addDays(today, 1)}T09:00:00`)
  await c.page.goto((await a.page.url()).split('?')[0])
  await c.page.locator('.home24').waitFor({ timeout: 30000 })
  assert.equal(await c.page.locator('.threshold').count(), 0)
  console.log('ok a phone that chose offline moved nothing, and the world is open the next morning')
  assert.deepEqual([a.errors, b.errors, c.errors], [[], [], []])
}, 'off')
