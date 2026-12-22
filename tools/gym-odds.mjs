// How gyms come out for a plain player: what the numbers in core/gymfight.ts were set by.   node tools/gym-odds.mjs [none|now|timed: Mega Evolution]   (seconds; nothing read or written)
import { play } from './player.mjs'
import { gymFoes, gymLeader, gymNumber, gymPlace, leaderTeam, lessonOf } from '../core/gymfight.ts'
import { setupOf } from '../core/trips.ts'
import { SPECIES } from '../core/species.ts'

const SQUADS = { plain: ['charizard', 'pidgeot', 'clefable'], mixed: ['charizard', 'gengar', 'kangaskhan'] }
const mega = process.argv[2] ?? 'none'
const lvAt = (slot) => 12 + slot * 3
for (const wise of [false, true]) for (const [name, forms] of Object.entries(SQUADS)) for (const share of [1, 0.5, 0]) {
  const row = []
  for (let slot = 0; slot < 13; slot++) {
    const lv = lvAt(slot) + 2; let ok = 0; const N = 36
    for (let t = 0; t < N; t++) {
      const n = gymNumber({ league: 0, slot, lap: 0, tries: t }), squad = forms.map((form, i) => ({ uid: String(i), form: lv < 18 ? SPECIES[form].b ?? form : form, lv: lv - i * 3, ...(mega !== 'none' && lv >= 30 && SPECIES[form].m ? { megas: SPECIES[form].m } : {}) }))
      if (play(setupOf({ v: 1, n, place: gymPlace(gymLeader({ league: 0, slot })), way: 0, squad, foes: gymFoes({ league: 0, slot, lap: 0 }, lv, share), edges: [], acts: [] }, true), wise, false, mega).over === 'won') ok++
    }
    row.push(String(Math.round((100 * ok) / N)).padStart(3))
  }
  console.log((wise ? 'wise ' : 'plain'), name.padEnd(6), `guard ${Math.round(share * 100)}%`.padEnd(11), row.join(' '))
}
for (let s = 0; s < 13; s++) console.log(gymLeader({ league: 0, slot: s }).name.padEnd(10), lessonOf(0, s).padEnd(7), leaderTeam(0, s).join(', '))
