// How far a decent made-up player gets in the Dome and the four halls after it.   node tools/hall-odds.mjs [dome|arena|palace|pike|pyramid] [tier] [none|now|timed: Mega Evolution]   (nothing read or written)
import { ARENA_LV, ARENAS, arenaFoes, arenaNumber, DOME_FIGHTS, potOf, quietRoom, roomOf, ROUNDS, wornBy } from '../core/arena.ts'
import { applyFind, doorsOf, moodOf, PACK_MAX, POT_KEPT } from '../core/halls.ts'
import { kitOf } from '../core/moves.ts'
import { setupOf } from '../core/trips.ts'
import { play } from './player.mjs'
import { SPECIES } from '../core/species.ts'
const only = process.argv[2], tier = Number(process.argv[3] ?? 0), mega = process.argv[4] ?? 'none', runs = Number(process.argv[5] ?? 40)
const TEAMS = { small: ['charmander', 'pidgey', 'oddish', 'abra', 'geodude', 'poliwag'], middling: ['pidgeot', 'clefable', 'persian', 'raichu', 'sandslash', 'vileplume'], good: ['charizard', 'gengar', 'slowbro', 'alakazam', 'machamp', 'golem'] }
const at50 = (id, form, i) => ({ uid: String(i), form, lv: ARENA_LV, kit: kitOf(form, ARENA_LV), ...(id === 'palace' ? { mood: moodOf(`${form}${i}`) } : {}), ...(mega !== 'none' && SPECIES[form].m ? { megas: SPECIES[form].m } : {}) })
const fight = (id, k, squad, foes, way, wise) => play(setupOf({ v: 1, n: arenaNumber(k), place: ARENAS[id].place, way, squad, foes, edges: [], acts: [] }, true), wise, false, mega)
/** One run, as far as it goes: floors, and in the Pyramid what it paid. */
function run(id, n, forms, wise) {
  const all = forms.map((f, i) => at50(id, f, i)), used = {}
  let squad = all.slice(0, 3), pack = [], pot = 0, round = 0
  while (round < ROUNDS) {
    const k = { id, run: n, round }
    if (id === 'pike' || id === 'pyramid') {
      const hp = squad.reduce((s, e) => s + (e.hp ?? 1), 0) / 3
      let way = 0
      if (round < ROUNDS - 1 && id === 'pike') { const d = doorsOf(n, round), like = wise ? (hp < 0.75 ? ['light', 'draught', 'glint', 'steps'] : ['draught', 'glint', 'light', 'steps']) : null; way = like ? d.map((x, i) => [like.indexOf(x.hint), i]).sort((a, b) => a[0] - b[0])[0][1] : (n + round) % 3 }
      if (round < ROUNDS - 1 && id === 'pyramid') { way = wise ? (hp > 0.8 ? 2 : hp > 0.45 ? 1 : 0) : (n + round) % 3; for (const f of [...pack]) { const i = squad.findIndex((e) => applyFind(e, f) && (f === 'tonic' || (e.hp ?? 1) < 0.55)); if (i >= 0) { squad = squad.map((e, j) => (i === j ? applyFind(e, f) : e)); pack.splice(pack.indexOf(f), 1) } }
        if (wise && round > 2 && squad.reduce((s, e) => s + (e.hp ?? 1), 0) / 3 < 0.3) return { round, pay: pot, out: true } }
      const room = roomOf(k, way, tier)
      if (!room.foes.length) { const q = quietRoom(room.kind, squad, k); squad = q.squad; round += q.halls; continue }
      // whoever is freshest goes first
      squad = [...squad].sort((a, b) => (b.hp ?? 1) - (a.hp ?? 1))
      const b = fight(id, k, squad, room.foes, way, wise)
      if (b.over !== 'won') return { round, pay: Math.floor(pot * POT_KEPT) }
      pot += potOf(room.kind); squad = wornBy(squad, b.team); pack = [...pack, ...room.finds].slice(0, PACK_MAX); round++
      continue
    }
    if (id === 'dome') { const free = all.filter((e) => (used[e.uid] ?? 0) < DOME_FIGHTS); squad = wise ? free.sort((a, b) => (used[a.uid] ?? 0) - (used[b.uid] ?? 0)).slice(0, 3) : free.slice(0, 3); if (squad.length < 3) return { round }; for (const e of squad) used[e.uid] = (used[e.uid] ?? 0) + 1 }
    if (fight(id, k, squad, arenaFoes(k, tier), 0, wise).over !== 'won') return { round }
    round++
  }
  return { round, pay: pot }
}
for (const id of ['dome', 'arena', 'palace', 'pike', 'pyramid']) if (!only || only === id) for (const [name, forms] of Object.entries(TEAMS)) for (const wise of [false, true]) {
  const got = Array.from({ length: runs }, (_, n) => run(id, n, forms, wise)), pc = (f) => String(Math.round((100 * got.filter(f).length) / runs)).padStart(3) + '%'
  console.log(id.padEnd(8), name.padEnd(9), wise ? 'careful' : 'plain  ', 'floors', Array.from({ length: ROUNDS + 1 }, (_, i) => String(got.filter((x) => x.round === i).length).padStart(3)).join(''), ' reach 3:', pc((x) => x.round >= 3), ' to the end:', pc((x) => x.round === ROUNDS), id === 'pyramid' ? ` pays ${Math.round(got.reduce((s, x) => s + x.pay, 0) / runs)}` : '')
}
