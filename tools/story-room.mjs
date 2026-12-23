// The story in a real browser, on a small phone and a big screen: the Professor's morning, who you stay with, people waiting, a road walked and a place looked at.
//   node tools/story-room.mjs [1|2|3] [folder for pictures]      (made-up data, no network)
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { addDays } from '../core/facts.ts'
import { sealed } from '../core/adventure.ts'
import { withDevices } from './devices.mjs'
const part = process.argv[2], to = process.argv[3]
const shot = async (d, name) => { if (to) { fs.mkdirSync(to, { recursive: true }); await d.page.waitForTimeout(350); await d.page.screenshot({ path: `${to}/${name}.png` }) } }
/** A new adventure that opened this morning, begun with Charmander until somebody else is stayed with. */
const world = (rows, today) => { const at = `${today}T16:00:00.000Z`; rows.push({ id: 'chosen', device: 'fixture', at, inserted_at: at, day: today, type: 'item_use', payload: { uid: '', what: 'adventure', to: 'new', prev: 'first', item: 'charmander', id: 'a', n: 'a', tz: 0 } }); return addDays(today, 1) }
/** The owner's pictures, on the PC that has them: only to look at; nothing here depends on them. */
const pack = new URL('../../my-story-pictures.json', import.meta.url), withPictures = (d) => (fs.existsSync(pack) ? d.ctx.addInitScript((x) => localStorage.setItem('pokedex.pictures.v1', JSON.stringify(x)), JSON.parse(fs.readFileSync(pack, 'utf8')).pictures) : null)
/** Tap on through until `sel` is there. */
const tapTo = async (p, sel, max = 160) => { for (let i = 0; i < max; i++) { if (await p.locator(sel).count()) return; if (await p.locator('.sy-box.sy-asks').count()) await p.locator('.sy-box.sy-asks button').first().click(); else if (await p.locator('.sy-top').count()) await p.locator('.sy-top').click({ position: { x: 20, y: 200 } }); await p.clock.runFor(60) } throw new Error(`never came to ${sel}`) }

