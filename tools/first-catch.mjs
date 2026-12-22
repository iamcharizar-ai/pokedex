// The first catch of a new adventure: how often one starter alone brings a wild one home, by how it is played.   node tools/first-catch.mjs   (nothing read or written)
//   weaken  hits first, blocks what it sees coming, throws once the ball is likely or time is short      half  throws from half its health
//   early   throws from the second turn, hardly touching it                                             hit   never throws
import { begin, catchChance, expected, step, usesLeft } from '../core/battle.ts'
import { kitOf, MOVE_LIST } from '../core/moves.ts'
import { leadsOf, setupOf } from '../core/trips.ts'

export const HOW = {
  weaken: (b) => b.worn || catchChance(b, 'poke-ball') > 0.42 || b.stays <= 2,
  half: (b) => b.worn || b.foes[0].hp * 2 <= b.foes[0].max || b.stays <= 3,
  early: (b) => b.turn > 1,
  hit: () => false,
}
/** One fight, with the three balls every trip packs. */
export function meet(who, lv, how, place, n, way, foe, alone = true) {
  let b = begin(setupOf({ v: 1, n, place, way, squad: [{ uid: 'me', form: who, lv, kit: kitOf(who, lv) }], foes: [foe], edges: [], acts: [], ...(alone ? { alone: true } : {}) }, false)), balls = 3
  for (let i = 0; i < 40 && !b.over; i++) {
    const kit = b.team[0].kit, best = kit.map((id, k) => [k, usesLeft(b, 0, id) > 0 ? expected(b, 0, id).dmg : -1]).sort((x, y) => y[1] - x[1])[0][0], block = kit.indexOf('protect')
    const act = balls > 0 && HOW[how](b) ? (balls--, 'b:poke-ball') : b.worn ? 'run' : MOVE_LIST[b.plan].kind === 'heavy' && block >= 0 && !b.guardedLast[0] ? 'm' + block : 'm' + best
    const s = step(b, act); b = s.ok ? s.next : step(b, 'run').next
  }
  return b.over
}
export function rate(who, lv, how, alone = true, N = 80) {
  let ok = 0, n = 0
  for (let t = 0; t < N; t++) leadsOf('meadow', t, { regions: 1, badges: 0, own: () => false, best: lv }).forEach((l, way) => { if (l.kind === 'wild') { n++; ok += meet(who, lv, how, 'meadow', t, way, l.foes[0], alone) === 'caught' } })
  return Math.round((100 * ok) / n)
}
if (process.argv[1]?.endsWith('first-catch.mjs')) for (const lv of [1, 3, 5, 8]) for (const who of ['bulbasaur', 'charmander', 'squirtle'])
  console.log(`Lv ${lv} ${who}`.padEnd(18), Object.keys(HOW).map((h) => `${h} ${String(rate(who, lv, h)).padStart(3)}% (was ${String(rate(who, lv, h, false)).padStart(2)})`).join('   '))
