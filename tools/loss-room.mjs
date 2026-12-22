// Fights that are not won, in real browsers on made-up data: trainers, a legend and a leader, begun now or before this rule; what a closed region says; and
// the same game in Life OS.   node tools/loss-room.mjs [fights|regions [0-3]|apps]      SHOT=<folder> keeps pictures
import assert from 'node:assert/strict'
import { withDevices } from './devices.mjs'
import { begin, expected, step } from '../core/battle.ts'
import { gymFoes, gymNumber, readGymNumber } from '../core/gymfight.ts'
import { LEAGUES, lineup } from '../core/gyms.ts'
import { lairNumber } from '../core/quests.ts'
import { leadsOf, setupOf, xpWon } from '../core/trips.ts'
import { gymTrip, tripTo } from '../src/world/outing.ts'
import { fixture } from '../src/lib/fixtures.ts'
import { read } from '../src/lib/ingest.ts'
import { buildFacts } from '../core/facts.ts'
import { foldGame } from '../core/fold.ts'
const only = process.argv[2], all = (g) => [g.partner, ...g.queue, ...g.graduates], ok = (s) => console.log('ok', s)
const shot = (d, n) => (process.env.SHOT ? d.page.screenshot({ path: `${process.env.SHOT}/${n}.png` }) : null)
const ready = (p) => p.waitForFunction(() => document.querySelector('.result') || document.querySelector('.tray-m:not([disabled])') || document.querySelector('.fight:not(.busy) .mv:not([disabled])'), null, { timeout: 25000 })
const wide = (p) => p.evaluate(() => document.documentElement.scrollWidth > innerWidth)
const xpShown = async (p) => (await p.locator('.result .gains li > em').allInnerTexts()).map((t) => (/^\+(\d+) XP$/.exec(t) ? Number(RegExp.$1) : t))
const move = async (d) => { await ready(d.page); const tray = d.page.locator('.tray-m:not([disabled])'); await ((await tray.count()) ? tray.first() : d.page.locator('.mv:not([disabled])').first()).evaluate((x) => x.click()); await ready(d.page) }
const leave = async (d) => { await ready(d.page); if (await d.page.locator('.tray-m:not([disabled])').count()) await move(d); await d.page.locator('.act', { hasText: 'Leave' }).click(); await d.page.locator('.result').waitFor({ timeout: 20000 }) }
const words = async (d) => (await d.page.locator('.result .result-l').innerText()).trim()
const trainerAt = (g) => { for (const place of g.trips.open) { const l = leadsOf(place, g.trips.n, { regions: g.regions, badges: g.trips.badges, own: (x) => Boolean(g.dex[x]?.own), best: g.trips.best }), way = l.findIndex((x) => x.kind === 'trainer'); if (way >= 0) return { place, way, lead: l[way] } } return null }

