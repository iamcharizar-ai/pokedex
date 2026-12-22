// How trips come out for a plain player, near and far, on made-up squads: what the numbers in core/trips.ts and core/battle.ts were set by.
//   node tools/trip-odds.mjs        about ten seconds, nothing read or written
import { begin, catchChance, expected, step, usesLeft } from '../core/battle.ts'
import { MOVE_LIST } from '../core/moves.ts'
import { leadsOf, PLACE_IDS, setupOf } from '../core/trips.ts'

/** Hits hardest, blocks a heavy hit it can see coming, throws a plain ball when the chance is fair or time is short. */
function play(setup) {
  let b = begin(setup), balls = 3
  for (let i = 0; i < 60 && !b.over; i++) {
    let a
    if (b.mustSwitch) a = 's' + b.team.findIndex((f) => f.hp > 0)
    else {
      const kit = b.team[b.ti].kit, best = kit.map((id, k) => [k, usesLeft(b, 0, id) > 0 ? expected(b, 0, id).dmg : -1]).sort((x, y) => y[1] - x[1])[0][0], guard = kit.indexOf('protect')
      if (setup.kind === 'wild' && balls > 0 && (b.worn || catchChance(b, 'poke-ball') > 0.42 || b.stays <= 2)) { a = 'b:poke-ball'; balls-- }
      else if (b.worn) a = 'run'
      else a = MOVE_LIST[b.plan].kind === 'heavy' && guard >= 0 && !b.guardedLast[0] ? 'm' + guard : 'm' + best
    }
    b = step(b, a).next
  }
  return b
}
const TEAMS = { early: [10, 2, ['charmander', 'pidgey', 'oddish']], middle: [26, 5, ['charmeleon', 'pidgeotto', 'gloom']], late: [48, 8, ['charizard', 'pidgeot', 'vileplume']] }
for (const [name, [lv, badges, forms]] of Object.entries(TEAMS)) for (const far of [false, true]) {
  const out = {}, turns = []
  for (let n = 0; n < 260; n++) {
    const place = PLACE_IDS[n % PLACE_IDS.length], way = n % 3
    const lead = leadsOf(place, n, { regions: 3, badges, own: () => false, best: lv }, far)[way]
    if (!lead.foes.length) continue
    const b = play(setupOf({ v: 1, n, place, way, squad: forms.map((form, i) => ({ uid: String(i), form, lv: lv - i * 2 })), foes: lead.foes, edges: [], acts: [], ...(far ? { pace: 'far' } : {}) }, lead.kind === 'trainer'))
    const k = lead.kind === 'trainer' ? 'trainer' : lead.rarity, o = (out[k] ??= { n: 0, ok: 0 })
    o.n++; if (b.over === 'caught' || b.over === 'won') o.ok++
    turns.push(b.turn)
  }
  console.log(name.padEnd(7), (far ? 'far ' : 'near'), Object.entries(out).sort().map(([k, o]) => `${k} ${Math.round((100 * o.ok) / o.n)}% of ${o.n}`).join('  '), ` ${(turns.reduce((a, x) => a + x, 0) / turns.length).toFixed(1)} turns`)
}
