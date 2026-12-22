// How gyms come out for a plain player at different strengths: what the levels in core/gymfight.ts were set by.   (seconds; nothing read or written)
//   node tools/gym-odds.mjs [league, or all] [fights]        each column is how far your best stands from theirs; the other two are 4 and 8 under your best
import { play } from './player.mjs'
import { gymFoes, gymLeader, gymLevel, gymNumber, gymPlace } from '../core/gymfight.ts'
import { LEAGUES, lineup } from '../core/gyms.ts'
import { evolveAt } from '../core/rules.ts'
import { setupOf } from '../core/trips.ts'
import { SPECIES } from '../core/species.ts'

/** Teams somebody could have, in the order they stand; at a level each is as grown as it could be. */
const LINES = { fire: ['charizard', 'pidgeot', 'clefable'], water: ['blastoise', 'pidgeot', 'clefable'], grass: ['venusaur', 'pidgeot', 'clefable'], mixed: ['gengar', 'arcanine', 'kingler'], late: ['garchomp', 'metagross', 'togekiss'] }
const paths = new Map()
const at = (form, lv) => { let path = paths.get(form); if (!path) { path = [form]; while (SPECIES[path[0]]?.b && path[0] !== SPECIES[form].b) { const p = Object.keys(SPECIES).find((id) => SPECIES[id].e?.includes(path[0])); if (!p) break; path.unshift(p) } paths.set(form, path) } let i = 0; while (i < path.length - 1) { const n = evolveAt(SPECIES[path[0]].x ?? path.length, i + 1); if (n === null || lv < n) break; i++ } return path[i] }
export function odds(league, slot, lap, forms, gap, N = 24, wise = false) {
  const top = Math.min(100, gymLevel(league, slot, lap) + gap); let ok = 0
  for (let t = 0; t < N; t++) {
    const squad = forms.map((f, i) => { const lv = Math.max(1, top - i * 4); return { uid: String(i), form: at(f, lv), lv } })
    if (play(setupOf({ v: 1, n: gymNumber({ league, slot, lap, tries: t }), place: gymPlace(gymLeader({ league, slot })), way: 0, squad, foes: gymFoes({ league, slot, lap }), edges: [], acts: [] }, true), wise).over === 'won') ok++
  }
  return Math.round((100 * ok) / N)
}
if (process.argv[1]?.endsWith('gym-odds.mjs')) {
  const which = process.argv[2] ?? '0', gaps = [-6, -3, 0, 3, 6, 10]
  for (const [i, l] of LEAGUES.entries()) if (which === 'all' || which === String(i)) for (const [s, who] of lineup(l).entries()) {
    const best = gaps.map((g) => { const x = Object.values(LINES).map((f) => odds(i, s, 0, f, g, Number(process.argv[3] ?? 24))); return `${String(Math.round(x.reduce((a, b) => a + b, 0) / x.length)).padStart(3)}/${String(Math.max(...x)).padStart(3)}` })
    console.log(`${l.name} ${who.name}`.padEnd(26).slice(0, 26), `Lv ${gymLevel(i, s)}`.padEnd(7), 'average/best team at', gaps.map((g, k) => `${g > 0 ? '+' : ''}${g}: ${best[k]}`).join('  '))
  }
}
