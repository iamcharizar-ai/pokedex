// What a player does between trips: buys, gives things to hold, feeds, sets shards and forges; and the seven halls of the Frontier. For tools/long-player.mjs.
// Every purchase, shard and forging is looked at before and after, and what does not add up is written into `wrong`. Nothing real is read or written.
import { ARENA_IDS, ARENAS, arenaSquadOk, DOME_FIGHTS, prepared, rentals, roomOf, ROUNDS, hallTier } from '../core/arena.ts'
import { BERRY_OF, COMET_SHARD, FORGE_COINS, HELD_V22, MART_V22, RARE_V24, SHARDS } from '../core/economy.ts'
import { FACETS, facetKey, facetsFull, placeFor } from '../core/facets.ts'
import { gearHelps } from '../core/gear.ts'
import { HEART_CAP, levelOf } from '../core/rules.ts'
import { SPECIES } from '../core/species.ts'
import { setupOf } from '../core/trips.ts'
import { arenaTrip, levelled, roomTrip, temper } from '../src/world/outing.ts'
import { play as fight } from './player.mjs'

const heartsOf = (m) => (m.together ?? 0) + (m.fed ?? 0), all = (g) => [g.partner, ...g.queue, ...g.graduates], best = (g) => all(g).sort((a, b) => b.xp - a.xp)
const KINDS = [...SHARDS, COMET_SHARD]
/** Every shard there is, wherever it is: in the Bag, set in a stone, or in a forged one. */
export const shardsOf = (g) => KINDS.reduce((n, k) => n + (g.inv[k] ?? 0), 0) + all(g).reduce((n, m) => n + Object.values(m.facets ?? {}).flat().filter(Boolean).length + (m.megas?.length ?? 0) * FACETS, 0)
/** Things to hold of which there is more than one. */
export const heldTwice = (g) => Object.keys(HELD_V22).filter((id) => (g.inv[id] ?? 0) + all(g).filter((m) => m.held === id).length > 1)

/** One round of errands. `game()` reads the ledger as it stands, `act` writes to it; `seen` counts what was done over the whole life. */
export function errands(game, act, seen, wrong) {
  let g = game(); const count = (k) => { seen[k] = (seen[k] ?? 0) + 1 }
  // ── the Mart: something to hold first, then balls, now and then a chest; never the last of the money
  if (g.trips.doors?.dewfall.open !== false) for (let i = 0; i < 2; i++) {
    const own = (id) => (g.inv[id] ?? 0) > 0 || all(g).some((m) => m.held === id)
    const hold = RARE_V24.find((o) => o.item in HELD_V22 && o.item !== 'everstone' && !own(o.item) && o.gems <= g.wallet.gems - 40), ball = MART_V22.find((o) => o.item === 'great-ball' && (g.inv['great-ball'] ?? 0) < 5 && o.coins <= g.wallet.coins - FORGE_COINS / 3), chest = MART_V22.find((o) => o.item === 'chest' && o.coins <= g.wallet.coins - 2 * FORGE_COINS)
    const [shop, o] = hold ? ['rare', hold] : ball ? ['mart', ball] : chest ? ['mart', chest] : []; if (!o) break
    act({ what: 'buy', item: o.item, to: shop }); const after = game()
    if (o.item !== 'chest' && (after.wallet.coins !== g.wallet.coins - (o.coins ?? 0) || after.wallet.gems !== g.wallet.gems - (o.gems ?? 0) || (after.inv[o.item] ?? 0) !== (g.inv[o.item] ?? 0) + 1)) wrong.push(`buying ${o.item} for ${o.coins ?? o.gems}: ${g.wallet.coins}/${g.wallet.gems} became ${after.wallet.coins}/${after.wallet.gems}`)
    if (o.item === 'chest' && after.wallet.coins < g.wallet.coins - o.coins) wrong.push('a chest cost more than its price')
    count('buy'); g = after
  }
  // ── to hold: whatever helps, on whoever fights and has nothing
  for (const id of Object.keys(HELD_V22)) if ((g.inv[id] ?? 0) > 0) { const m = best(g).slice(0, 4).find((x) => !x.held && gearHelps(id, x.form, Boolean(x.graduated)) && (id !== 'everstone' || x.uid !== g.partner.uid)); if (m) { act({ what: 'equip', uid: m.uid, to: id }); count('equip'); g = game(); if (all(g).find((x) => x.uid === m.uid)?.held !== id) wrong.push(`${id} did not go to ${m.form}`) } }
  // ── hearts: the berries nobody has asked for, to one who could be Mega Evolved, else the partner
  const stone = best(g).find((m) => (SPECIES[m.form].m ?? []).some((x) => !m.megas?.includes(x))), dear = stone && heartsOf(stone) < HEART_CAP ? stone : g.partner
  if (heartsOf(dear) < HEART_CAP) { let n = 0; for (const b of Object.values(BERRY_OF)) for (let left = (g.inv[b] ?? 0) - 6; left > 0 && n < 3; left--, n++) { act({ what: 'feed', item: b, uid: dear.uid }); count('feed') } }
  // ── the Forge: any shard that fits, at once; the stone when it is whole and its owner ready
  g = game()
  if (stone && g.trips.doors?.forge.open !== false) {
    const mega = SPECIES[stone.form].m.find((x) => !stone.megas?.includes(x))
    for (let i = 0; i < FACETS; i++) {
      const m = all(g).find((x) => x.uid === stone.uid), kind = KINDS.find((k) => (g.inv[k] ?? 0) > 0 && placeFor(mega, m.facets?.[mega], k) >= 0); if (!kind) break
      const was = shardsOf(g); act({ what: 'facet', item: kind, uid: m.uid, to: facetKey(mega, placeFor(mega, m.facets?.[mega], kind)) }); g = game(); count('facet'); if (shardsOf(g) !== was) wrong.push(`setting a ${kind}: ${was} shards became ${shardsOf(g)}`)
    }
    const m = all(g).find((x) => x.uid === stone.uid)
    if (g.keyStone && facetsFull(m.facets?.[mega]) && m.graduated && heartsOf(m) >= HEART_CAP && g.wallet.coins >= FORGE_COINS) {
      act({ what: 'forge', uid: m.uid, to: mega }); const after = game(), now = all(after).find((x) => x.uid === m.uid); count('forge')
      if (!now.megas?.includes(mega) || after.wallet.coins !== g.wallet.coins - FORGE_COINS || shardsOf(after) !== shardsOf(g) || now.facets?.[mega]) wrong.push(`forging ${mega}: ${g.wallet.coins} became ${after.wallet.coins}, ${shardsOf(g)} shards ${shardsOf(after)}`)
      act({ what: 'forge', uid: m.uid, to: mega }); if (game().wallet.coins !== after.wallet.coins) wrong.push(`${mega} was paid for twice`)
    }
  }
}

