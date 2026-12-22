// How often a made-up player wins each star of a raid, with and without spending Dynamax well.   node tools/raid-odds.mjs
import { begin, expected, moveNow, step, usesLeft } from '../core/battle.ts'
import { giantOf, raidFoe, raidNumber, weekOfRaid } from '../core/raid.ts'
import { setupOf } from '../core/trips.ts'
import { SPECIES } from '../core/species.ts'
const TEAMS = [['charizard', 'persian', 'porygonz'], ['venusaur', 'golem', 'raichu'], ['gyarados', 'arcanine', 'alakazam'], ['slowking', 'pidgeot', 'victreebel']]
export function fight(setup, wise) {
  let b = begin(setup), turns = 0
  while (!b.over && turns < 60) {
    const kit = b.team[b.ti].kit, best = (x) => kit.map((id, i) => [i, usesLeft(x, 0, id) > 0 ? expected(x, 0, id).dmg * (x.raid.wall ? (expected(x, 0, id).eff > 1 ? 2 : 1) : 1) : -1]).sort((p, q) => q[1] - p[1])[0][0]
    let a
    if (b.mustSwitch) { const up = b.team.map((f, i) => [i, f]).filter(([, f]) => f.hp > 0); a = 's' + (wise ? up.sort(([i], [j]) => { const v = (k) => { const x = structuredClone(b); x.ti = k; return Math.max(...x.team[k].kit.map((id) => expected(x, 0, id).dmg)) }; return v(j) - v(i) })[0][0] : up[0][0]) }
    else {
      const guard = kit.findIndex((id) => moveNow(b, 0, id).kind === 'guard')
      a = moveNow(b, 1, b.plan).kind === 'heavy' && guard >= 0 && !b.guardedLast[0] ? 'm' + guard : 'm' + best(b)
      if (!b.raid.used && a[0] === 'm' && a !== 'm' + guard && (wise ? b.raid.wall >= 3 && b.raid.raised === 2 : turns === 0)) a = 'd' + a.slice(1)
    }
    let r = step(b, a); if (!r.ok) r = step(b, 'm' + best(b)); if (!r.ok) r = step(b, 'm0'); b = r.next; turns++
  }
  return { how: b.over, turns, left: b.foes[0].hp / b.foes[0].max }
}
const day = (w) => new Date(Date.parse('2026-12-21T12:00:00Z') + w * 604_800_000).toISOString().slice(0, 10)
if (process.argv[1].endsWith('raid-odds.mjs')) for (const best of [25, 50]) for (const wise of [false, true]) {
  const out = [0, 1, 2].map((star) => { let won = 0, n = 0, turns = 0; for (let w = 0; w < 20; w++) for (const team of TEAMS) { const r = fight(setupOf({ v: 1, n: raidNumber(day(w), star, w), place: 'cave', way: 0, squad: team.map((f, i) => ({ uid: `u${i}`, form: SPECIES[f] ? f : 'pikachu', lv: best - i * 3 })), foes: [raidFoe({ week: weekOfRaid(day(w)), star }, best)], edges: [], acts: [] }, true), wise); n++; turns += r.turns; if (r.how === 'won') won++ } return `★${star + 1} ${Math.round((won / n) * 100)}% (${(turns / n).toFixed(1)} turns)` })
  console.log(`best Lv ${best}, ${wise ? 'careful' : 'plain  '}: ${out.join('  ')}`)
}
if (process.argv[1].endsWith('raid-odds.mjs')) console.log('dens:', [0, 1, 2, 3, 4].map((w) => giantOf(weekOfRaid(day(w)))).join(', '))
