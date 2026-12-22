// How many tries a legend takes in its lair, for a made-up player with a middling team.   node tools/lair-odds.mjs
import { begin, catchChance, step } from '../core/battle.ts'
import { lairLevel, LAIR_LEAST } from '../core/quests.ts'
import { setupOf } from '../core/trips.ts'
import { lairNumber } from '../core/quests.ts'
import { MOVE_LIST } from '../core/moves.ts'
import { expected, usesLeft } from '../core/battle.ts'
const TEAMS = [['charizard', 'persian', 'pidgeot'], ['venusaur', 'golem', 'raichu'], ['gyarados', 'arcanine', 'alakazam']], LEGENDS = ['groudon', 'articuno', 'mew', 'arceus', 'raikou']
for (const best of [25, 50]) for (const ball of ['great-ball', 'ultra-ball']) {
  let tries = 0, n = 0, first = 0, balls = 0
  for (const form of LEGENDS) for (const team of TEAMS) for (let s = 0; s < 12; s++) {
    let hp = 1, k = 0
    for (; k < 30; k++) {
      let b = begin(setupOf({ v: 1, n: lairNumber(s, k), place: 'meadow', way: 0, squad: team.map((f, i) => ({ uid: `u${i}`, form: f, lv: best - i * 4 })), foes: [{ uid: 'wild', form, lv: lairLevel(best) }], hp, edges: s % 2 ? ['steps'] : [], acts: [] }, false)), left = 5
      while (!b.over) {
        let a
        if (b.mustSwitch) a = 's' + b.team.findIndex((f) => f.hp > 0)
        else if ((left > 0 && (b.worn || catchChance(b, ball) > 0.16)) || b.worn) { a = `b:${left > 0 ? ball : 'poke-ball'}`; left--; balls++ }
        else { const kit = b.team[b.ti].kit, guard = kit.indexOf('protect'); a = MOVE_LIST[b.plan].kind === 'heavy' && guard >= 0 && !b.guardedLast[0] ? 'm' + guard : 'm' + kit.map((id, i) => [i, usesLeft(b, 0, id) > 0 ? expected(b, 0, id).dmg : -1]).sort((p, q) => q[1] - p[1])[0][0] }
        let r = step(b, a); if (!r.ok) r = step(b, 'run'); b = r.next
      }
      if (b.over === 'caught') break
      hp = Math.max(LAIR_LEAST, b.foes[0].hp / b.foes[0].max)
    }
    n++; tries += k + 1; if (k === 0) first++
  }
  console.log(`best Lv ${best}, ${ball}: ${(tries / n).toFixed(1)} tries, ${Math.round((first / n) * 100)}% on the first, ${(balls / n).toFixed(1)} balls`)
}