/** The hall to try today, when there is one: another every time. */
export const hallFor = (g, n) => { const open = ARENA_IDS.filter((id) => g.trips.badges >= ARENAS[id].badges); return open.length && g.trips.doors?.frontier.open !== false && all(g).length >= 4 ? open[n % open.length] : null }
/** One floor of a hall, as a plain player takes it: the trip to send, or null when there are not three who may go. */
export function floor(g, id) {
  const s = g.trips.arena[id], legend = (m) => (SPECIES[SPECIES[m.form].b ?? m.form] ?? SPECIES[m.form]).r === 'L', mons = [...best(g).filter((m) => !legend(m)), ...best(g).filter(legend)]
  if (id === 'pike' || id === 'pyramid') {
    const use = [], ready = () => (s.squad ? prepared(s, use) : null)
    for (const f of s.pack ?? []) { const e = ready().squad.find((x) => prepared(s, [...use, [f, x.uid]])); if (e) use.push([f, e.uid]) }
    const squad = [...(ready()?.squad ?? mons.slice(0, 3).map(levelled))].sort((a, b) => (b.hp ?? 1) - (a.hp ?? 1)), way = s.round === ROUNDS - 1 ? 0 : (s.run + s.round) % 3
    // deep enough and hurt: the pot is worth more than another floor
    if (id === 'pyramid' && s.round > 3 && squad.reduce((n, e) => n + (e.hp ?? 1), 0) < 1) return { ...roomTrip(g, id, squad, 0), foes: [], acts: ['out'] }
    const t = roomTrip(g, id, squad, way, use); if (roomOf({ id, run: s.run, round: s.round }, way, hallTier(s)).foes.length) t.acts = fight(setupOf(t, true), false, true)
    return t
  }
  const temperOf = (m) => ({ ...levelled(m), ...(id === 'palace' ? { mood: temper(m) } : {}) })
  const squad = id === 'factory' ? (s.squad ? (s.offer.length && s.round % 2 ? [...s.squad.slice(0, 2), s.offer[0]] : s.squad) : rentals(s.run).slice(0, 3)) : id === 'dome' ? mons.filter((m) => (s.used?.[m.uid] ?? 0) < DOME_FIGHTS).sort((a, b) => (s.used?.[a.uid] ?? 0) - (s.used?.[b.uid] ?? 0)).slice(0, 3).map(temperOf) : s.squad ?? mons.slice(0, 3).map(temperOf)
  if (!arenaSquadOk(id, s, squad, () => true)) return null
  const t = arenaTrip(g, id, squad); t.acts = fight(setupOf(t, true), false, true, 'timed'); return t
}
