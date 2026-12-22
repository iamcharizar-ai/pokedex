// A fuller made-up player than newcomer.mjs, for months rather than days: it collects, gives, picks, picnics, evolves, warms eggs, tries leaders, raids,
// follows legends, climbs the Tower and takes the leaders' challenges, all through ledger rows, ingest and the fold. Nothing real is read or written.
import { expected, moveNow, begin, step, usesLeft } from '../core/battle.ts'
import { FIRST, sealed } from '../core/adventure.ts'
import { BERRY_OF, LEGEND_KEYS } from '../core/economy.ts'
import { buildFacts } from '../core/facts.ts'
import { foldGame, leaderOf } from '../core/fold.ts'
import { keyForms, lairLevel, lairNumber } from '../core/quests.ts'
import { denPlace, raidFoe, raidNumber, STARS } from '../core/raid.ts'
import { evolveAt, levelOf } from '../core/rules.ts'
import { SPECIES } from '../core/species.ts'
import { threeFor, TRIAL_BADGES, TRIAL_IDS, winnersOf } from '../core/trials.ts'
import { favourId } from '../core/towns.ts'
import { leadsOf, setupOf } from '../core/trips.ts'
import { ingest } from '../src/lib/ingest.ts'
import { arenaTrip, entrant, gymTrip, levelled, monOf, trialMon, trialTrip, tripTo } from '../src/world/outing.ts'
import { gymNumber, readGymNumber } from '../core/gymfight.ts'
import { hunt, row } from './newcomer.mjs'
import { play as fight } from './player.mjs'

