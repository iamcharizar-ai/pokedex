// Ninety days of a new adventure, on made-up lives, checked every day for what must never happen.   node tools/long-audit.mjs <life> [days]
//   light · walker · runner · ill · steady · full · switches · nowatch · bandless        nothing real is read or written
import { pathToFileURL } from 'node:url'
import { chooseOld, FIRST, playing } from '../core/adventure.ts'
import { DOOR_IDS } from '../core/doors.ts'
import { addDays } from '../core/facts.ts'
import { leaderOf } from '../core/fold.ts'
import { levelOf } from '../core/rules.ts'
import { TRIP_BANK } from '../core/trips.ts'
import { lived, LIVES, pastOf, row } from './newcomer.mjs'
import { heldTwice, shardsOf } from './long-errands.mjs'
import { everyone, foldAt, playLong } from './long-player.mjs'

const NONE = { p: [], c: 0, steps: 900, water: 0 }, sick = (from, n) => (i) => i >= from && i < from + n
/** What a made-up life brings on its i-th day. `back`/`away`: the days on which a switch is chosen (it opens the next morning). */
export const LONG = {
  light: { who: 'charmander', day: LIVES.light },
  // walks, ticks small things, never finishes a pillar
  walker: { who: 'squirtle', day: (i) => ({ p: [], c: [5, 6, 3, 0, 6, 2, 5][i % 7], steps: [8200, 5400, 11000, 2100, 6900, 9800, 4300][i % 7] }) },
  // cardio three or four times a week and little else
  runner: { who: 'bulbasaur', day: (i) => ({ p: i % 9 === 4 ? [2] : [], c: 2, steps: 5600, cardio: [32, 0, 25, 0, 41, 18, 0][i % 7], sleep: 60 + (i * 7) % 35 }) },
  // steady, with twelve days ill in the second week and twenty more in the third month
  ill: { who: 'squirtle', day: (i) => (sick(10, 12)(i) ? { ...NONE, band: i % 3 > 0 } : sick(60, 20)(i) ? { ...NONE, band: false } : { ...LIVES.steady(i), cardio: i % 5 ? 0 : 24 }) },
  steady: { who: 'bulbasaur', day: (i) => ({ ...LIVES.steady(i), cardio: i % 5 ? 0 : 24, sleep: 60 + (i * 11) % 35 }) },
  full: { who: 'bulbasaur', day: (i) => ({ ...LIVES.full(i), cardio: i % 2 ? 30 : 0, sleep: 82 }) },
  // two spells back in the old game, one of them begun ill
  switches: { who: 'charmander', day: (i) => (sick(48, 9)(i) ? NONE : LIVES.steady(i)), away: [20, 50], back: [27, 64] },
  // the steady life without a watch: habits and pillars ticked, no steps, no cardio, no sleep
  nowatch: { who: 'squirtle', day: (i) => ({ ...LIVES.steady(i), steps: 0, band: false }) },
  // no watch and nothing but a pillar now and then
  bandless: { who: 'charmander', day: (i) => ({ p: i % 3 === 0 ? [1 + (i % 4)] : [], c: i % 2 ? 4 : 1, steps: 0, band: false }) },
}
export function audit(name, n = 90) {
  const L = LONG[name], f = pastOf(name === 'switches' ? 'late' : 'empty'), eve = f.today, id = 'fresh', bad = [], out = []
  const rows = [...f.events.map((e, i) => ({ id: `past-${String(i).padStart(5, '0')}`, inserted_at: e.at, ...e })), row('item_use', eve, { uid: '', what: 'adventure', to: 'new', prev: FIRST, item: L.who, tz: 0, n: id }, 700)]
  const memory = { [id]: {}, [FIRST]: {} }, seen = { [id]: null, [FIRST]: null }, gone = { [id]: new Set(), [FIRST]: new Set() }, first = {}, owner = [], stood = {}; let head = id
  const say = (day, i, what) => bad.push(`day ${i + 1} (${day}): ${what}`)
  for (let i = 0; i < n; i++) {
    const day = addDays(eve, i + 1), life = L.day(i), was = playing(rows, day).id
    owner.push(was); rows.push(...lived(day, life))
    const dawn = foldAt(rows, f.config, day), did = playLong(rows, f.config, day, was, memory[was]); rows.push(...did)
    const g = foldAt(rows, f.config, day), t = g.trips, prev = seen[was], fresh = was === id
    if (L.away?.includes(i)) { rows.push(row('item_use', day, { ...chooseOld(head, FIRST, new Date()), tz: 0, n: `away${i}` }, 900)); head = FIRST }
    if (L.back?.includes(i)) { rows.push(row('item_use', day, { ...chooseOld(head, id, new Date()), tz: 0, n: `back${i}` }, 900)); head = id }
    // trips: what is left is what was there, less what was made
    const made = t.log.filter((x) => x.day === day && !(x.arena && x.arena.round > 0)).length
    if (dawn.trips.bank - made !== t.bank) say(day, i, `${dawn.trips.bank} trips in the morning, ${made} made, ${t.bank} left`)
    if (t.bank < 0 || t.wind.bank < 0) say(day, i, 'below nothing')
    for (const [k, v] of Object.entries(g.inv)) if (v < 0 || !Number.isInteger(v)) say(day, i, `${v} ${k}`)
    if (g.wallet.coins < 0 || g.wallet.gems < 0) say(day, i, 'money below nothing')
    const uids = everyone(g).map((m) => m.uid); if (new Set(uids).size !== uids.length) say(day, i, 'somebody twice')
    // what is bought, held, set and forged adds up, and a stone once forged is kept
    for (const w of memory[was].wrong.splice(0)) say(day, i, w); if (heldTwice(g).length) say(day, i, `two of ${heldTwice(g)}`)
    if (prev && shardsOf(g) < shardsOf(prev)) say(day, i, `${shardsOf(prev)} shards became ${shardsOf(g)}`); if (prev) for (const m of everyone(prev)) if ((m.megas ?? []).some((x) => !everyone(g).find((y) => y.uid === m.uid)?.megas?.includes(x))) say(day, i, `${m.form} lost a stone`)
    // a reward is held once, and once collected never again
    const keys = g.held.map((h) => h.key); if (new Set(keys).size !== keys.length) say(day, i, 'a reward waiting twice')
    for (const k of dawn.held.map((h) => h.key)) if (!keys.includes(k)) gone[was].add(k); for (const k of keys) if (gone[was].has(k)) say(day, i, `${k} came back`)
    for (const kind of ['door', 'feat', 'symbol']) { const m = g.moments.filter((x) => x.kind === kind).map((x) => `${x.id ?? x.facility}${x.tier ?? ''}`); if (new Set(m).size !== m.length) say(day, i, `${kind} twice`) }
    if (prev) {
      const had = new Map(everyone(prev).map((m) => [m.uid, m])); for (const [u, m] of had) { const now = everyone(g).find((x) => x.uid === u); if (!now) { if (!g.moments.some((x) => x.kind === 'transfer' && x.uid === u)) say(day, i, `${m.form} is gone`) } else if (now.xp < m.xp && fresh) say(day, i, `${m.form} lost XP`) }
      if (g.trips.badges < prev.trips.badges) say(day, i, 'a badge lost'); if (fresh) for (const d of DOOR_IDS) if (prev.trips.doors[d].open && !t.doors[d].open) say(day, i, `${d} closed again`)
      if (g.days.length !== prev.days.length + 1) say(day, i, 'a day counted twice, or not at all')
      // what has been told of the days before yesterday does not change
      const cut = addDays(prev.today.day, -1), old = JSON.stringify(prev.moments.filter((m) => m.day < cut)), now = JSON.stringify(g.moments.filter((m) => m.day < cut)); if (old !== now) say(day, i, 'history rewritten')
      if (fresh && dawn.moments.some((m) => m.day === day && (m.kind === 'slip' || m.kind === 'endure'))) say(day, i, 'a rest day cost something')
    }
    if (fresh) {
      for (const m of g.moments) if (m.kind === 'door' && !first[m.id]) first[m.id] = i + 1
      if (t.badges && !first.badge) first.badge = i + 1
      for (const [town, s] of Object.entries(t.towns)) if (s.now) { const k = `${town}:${s.now.i}`; (stood[k] ??= { from: owner.filter((x) => x === id).length, trips: t.log.length, kind: s.now.kind, more: s.now.type ?? s.now.place ?? s.now.item ?? '' }).days = owner.filter((x) => x === id).length - stood[k].from; stood[k].made = t.log.length - stood[k].trips }
    }
    seen[was] = g; out.push({ i: i + 1, id: was, lv: levelOf(g.partner.xp), who: g.partner.form, n: uids.length, badges: t.badges, made, bank: t.bank, dawn: dawn.trips.bank, coins: g.wallet.coins, gems: g.wallet.gems, foe: g.league.level, best: t.best, road: `${g.league.lap}:${g.league.index}:${g.league.slot}`, league: g.league.index, waiting: g.league.waiting, trained: g.graduates.length, regions: g.regions })
  }
  const g = seen[id], t = g.trips, mine = out.filter((d) => d.id === id)
  const slow = Object.entries(stood).filter(([, s]) => s.days >= 10 && s.made >= 8).map(([k, s]) => `${k} (${s.kind} ${s.more}) ${s.days} days, ${s.made} trips`)
  return {
    name, bad, slow, first, days: out, game: g, rows, config: f.config, eve, id,
    end: { days: mine.length, trips: t.log.length, wasted: mine.filter((d) => d.bank >= TRIP_BANK).length, noTrip: mine.filter((d) => d.dawn === 0).length, badges: t.badges, league: `${g.league.index}:${g.league.slot}${g.league.waiting ? ' waiting' : ''} ${leaderOf(g.league.index, g.league.slot)?.name ?? '-'}`, mostTries: memory[id].most ?? 0, regions: g.regions, trained: g.graduates.length, company: everyone(g).length, places: t.open.length, favours: Object.values(t.towns).map((x) => x.done).join('/'), raids: t.log.filter((x) => x.raid && x.how === 'won').length, halls: Object.fromEntries(Object.entries(t.arena).filter(([, s]) => s.run || s.round).map(([k, s]) => [k, `${s.run} runs, best ${s.best}${s.clears ? `, won ${s.clears}` : ''}`])), did: memory[id].seen, stones: everyone(g).reduce((k, m) => k + (m.megas?.length ?? 0), 0), trials: Object.keys(t.trials.won).length, legends: t.quests.done.length, coins: g.wallet.coins, gems: g.wallet.gems, held: g.held.length },
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [name = 'light', n = '90'] = process.argv.slice(2), a = audit(name, Number(n))
  console.log(`== ${name}`, JSON.stringify(a.end)); console.log('   opened on day', JSON.stringify(a.first)); if (a.slow.length) console.log('   favours that dragged:', a.slow.join('; '))
  console.log(a.bad.length ? `   ${a.bad.length} WRONG\n     ${a.bad.slice(0, 12).join('\n     ')}` : '   nothing wrong')
}
