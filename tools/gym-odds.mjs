// How gyms come out for a plain player: what the numbers in core/gymfight.ts were set by.   node tools/gym-odds.mjs   (seconds; nothing read or written)
import { begin, expected, step, usesLeft } from '../core/battle.ts'
import { MOVE_LIST } from '../core/moves.ts'
import { gymFoes, gymLeader, gymNumber, gymPlace, leaderTeam, lessonOf } from '../core/gymfight.ts'
import { setupOf } from '../core/trips.ts'
import { SPECIES } from '../core/species.ts'

/** `wise`: sees a bad match and changes, and hits an opening; else it only hits hardest and blocks what it sees coming. */
function play(setup, wise) {
  let b = begin(setup)
  for (let i = 0; i < 90 && !b.over; i++) {
    const best = (x) => { const kit = x.team[x.ti].kit; return kit.map((id, k) => [k, usesLeft(x, 0, id) > 0 ? expected(x, 0, id).dmg : -1]).sort((p, q) => q[1] - p[1])[0] }
    const worth = (k) => { const x = structuredClone(b); x.ti = k; const mine = best(x)[1] / x.foes[x.fi].hp, theirs = Math.max(...x.foes[x.fi].kit.map((id) => expected(x, 1, id).dmg)) / x.team[k].hp; return mine - theirs * 0.8 }
    const up = b.team.map((f, k) => [k, f]).filter(([, f]) => f.hp > 0).map(([k]) => k), rank = [...up].sort((p, q) => worth(q) - worth(p))
    let a
    if (b.mustSwitch) a = 's' + (wise ? rank[0] : up[0])
    else if (wise && b.turn > 1 && rank[0] !== b.ti && worth(rank[0]) - worth(b.ti) > 0.9) a = 's' + rank[0]
    else { const guard = b.team[b.ti].kit.indexOf('protect'); a = MOVE_LIST[b.plan].kind === 'heavy' && guard >= 0 && !b.guardedLast[0] ? 'm' + guard : 'm' + best(b)[0] }
    const s = step(b, a)
    b = s.ok ? s.next : step(b, 'm' + best(b)[0]).next
  }
  return b
}
const SQUADS = { plain: ['charizard', 'pidgeot', 'clefable'], mixed: ['charizard', 'gengar', 'kangaskhan'] }
const lvAt = (slot) => 12 + slot * 3
for (const wise of [false, true]) for (const [name, forms] of Object.entries(SQUADS)) for (const share of [1, 0.5, 0]) {
  const row = []
  for (let slot = 0; slot < 13; slot++) {
    const lv = lvAt(slot) + 2; let ok = 0; const N = 36
    for (let t = 0; t < N; t++) {
      const n = gymNumber({ league: 0, slot, lap: 0, tries: t }), squad = forms.map((form, i) => ({ uid: String(i), form: lv < 18 ? SPECIES[form].b ?? form : form, lv: lv - i * 3 }))
      if (play(setupOf({ v: 1, n, place: gymPlace(gymLeader({ league: 0, slot })), way: 0, squad, foes: gymFoes({ league: 0, slot, lap: 0 }, lv, share), edges: [], acts: [] }, true), wise).over === 'won') ok++
    }
    row.push(String(Math.round((100 * ok) / N)).padStart(3))
  }
  console.log((wise ? 'wise ' : 'plain'), name.padEnd(6), `guard ${Math.round(share * 100)}%`.padEnd(11), row.join(' '))
}
for (let s = 0; s < 13; s++) console.log(gymLeader({ league: 0, slot: s }).name.padEnd(10), lessonOf(0, s).padEnd(7), leaderTeam(0, s).join(', '))