if (!part || part === '1') await withDevices('late', 'home', '.home24', async ({ device, rows, today, did, sent, fold }) => {
  const D1 = world(rows, today), a = await device('reduce', { width: 375, height: 667 }, `${D1}T09:00:00`)
  await a.open(); await a.page.locator('.talk24').waitFor(); assert.equal(await a.page.locator('.morning').count(), 0, 'the Professor first'); assert.equal(await a.page.locator('.sy-later').count(), 0, 'it cannot be put off'); await shot(a, '1-begin')
  for (let i = 0; i < 9; i++) await a.page.locator('.sy-top').click({ position: { x: 20, y: 200 } }); await shot(a, '2-oak')
  await tapTo(a.page, '.sy-pick'); await shot(a, '3-pick'); assert.equal(await a.page.locator('.sy-pick button').count(), 3); assert.equal(did('save').length, 0, 'nothing is written before the end')
  await a.page.locator('.sy-pick button', { hasText: 'Squirtle' }).click(); await a.page.clock.runFor(100); await shot(a, '4-found'); await tapTo(a.page, '.sy-box.sy-gift'); await shot(a, '5-gift'); await a.page.locator('.sy-box.sy-gift').click(); await a.page.locator('.talk24').waitFor({ state: 'detached' })
  await sent('save', 2); const g = fold(false, D1); assert.equal(g.partner.form, 'squirtle'); assert.ok('oak-start' in g.story.done); assert.equal(g.inv['great-ball'], 2)
  await a.page.locator('.morning .big').click({ timeout: 4000 }).catch(() => {}); await shot(a, '6-camp'); await a.reload('.home24'); await a.page.waitForTimeout(400); assert.equal(await a.page.locator('.talk24').count(), 0, 'once')
  // another phone that skips: it is still asked who
  assert.deepEqual(a.errors, []); console.log('ok the Professor comes first, Squirtle is stayed with, and it is told once')
})
if (!part || part === '2') await withDevices('late', 'home', '.home24', async ({ device, rows, today, sent, fold }) => {
  const D1 = world(rows, today), D = (n) => addDays(today, n); let k = 0
  const add = (type, payload, day, hh) => { const s = sealed('a', type, { uid: '', n: `s${++k}`, ...payload }), at = `${day}T${hh}:00.000Z`; rows.push({ id: `s${k}`, device: 'fixture', at, inserted_at: at, day, type: s.type, payload: s.payload }) }
  const { SCENES } = await import('../src/story/index.ts')
  add('item_use', { what: 'starter', item: 'bulbasaur' }, D1, '03:00'); add('item_use', { what: 'story', item: 'oak-start', to: '0' }, D1, '03:01')
  const a = await device('reduce', { width: 320, height: 568 }, `${D(2)}T20:30:00`); await a.open(); await a.page.locator('.morning .big').click({ timeout: 5000 }).catch(() => {}); await a.page.locator('.w-nav button', { hasText: 'Map' }).click(); await a.page.locator('.maptab').waitFor(); await a.page.getByRole('button', { name: 'Look around' }).click(); await a.page.locator('.look-spot').first().waitFor()
  await a.page.locator('.look-spot').nth(1).click(); assert.match(await a.page.locator('.look24 .sy-box').innerText(), /lamp reflected/, 'the well, by night'); await shot(a, 'look'); await a.page.locator('.look24 .w-back').click(); await shot(a, 'map')
  // everything told already: the list, and every scene in it opens again and is written nowhere
  for (const c of SCENES) if (c.id !== 'oak-start') add('item_use', { what: 'story', item: c.id, to: c.id === 'twins-5' ? '1' : '0,0' }, D(2), '04:00')
  const b = await device('reduce', { width: 1280, height: 800 }, `${D(2)}T20:40:00`); await withPictures(b); await b.open('story'); await b.page.locator('.threads').waitFor(); await b.page.getByText('What has happened').waitFor(); await shot(b, 'threads')
  const n = rows.length; for (const [name, pic] of [['After closing', 'wyn'], ['The storm', 'storm'], ['What the slide uncovered', 'mine'], ['The ampersand', 'maproom'], ['An hour ahead', 'juno'], ['Louder', 'dal'], ['The painted deck', 'sable'], ['The right sand', 'isa'], ['The grey coat', 'hush']]) { await b.page.locator('.threads button', { hasText: name }).first().click(); await b.page.locator('.talk24').waitFor(); for (let i = 0; i < 4; i++) await b.page.locator('.sy-top').click({ position: { x: 20, y: 200 } }); await b.page.clock.runFor(3000); await shot(b, `wide-${pic}`); await b.page.locator('.sy-later').click(); await b.page.locator('.talk24').waitFor({ state: 'detached' }) }
  assert.equal(rows.length, n, 'seeing one again writes nothing'); assert.equal(fold(false, D(2)).partner.form, 'bulbasaur')
  assert.deepEqual([a.errors, b.errors], [[], []]); void sent; console.log('ok a place looked at by night, and the story so far told again without a word written')
})
// a week and a bit in: a town with people in it, a leader who says why, a road walked, a stall thrown at
if (!part || part === '3') { const { newcomer } = await import('./newcomer.mjs'), { roadTo } = await import('../src/story/first.ts'), N = newcomer({ n: 7, starter: 'squirtle', roam: true }), last = N.days.at(-1), g = last.game
  await withDevices('late', 'home', '.home24', async ({ device, rows }) => {
    rows.push(...N.rows.filter((r) => !r.id.startsWith('past-'))); let k = 0
    const told = (id, said = '0') => { const s = sealed(N.id, 'item_use', { uid: '', n: `s${++k}`, what: 'story', item: id, to: said }), at = `${addDays(N.eve, 2)}T04:00:${String(k).padStart(2, '0')}.000Z`; rows.push({ id: `s${k}`, device: 'fixture', at, inserted_at: at, day: addDays(N.eve, 2), type: s.type, payload: s.payload }) }
    for (const id of ['oak-start', 'pim-1', 'twins-1', 'twins-2', 'dal-1', 'dal-2', 'twins-3', 'twins-4', 'twins-5', 'twins-6']) told(id, id === 'twins-6' ? '' : '0')
    const a = await device('reduce', { width: 375, height: 667 }, `${last.day}T22:30:00`), p = a.page, go = (x) => p.goto(new URL(`/?go=${x}`, p.url()).href)
    await withPictures(a); await a.open(); await p.getByRole('button', { name: 'Go on' }).click({ timeout: 4000 }).catch(() => {}); await p.locator('.morning .big').click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(900); await shot(a, 'x-camp'); await p.setViewportSize({ width: 320, height: 568 }); await shot(a, 'x-camp320'); await p.setViewportSize({ width: 375, height: 667 })
    // a leader says why, once
    await go('gym'); await p.locator('.gym24 .talk24').waitFor({ timeout: 15000 }); await shot(a, 'x-meet'); await tapTo(p, '.gym24:not(:has(.talk24))'); await shot(a, 'x-gym'); await p.waitForTimeout(1200); await go('gym'); await p.locator('.gym24').waitFor(); await p.waitForTimeout(900);  assert.equal(await p.locator('.talk24').count(), 0, 'told once')
    // the street, and whoever is in it
    await go('dewfall'); await p.locator('.town-guest').first().waitFor({ timeout: 15000 }); await shot(a, 'x-town'); const n = rows.length
    await p.locator('.town-stall').click(); await p.locator('.stall24').waitFor(); await shot(a, 'x-stall'); for (let i = 0; i < 3; i++) { await p.waitForTimeout(260); await p.getByRole('button', { name: /Throw/ }).click({ timeout: 800 }).catch(() => {}) } await p.getByRole('button', { name: /Again/ }).waitFor(); await shot(a, 'x-stall2'); assert.equal(rows.length, n, 'a game at the fair is nobody’s business'); await p.getByRole('button', { name: 'Leave' }).click(); await p.locator('.stall24').waitFor({ state: 'detached' })
    await p.locator('.town-guest').first().click(); await p.locator('.talk24').waitFor(); await shot(a, 'x-guest'); await p.locator('.sy-later').click(); await p.locator('.talk24').waitFor({ state: 'detached' }); assert.equal(rows.length, n, 'later is later')
    // the farthest place there is a road to, walked to, stage by stage, for nothing
    const far = g.trips.open.map((b) => [b, roadTo('meadow', b, g.trips.open)?.length ?? 0]).sort((x, y) => y[1] - x[1])[0]; assert.ok(far[1] > 2); const { ROUTES } = await import('../core/trips.ts')
    await go('map'); await p.locator('.maptab').waitFor(); await p.locator('.pin', { hasText: ROUTES[far[0]].name }).evaluate((x) => x.click()); await shot(a, 'x-map'); await p.locator('.map-more button').first().click(); await p.locator('.roadway24').waitFor(); await shot(a, 'x-road'); for (let i = 1; i < far[1]; i++) await p.locator('.roadway24').click(); await p.locator('.roadway24').waitFor({ state: 'detached' })
    assert.equal(await p.getByRole('button', { name: 'Look around' }).count(), 1, 'you are there'); assert.equal(rows.length, n, 'and walking costs nothing')
    await go('story'); await p.locator('.threads button', { hasText: 'After closing' }).click(); await tapTo(p, '.sy-hearts'); await shot(a, 'x-night'); await tapTo(p, '.sy-pic[src*="house-dawn"]'); await shot(a, 'x-dawn')
    assert.deepEqual(a.errors, []); console.log(`ok a town, a stall, a leader with a reason, and ${far[1] - 1} roads on foot to ${ROUTES[far[0]].name}`)
  }) }