if (!only || only === 'fights') await withDevices('lair', 'map', '.maptab', async ({ device, did, sent, fold }) => {
  let hour = 15, n = 0; const errors = []
  const phone = async (small) => { const d = await device('reduce', small ? { width: 320, height: 568 } : undefined, `${hour++}:00:00`); errors.push(d.errors); return d }
  /** The last fight written: its record, what the game made of it, and what each who went got. */
  const last = async (was) => { await sent('trip', ++n); const now = fold(), t = JSON.parse(did('trip').at(-1).payload.to), log = now.trips.log.at(-1); assert.equal(log.n, t.n); return { t, log, now, got: t.squad.map((e) => all(now).find((m) => m.uid === e.uid).xp - all(was).find((m) => m.uid === e.uid).xp) } }
  /** A phone with a fight on it left half way, kept there by the app as it was. */
  const pending = async (t, small) => { const d = await phone(small); await d.open(); await d.page.evaluate((x) => localStorage.setItem('pokedex.trip.v1', x), JSON.stringify(t)); await d.reload('.fight'); return d }
  const same = async (d, r) => { const shown = await xpShown(d.page); shown.forEach((x, i) => { if (typeof x === 'number') assert.equal(x, r.got[i], 'the screen shows what the game gave') }); assert.equal(await wide(d.page), false)
    const over = await d.page.evaluate(() => { const l = document.querySelector('.result .result-l'); return Math.round(l.getBoundingClientRect().height / parseFloat(getComputedStyle(l).lineHeight)) }); assert.ok(over <= 2, `${over} lines: more would lie over the picture on a small phone`) }

  let was = fold(true), a = await phone(), small = all(was).sort((x, y) => x.xp - y.xp).slice(0, 3).map((m) => m.uid)
  await a.open(); await a.page.evaluate((w) => localStorage.setItem('pokedex.squad.v1', JSON.stringify(w)), small); await a.open()
  await a.page.getByRole('button', { name: 'Set out' }).click(); await a.page.locator('button[aria-label$=", a trainer"]').click(); await a.page.locator('.trail-panel .big').click(); await a.page.locator('.fight').waitFor()
  await move(a); if (!(await a.page.locator('.result').count())) await leave(a)
  let r = await last(was); assert.equal(r.t.fair, true); assert.equal(r.log.how, 'left'); assert.equal(r.log.xp, 0); assert.deepEqual(r.got, [0, 0, 0]); await same(a, r); assert.match(await words(a), /^No XP for leaving: they learn from a fight seen through\.$/); await shot(a, 'trainer-left'); ok('a trainer walked out on: no XP, and the screen says why')

  // begun before this rule, finished after it
  was = r.now; let at = trainerAt(was); const { fair, ...before } = tripTo(was, small, at.place, at.way, at.lead); assert.equal(fair, true)
  a = await pending({ ...before, acts: ['m0'] }, true); await leave(a); r = await last(was); assert.equal('fair' in r.t, false); assert.equal(r.t.acts[0], 'm0'); assert.equal(r.log.xp, Math.round(xpWon(r.t.foes) / 2)); assert.ok(Math.max(...r.got) > 0); await same(a, r); assert.match(await words(a), /They learned from it all the same/); await shot(a, 'trainer-old-left'); ok(`one left half way before the rule goes on, and pays the ${r.log.xp} it would have`)

  // played on to a loss, by three far too small
  was = r.now; at = trainerAt(was); const far = { ...tripTo(was, small, at.place, at.way, at.lead) }; far.foes = far.foes.map((f) => ({ ...f, lv: 60 }))
  a = await pending(far, false); for (let i = 0; i < 40 && !(await a.page.locator('.result').count()); i++) await move(a); r = await last(was); assert.equal(r.t.fair, true); await same(a, r); const half = Math.round(xpWon(r.t.foes) / 2); assert.equal(r.log.how, 'lost'); assert.ok(r.log.xp < half / 2, `${r.log.xp} of ${half}`)
  assert.match(await words(a), r.log.xp ? /They learned from it\./ : /too little damage to learn from it/); await shot(a, 'trainer-lost'); ok(`three small ones beaten: ${r.log.xp} XP, where it was ${half}`)

  // the legend, by its own screen
  was = r.now; const q = was.trips.quests.now; a = await phone(true); await a.open(); await a.page.locator('.map-quest').click(); await a.page.locator('.quest-panel .big').click(); await a.page.locator('.fight').waitFor(); for (let i = 0; i < 3 && !(await a.page.locator('.result').count()); i++) await move(a); await leave(a)
  r = await last(was); assert.equal(r.t.n, lairNumber(q.id, q.tries)); assert.equal(r.log.how, 'left'); assert.deepEqual(r.got, [0, 0, 0]); await same(a, r); assert.match(await words(a), /^No XP for leaving, but the damage you did stays\.$/); assert.ok(r.now.trips.quests.now.hp < q.hp, 'the wound is kept'); await shot(a, 'legend-left'); ok('a legend walked out on: no XP, and its wound stays')
  was = r.now; const q2 = was.trips.quests.now; a = await pending({ ...r.t, n: lairNumber(q2.id, q2.tries, true), hp: q2.hp, acts: ['m0'] }, false); await leave(a); r = await last(was); assert.equal(r.t.n, lairNumber(q2.id, q2.tries, true)); assert.equal(r.log.xp, Math.round(xpWon(r.t.foes) / 2)); assert.equal(r.now.trips.quests.now.tries, q2.tries + 1); await same(a, r); assert.match(await words(a), /^They learned from it, and the damage you did stays\.$/); ok('a try at it from before goes on and pays as it did')

  // a leader's challenge kept from before the last rule for leaders
  was = r.now; const k = readGymNumber(was.league.n); a = await pending({ ...gymTrip(was, small), n: gymNumber({ ...k, flat: true }), acts: ['m0'] }, true); await leave(a); r = await last(was); assert.equal(readGymNumber(r.t.n).flat, true); assert.ok(r.log.gym); assert.equal(r.now.league.tries, k.tries + 1); assert.equal(r.log.xp, Math.round(xpWon(gymFoes(k)) / 2)); await same(a, r); ok('and so does a leader’s challenge')
  assert.deepEqual(errors.flat(), [])
})

