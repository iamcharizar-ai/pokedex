// How far a decent player gets in the Tower and the Factory: what core/arena.ts was set by.   node tools/arena-odds.mjs   (nothing read or written)
import { arenaFoes, arenaNumber, ARENA_LV, ARENAS, rentals, ROUNDS } from '../core/arena.ts'
import { setupOf } from '../core/trips.ts'
import { play } from './player.mjs'
const TEAMS = { small: ['charmander', 'pidgey', 'oddish'], middling: ['pidgeot', 'clefable', 'persian'], good: ['charizard', 'gengar', 'slowbro'] }
const runs = 45
const go = (id, run, squad, wise) => { for (let round = 0; round < ROUNDS; round++) { const k = { id, run, round }; if (play(setupOf({ v: 1, n: arenaNumber(k), place: ARENAS[id].place, way: 0, squad, foes: arenaFoes(k), edges: [], acts: [] }, true), wise).over !== 'won') return round } return ROUNDS }
for (const wise of [false, true]) {
  const say = (name, got) => console.log((wise ? 'wise ' : 'plain'), name.padEnd(18), 'floors', Array.from({ length: ROUNDS + 1 }, (_, i) => String(got.filter((x) => x === i).length).padStart(3)).join(''), ' reach 3:', Math.round((100 * got.filter((x) => x >= 3).length) / got.length) + '%', ' clear:', Math.round((100 * got.filter((x) => x === ROUNDS).length) / got.length) + '%')
  for (const [name, forms] of Object.entries(TEAMS)) say(`tower ${name}`, Array.from({ length: runs }, (_, run) => go('tower', run, forms.map((form, i) => ({ uid: String(i), form, lv: ARENA_LV })), wise)))
  say('factory, no trade', Array.from({ length: runs }, (_, run) => go('factory', run, rentals(run).slice(0, 3), wise)))
}