export const everyone = (g) => [g.partner, ...g.queue, ...g.graduates]
export const foldAt = (rows, config, day, look) => foldGame(buildFacts(ingest(rows, config, day)), look)
/** A raid as a plain player makes it: hits the wall with what works, blocks the heavy ones, Dynamax at the start. Returns what it chose. */
function raidActs(setup) {
  let b = begin(setup); const acts = []
  while (!b.over && acts.length < 80) {
    const kit = b.team[b.ti].kit, best = kit.map((id, i) => [i, usesLeft(b, 0, id) > 0 ? expected(b, 0, id).dmg : -1]).sort((p, q) => q[1] - p[1])[0][0], guard = kit.findIndex((id) => moveNow(b, 0, id).kind === 'guard')
    const a = b.mustSwitch ? 's' + b.team.findIndex((f) => f.hp > 0) : moveNow(b, 1, b.plan).kind === 'heavy' && guard >= 0 && !b.guardedLast[0] ? 'm' + guard : !b.raid.used ? 'd' + best : 'm' + best
    let s = step(b, a), did = a
    for (const x of ['m' + best, 'm0', 'run']) { if (s.ok) break; did = x; s = step(b, x) }
    acts.push(did); b = s.next
  }
  return acts
}
/** The three to send to a leader: a few dozen teams of the best nine tried in the head, on other dice than the real ones. */
function teamFor(g) {
  const top = everyone(g).sort((a, b) => b.xp - a.xp).slice(0, 9).map((m) => m.uid), can = []
  for (let a = 0; a < top.length; a++) for (let b = 0; b < top.length; b++) for (let c = b + 1; c < top.length; c++) if (a !== b && a !== c) can.push([top[a], top[b], top[c]])
  if (!can.length) return top.slice(0, 3)
  const score = (uids) => { const t = gymTrip(g, uids), k = readGymNumber(t.n); let ok = 0; for (let i = 1; i <= 2; i++) if (fight(setupOf({ ...t, n: gymNumber({ ...k, tries: k.tries + 400 + i }) }, true), false, false, 'timed').over === 'won') ok++; return ok }
  let best = top.slice(0, 3), most = score(best)
  for (const uids of can) { if (most === 2) break; const n = score(uids); if (n > most) { most = n; best = uids } }
  return best
}
/** One day of it. `memory` is the player's own (how long a leader has stood, whom it lost to). Returns the rows it wrote. */
export function playLong(rows, config, day, id = FIRST, memory = {}) {
  const mine = []; let min = 420
  const game = () => foldAt([...rows, ...mine], config, day)
  const act = (payload) => { const s = sealed(id, 'item_use', { uid: '', ...payload, n: `${day}-${min}` }); mine.push(row(s.type, day, s.payload, min++)) }
  const go = (trip) => act({ what: 'trip', to: JSON.stringify(trip) })
  let g = game()
  for (const h of g.held) act({ what: 'claim', to: h.key, ...(h.choice && day.charCodeAt(9) % 2 ? { item: '1' } : {}) })
  for (const t of Object.values(g.trips.towns)) if (t.now?.kind === 'give' && (g.inv[t.now.item] ?? 0) >= t.now.need) act({ what: 'favour', to: favourId(t.now) })
  if (g.today.garden?.waterMl > 0 && !g.today.garden.berry) act({ what: 'harvest', to: Object.values(g.trips.towns).map((t) => t.now).find((f) => f?.kind === 'give' && (g.inv[f.item] ?? 0) < f.need)?.item ?? Object.values(BERRY_OF)[day.charCodeAt(9) % 5] })
  if (g.today.garden?.meal && !g.today.garden.picnic) act({ what: 'picnic', uid: g.partner.uid })
  for (const m of [...g.queue, ...g.graduates]) { const r = SPECIES[m.form], at = evolveAt(SPECIES[m.base]?.x ?? 1, r?.s ?? 1); if (at !== null && r?.e?.length && levelOf(m.xp) >= at) act({ what: 'grow', uid: m.uid, to: r.e[0] }) }
  if (!g.egg) { const k = Object.keys(g.inv).find((x) => g.inv[x] > 0 && (/egg/.test(x) && x !== 'lucky-egg')); if (k) act({ what: 'warm', item: k }) }
  if (!g.trips.quests.now) { const k = Object.keys(LEGEND_KEYS).find((x) => (g.inv[x] ?? 0) > 0), form = k && (keyForms(k).find((x) => !g.dex[x]?.own) ?? keyForms(k)[0]); if (k) act({ what: 'quest', item: k, to: form }) }
  const done = { gym: false, raid: false, trial: false, lair: false, tower: false }
  const weekday = new Date(day + 'T12:00:00Z').getUTCDay()
  for (let k = 0; k < 24; k++) {
    g = game(); const t = g.trips, three = everyone(g).sort((a, b) => b.xp - a.xp).slice(0, 3).map((m) => m.uid), tower = t.arena.tower
    // a run under way costs nothing more
    if (tower.round > 0 || (!done.tower && t.bank > 0 && weekday === 6 && t.doors?.frontier.open !== false && t.badges >= 3 && three.length === 3)) {
      done.tower = true
      const squad = tower.squad ?? three.map((u) => levelled(monOf(g, u))), trip = arenaTrip(g, 'tower', squad); trip.acts = fight(setupOf(trip, true), false, true); go(trip); continue
    }
    if (t.bank < 1) break
    const leader = leaderOf(g.league.index, g.league.slot), who = `${g.league.lap}:${g.league.index}:${g.league.slot}`
    if (memory.who !== who) { memory.who = who; memory.since = day; memory.lost = 0 }
    if (!done.gym && leader && !g.league.waiting && (g.league.hp <= 0 || (Date.parse(day) - Date.parse(memory.since)) / 864e5 >= 7)) {
      done.gym = true; const trip = gymTrip(g, teamFor(g)); trip.acts = fight(setupOf(trip, true), false, true, 'timed'); go(trip); memory.lost++; memory.most = Math.max(memory.most ?? 0, memory.lost); continue
    }
    const q = t.quests.now
    if (!done.lair && q && q.signs >= q.need && t.open.includes(q.place)) {
      done.lair = true
      const trip = { v: 1, n: lairNumber(q.id, q.tries), place: q.place, way: 0, hp: q.hp, squad: three.map((u) => entrant(g, monOf(g, u))), foes: [{ uid: 'wild', form: q.form, lv: lairLevel(t.best) }], edges: t.edges, acts: [], ...(g.dex[q.form]?.own ? { owned: true } : {}) }
      trip.acts = hunt(setupOf(trip, false), true); go(trip); continue
    }
    if (!done.trial && t.badges >= TRIAL_BADGES && weekday % 2) {
      done.trial = true
      const w = { winners: winnersOf(t.trials) }, mons = everyone(g).sort((a, b) => b.xp - a.xp).map(trialMon), can = TRIAL_IDS.filter((x) => !t.trials.won[x]).map((x) => [x, threeFor(x, mons, w)]).filter(([, l]) => l)
      if (can.length) { const [x, l] = can[t.trials.tries % can.length], trip = trialTrip(g, x, l); trip.acts = fight(setupOf(trip, true), false, true, 'timed'); go(trip); continue }
    }
    if (!done.raid && t.doors?.boss.open !== false && t.raid.stars < STARS && three.length === 3) {
      done.raid = true; const key = { week: t.raid.week, star: t.raid.stars }, foe = raidFoe(key, t.best), trip = { v: 1, n: raidNumber(day, t.raid.stars, t.raid.tries), place: denPlace(foe.form), way: 0, squad: three.map((u) => entrant(g, monOf(g, u))), foes: [foe], edges: t.edges, acts: [] }
      trip.acts = raidActs(setupOf(trip, true)); go(trip); continue
    }
    const of = (type) => everyone(g).filter((m) => [SPECIES[m.form].t, SPECIES[m.form].t2].includes(type)).sort((a, b) => b.xp - a.xp)[0]
    // a type a town asks to see is only worth a detour once you have one
    const asks = Object.values(t.towns).map((x) => x.now).filter((x) => x && (x.kind !== 'bring' || of(x.type))), near = asks.filter((x) => x.place && t.open.includes(x.place)), f = near[t.n % Math.max(1, near.length)], wants = asks.filter((x) => x.kind === 'win' || x.kind === 'bring'), want = wants[t.n % Math.max(1, wants.length)]
    const place = q && q.signs < q.need && t.open.includes(q.place) ? q.place : f?.place ?? t.open[(t.n * 7) % t.open.length], pace = t.wind.bank > 0 ? (t.n % 2 ? 'far' : 'roads') : undefined
    const leads = leadsOf(place, t.n, { regions: g.regions, badges: t.badges, own: (x) => Boolean(g.dex[x]?.own), best: t.best }, pace === 'far')
    const pick = (kind) => [0, 1, 2].find((w) => leads[w].kind === kind), fresh = [0, 1, 2].find((w) => leads[w].kind === 'wild' && !g.dex[leads[w].foes[0]?.form]?.own)
    const way = (f?.kind === 'meet' ? pick('wild') : want?.kind === 'win' ? pick('trainer') : fresh) ?? fresh ?? pick('trainer') ?? 0, lead = leads[way]
    // somebody of the type a town asks to see goes along
    const kin = want?.kind === 'bring' ? of(want.type) : null
    const squad = kin && !three.includes(kin.uid) ? [kin.uid, ...three.slice(0, 2)] : kin ? [kin.uid, ...three.filter((u) => u !== kin.uid)] : [...new Set([three[0], ...everyone(g).filter((m) => !m.graduated).sort((a, b) => b.xp - a.xp).slice(0, 8).reverse().map((m) => m.uid), ...three])].slice(0, 3)
    const trip = tripTo(g, squad, place, way, lead, pace)
    if (lead.kind !== 'find') trip.acts = lead.kind === 'trainer' ? fight(setupOf(trip, true), false, true) : hunt(setupOf(trip, false), true, t.best < 10)
    go(trip)
  }
  return mine
}