/** Every leader of the first leagues beaten, by the rule named. */
const beaten = (g, leagues, flat) => {
  const uids = all(g).map((m) => m.uid), out = []
  for (const league of leagues) for (const slot of lineup(LEAGUES[league]).keys()) {
    if (league === g.league.index && slot < g.league.slot) continue
    for (let tries = 0; tries < 60; tries++) {
      const t = { v: 1, n: gymNumber({ league, slot, lap: 0, tries, ...(flat ? { flat: true } : {}) }), place: 'meadow', way: 0, squad: ['mewtwo', 'garchomp', 'metagross'].slice(0, Math.max(1, uids.length)).map((form, i) => ({ uid: uids[i], form, lv: 100 })), foes: gymFoes({ league, slot, lap: 0 }), edges: [], acts: [] }
      let b = begin(setupOf(t, true)); for (let i = 0; i < 150 && !b.over; i++) { const a = b.mustSwitch ? `s${b.team.findIndex((x) => x.hp > 0)}` : b.team[b.ti].kit.map((id, j) => [j, expected(b, 0, id).dmg]).sort((x, y) => y[1] - x[1]).map(([j]) => `m${j}`).find((x) => step(b, x).ok) ?? 'run'; t.acts.push(a); b = step(b, a).next }
      if (b.over === 'won') { out.push(t); break }
    }
  }
  return out
}
if (!only || only === 'regions') for (const [name, leagues, flat, says] of [
  ['a champion who fell before the rule, and everyone waiting for it', [0, 1], true, { gym: /^Johto opens with 2 fully trained Pokémon\. You have (\d)\.$/, 2: /^Opens with 2 fully trained Pokémon\. You have \d\.$/, 3: /^Opens when you beat the Johto Champion\.$/ }],
  ['between the two', [0], true, { 2: /^Opens with 2 fully trained Pokémon, or when you beat Drake\. You have \d\.$/, 3: /^Opens when you beat the Johto Champion\.$/ }],
  ['a champion beaten now', [0, 1], false, { 2: null, 3: /^Opens when you beat the Johto Champion\.$/ }],
  ['nobody beaten yet', [], false, { 2: /^Opens when you beat the Kanto Champion\.$/ }],
].filter((_, i) => !process.argv[3] || process.argv[3] === String(i))) await withDevices('week', 'gym', '.gym24', async ({ device, rows, today, fold }) => {
  const g0 = fold(true); beaten(g0, leagues, flat).forEach((t, i) => rows.push({ id: `won-${i}`, device: 'fixture', type: 'item_use', day: today, at: `${today}T09:${String(i).padStart(2, '0')}:00.000Z`, inserted_at: `${today}T09:${String(i).padStart(2, '0')}:00.500Z`, payload: { item: '', uid: '', what: 'trip', to: JSON.stringify(t), n: `won-${i}` } }))
  const g = fold(true), d = await device('reduce', { width: 320, height: 568 }, '15:00:00'), trained = g.graduates.length + (g.partner.graduated ? 1 : 0), slug = `${leagues.length}${flat ? 'old' : 'new'}`
  if (leagues.length) assert.equal(g.league.index, leagues.length, `the leagues fell: ${g.league.index}`); assert.equal(g.league.waiting, Boolean(says.gym))
  await d.open(); assert.equal(await d.page.locator('.gym-wait').count(), says.gym ? 1 : 0)
  if (says.gym) { const t = await d.page.locator('.gym-wait').innerText(); assert.match(t, says.gym); assert.equal(Number(says.gym.exec(t)[1]), trained); await shot(d, `gym-${slug}`) }
  assert.equal(await wide(d.page), false)
  const page = d.page, origin = new URL(page.url()).origin; await page.goto(`${origin}/?go=dex`); await page.locator('.dex24').waitFor()
  for (const region of [2, 3]) if (region in says) { await page.goto(`${origin}/?go=dex`); await page.locator('.dex24').waitFor(); for (let i = 1; i < region; i++) await page.getByRole('button', { name: 'The next region' }).click(); const p = page.locator('.dex-shut'); if (says[region]) assert.match(await p.innerText(), says[region]); else assert.equal(await p.count(), 0); assert.equal(await wide(page), false); if (region === 2) await shot(d, `dex-${slug}`) }
  // the screens from before the journey, which ?classic still opens
  await page.goto(`${origin}/?classic`); await page.locator('.navbar button').first().waitFor({ timeout: 30000 }); let text = ''; for (const b of await page.locator('.navbar button').all()) { await b.evaluate((x) => x.click()); await page.waitForTimeout(500); text += await page.evaluate(() => document.body.innerText); const johto = page.locator('.regions2 [role=tab]').nth(1); if (await johto.count()) { await johto.evaluate((x) => x.click()); await page.waitForTimeout(200); text += await page.evaluate(() => document.body.innerText) } }
  assert.doesNotMatch(text, /undefined|NaN/); if (says[2]) assert.match(text, new RegExp(says[2].source.slice(1, -1))); else assert.doesNotMatch(text, /fully trained Pokémon\. You have/); assert.deepEqual(d.errors, []); ok(name)
})

