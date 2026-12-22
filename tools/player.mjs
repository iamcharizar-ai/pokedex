// A made-up player for the odds tools: decent, never brilliant.
import { asMega, askOdds, begin, canAsk, canMega, expected, step, usesLeft } from '../core/battle.ts'
import { MOVE_LIST } from '../core/moves.ts'

/** `wise`: sees a bad match and changes, and hits an opening; else it only hits hardest and blocks what it sees coming. */
/** With `list`, what it chose instead of how it ended. */
/** `mega`, for those who carry a stone: undefined or 'none' leaves it, 'now' uses it with the first attack, 'timed' keeps it for a foe worth it: one it can finish
 *  as a Mega and could not before, the last two, or when it is in trouble. */
export function play(setup, wise, list, mega = 'none') {
  let b = begin(setup)
  const did = []
  for (let i = 0; i < 90 && !b.over; i++) {
    const best = (x) => { const kit = x.team[x.ti].kit; return kit.map((id, k) => [k, usesLeft(x, 0, id) > 0 ? expected(x, 0, id).dmg : -1]).sort((p, q) => q[1] - p[1])[0] }
    const worth = (k) => { const x = structuredClone(b); x.ti = k; const mine = best(x)[1] / x.foes[x.fi].hp, theirs = Math.max(...x.foes[x.fi].kit.map((id) => expected(x, 1, id).dmg)) / x.team[k].hp; return mine - theirs * 0.8 }
    const up = b.team.map((f, k) => [k, f]).filter(([, f]) => f.hp > 0).map(([k]) => k), rank = [...up].sort((p, q) => worth(q) - worth(p))
    let a
    if (b.setup.rule?.id === 'mood' && !b.mustSwitch && !(wise && b.turn > 1 && rank[0] !== b.ti && worth(rank[0]) - worth(b.ti) > 0.9)) {
      // the Palace: it attacks, or takes care when a heavy hit is coming and it is likely to listen
      const can = canAsk(b), want = MOVE_LIST[b.plan].kind === 'heavy' && can[1] && (!wise || askOdds(b, 'guard')[1] > 0.5) ? 1 : can[0] ? 0 : can[2] ? 2 : 1
      a = 'o' + want
    } else if (b.mustSwitch) a = 's' + (wise ? rank[0] : up[0])
    else if (wise && b.setup.rule?.id !== 'judge' && b.turn > 1 && rank[0] !== b.ti && worth(rank[0]) - worth(b.ti) > 0.9) a = 's' + rank[0]
    else { const guard = b.team[b.ti].kit.indexOf('protect'); a = MOVE_LIST[b.plan].kind === 'heavy' && guard >= 0 && !b.guardedLast[0] ? 'm' + guard : 'm' + best(b)[0] }
    if (mega !== 'none' && a[0] === 'm' && a !== 'm' + b.team[b.ti].kit.indexOf('protect') && canMega(b)) {
      const x = asMega(b), [k, dmg] = best(x), foe = b.foes[b.fi], me = b.team[b.ti]
      if (mega === 'now' || (dmg >= foe.hp && best(b)[1] < foe.hp) || b.fi >= b.foes.length - 2 || me.hp * 2 < me.max) a = 'g' + k
    }
    let s = step(b, a)
    if (!s.ok) s = step(b, a = b.setup.rule?.id === 'mood' ? 'o' + canAsk(b).indexOf(true) : 'm' + best(b)[0])
    if (!s.ok) s = step(b, a = 'run')
    did.push(a)
    b = s.next
  }
  return list ? did : b
}
