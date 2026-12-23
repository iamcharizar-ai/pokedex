// A new adventure in real browsers, against a made-up ledger: begun on one phone, chosen again on another that was offline, played, and the old game looked
// at and gone back to.   node tools/adventure-room.mjs [1|2]
import assert from 'node:assert/strict'
import { sealed } from '../core/adventure.ts'
import { addDays } from '../core/facts.ts'
import { withDevices } from './devices.mjs'

const part = process.argv[2], goals = async (d, day) => { if (!d.page.url().startsWith('http')) await d.open('trainer'); await d.page.getByRole('tab', { name: 'Goals' }).click(); await d.page.getByRole('heading', { name: 'Adventures' }).waitFor(); void day }
const begin = async (d, who) => { await d.page.getByRole('button', { name: 'Begin a new one beside it' }).click(); void who; await d.page.getByRole('button', { name: 'Begin tomorrow' }).evaluate((x) => { x.click(); x.click() }) }
const all = (g) => [g.partner, ...g.queue, ...g.graduates]
const fight = async (p) => { await p.locator('.trail-panel .big, .trail .big').last().click(); await p.locator('.fight:not(.busy)').waitFor() }

if (part !== '2') await withDevices('late', 'trainer', '.me24', async ({ device, did, sent, fold, today }) => {
  const D1 = addDays(today, 1), was = fold(), a = await device('reduce'), b = await device('reduce', { width: 320, height: 568 }, '15:20:00')
  await Promise.all([goals(a), goals(b)]); b.cut = true
  await begin(a, 'Squirtle'); await sent('adventure', 1); await a.page.getByText(/^Opens /).waitFor({ timeout: 45000 }); assert.equal(did('adventure').length, 1, 'one row, however often it was tapped')
  const same = fold(); assert.deepEqual([same.league, same.wallet, same.inv, same.trips.bank, all(same).length], [was.league, was.wallet, was.inv, was.trips.bank, all(was).length], 'today is finished by the old game')
  // the other phone, offline, chooses somebody else: its row arrives after, and moves nothing
  await begin(b, 'Bulbasaur'); await b.page.getByText(/goes out when you are online/).waitFor(); b.cut = false; await b.reload(); await sent('adventure', 2)
  await b.page.getByRole('tab', { name: 'Goals' }).click(); await b.page.locator('.saves24 li', { hasText: 'A new adventure' }).waitFor({ timeout: 45000 }); assert.equal(await b.page.locator('.saves24 li').count(), 2)
  const rest = fold();
  console.log('ok chosen once; a phone that chose offline agrees with the first')
  const c = await device('reduce', { width: 375, height: 667 }, `${D1}T15:00:00`); await c.open('home').catch(() => {}); await c.page.locator('.home24').waitFor({ timeout: 30000 })
  // the Professor first; skipping him still asks who, and says the rest
  await c.page.locator('.sy-skip').click(); await c.page.locator('.sy-pick button', { hasText: 'Squirtle' }).click(); await c.page.locator('.sy-skip').click(); await c.page.locator('.sy-box.sy-gift').click(); await sent('save', 2)
  assert.match(await c.page.locator('.st-partner').getAttribute('aria-label') ?? await c.page.locator('.st-partner').innerText(), /Squirtle/); const day1 = fold(false, D1); assert.equal(all(day1).length, 1); assert.equal(day1.wallet.coins, 0)
  await c.page.getByText(/Explore .* instead/).click(); await fight(c.page); await c.page.locator('.act', { hasText: 'Leave' }).click(); await c.page.locator('.result').waitFor(); await sent('save', 3)
  await c.page.waitForTimeout(400); const g = fold(false, D1); assert.equal(g.trips.n, 1); assert.equal(g.trips.bank, day1.trips.bank - 1); assert.deepEqual(fold(false, D1, 'first'), rest, 'the old game did not feel it')
  assert.equal(did('trip').length, 0, 'an app from before adventures sees no trip'); const keys = await c.page.evaluate(() => Object.keys(localStorage)); assert.ok(keys.some((k) => k.includes('@')), 'this device remembers it apart')
  assert.deepEqual([a.errors, b.errors, c.errors], [[], [], []]); console.log('ok day one: Squirtle, nothing owed, one trip, and the old game untouched')
})
if (part !== '1') await withDevices('late', 'trainer', '.me24', async ({ device, rows, sent, fold, today }) => {
  const D = (n) => addDays(today, n), at = `${today}T16:00:00.000Z`, was = fold(); rows.push({ id: 'chosen', device: 'fixture', at, inserted_at: at, day: today, type: 'item_use', payload: { uid: '', what: 'adventure', to: 'new', prev: 'first', item: 'bulbasaur', tz: 0, n: 'new' } })
  { const o = sealed('new', 'item_use', { uid: '', n: 'o', what: 'story', item: 'oak-start', to: '0' }), when = `${D(1)}T04:00:00.000Z`; rows.push({ id: 'oak', device: 'fixture', at: when, inserted_at: when, day: D(1), type: o.type, payload: o.payload }) }
  const a = await device('reduce', { width: 375, height: 667 }, `${D(2)}T15:00:00`); await a.open('forge').catch(() => {}); await a.page.locator('#shut-h').waitFor({ timeout: 30000 }); assert.match(await a.page.locator('.threshold-ask').innerText(), /first shard/)
  await a.open('trainer'); await goals(a); await a.page.getByRole('button', { name: 'Look at it' }).click(); await a.page.getByText(/^As you left it on/).waitFor({ timeout: 15000 })
  const tab = (t) => a.page.locator('.w-nav button', { hasText: t }).click(); await tab('Party'); await a.page.locator('.pm-1').waitFor(); assert.ok(all(was).length > 6)
  await tab('Map'); await a.page.getByRole('button', { name: /Set out|No trips/ }).click({ timeout: 4000 }).catch(() => {}); assert.equal(await a.page.locator('.trail').count(), 0, 'nobody goes out in it')
  const n = rows.length; await a.page.waitForTimeout(500); assert.equal(rows.length, n, 'looking writes nothing')
  await a.page.locator('.threshold').getByRole('button', { name: 'Back' }).click(); await a.page.locator('.threshold').waitFor({ state: 'detached' })
  await a.open('trainer'); await goals(a); await a.page.getByRole('button', { name: 'Go back tomorrow' }).click(); await sent('adventure', 1); await a.page.getByRole('button', { name: 'Stay in this one instead' }).waitFor({ timeout: 45000 })
  const b = await device('reduce', undefined, `${D(3)}T15:00:00`); await b.open('trainer'); await goals(b); await b.page.getByText('The one with Bulbasaur').waitFor(); const g = fold(false, D(3)); assert.equal(g.days.length, was.days.length + 1); assert.ok(all(was).every((m) => all(g).some((x) => x.uid === m.uid)))
  assert.deepEqual([a.errors, b.errors], [[], []]); console.log('ok the old game looked at, nothing written, and gone back to with everybody in it')
})