if (!only || only === 'apps') {
  const { withApps } = await import('../../arbor/tools/apps.mjs'), f = fixture('lair'), T = f.today, dawn = Date.parse(`${T}T00:00:00Z`)
  const seed = [f.config, ...f.events].map((e, i) => ({ ...e, inserted_at: new Date(Math.min(Date.parse(e.at), dawn) + (i % 1000)).toISOString() })), game = (rows) => foldGame(buildFacts(read(rows.filter((r) => r.type !== 'config'), f.config, T).input)), g0 = game(seed)
  const uids = [g0.partner.uid, ...all(g0).slice(1, 3).map((m) => m.uid)], lost = (g, fair) => {
    const at = trainerAt(g), t = tripTo(g, uids, at.place, at.way, at.lead); if (!fair) delete t.fair; t.squad = t.squad.map((e) => ({ ...e, lv: 1 })); t.foes = [{ uid: 'foe-0', form: 'machamp', lv: 60 }]
    let b = begin(setupOf(t, true)); for (let i = 0; i < 90 && !b.over; i++) { const a = b.mustSwitch ? `s${b.team.findIndex((x) => x.hp > 0)}` : 'm0'; t.acts.push(a); b = step(b, a).next } assert.equal(b.over, 'lost'); return t
  }
  const lv = {}
  for (const fair of [false, true]) {
    const rows = [...seed]; for (let i = 0; i < 6; i++) rows.push({ id: `l${i}`, device: 'phone', type: 'item_use', day: T, at: `${T}T10:0${i}:00.000Z`, inserted_at: `${T}T10:0${i}:00.500Z`, payload: { item: '', uid: '', what: 'trip', to: JSON.stringify(lost(game(rows), fair)), n: `l${i}` } })
    const g = game(rows), xp = g.trips.log.slice(-6).map((l) => l.xp); lv[fair] = g.partner.xp
    await withApps(['pokedex', 'lifeos'], { today: T, seed: rows }, async ({ device, url }) => {
      const life = await device({ clock: `${T}T15:00:00` }); await life.page.goto(url.lifeos, { timeout: 60000 }); const card = life.page.locator('.dex-lv').first(); await card.waitFor({ timeout: 25000 }); let text = ''; for (let i = 0; i < 60 && !text.endsWith(`Lv ${g.level}`); i++) { text = (await card.innerText()).replace(/\s+/g, ' ').trim(); await life.page.waitForTimeout(250) } assert.ok(text.endsWith(`Lv ${g.level}`), `Life OS says ${text}, not Lv ${g.level}`)
      const theirs = await life.page.evaluate(async (now) => { const m = await import('/src/game-core/fold.ts'), f = await import('/src/game-core/facts.ts'); void now; return Boolean(m.foldGame && f.buildFacts) }, T); assert.ok(theirs)
      const dex = await device({ clock: `${T}T15:30:00` }); await dex.page.goto(`${url.pokedex}/?go=party`, { timeout: 60000 }); await dex.page.locator('.w-shell').waitFor({ timeout: 25000 }); await dex.page.waitForFunction((x) => new RegExp(`\\b${x}\\b`).test(document.querySelector('.w-shell').innerText), g.level, { timeout: 15000 }).catch(async () => { throw new Error(`the Pokedex does not show ${g.level}: ${(await dex.page.locator('.w-shell').innerText()).replace(/\s+/g, ' ').slice(0, 300)}`) }); assert.deepEqual([...life.errors, ...dex.errors], [])
      if (process.env.SHOT) await life.page.screenshot({ path: `${process.env.SHOT}/lifeos-${fair ? 'new' : 'old'}.png` })
      ok(`${fair ? 'losses by the new rule' : 'losses from before'} (${xp.join(', ')} XP): both apps show Lv ${g.level}`)
    })
  }
  assert.ok(lv.false > lv.true, 'the older losses keep what they paid')
}
