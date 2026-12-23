// The first weeks of a new adventure, played by a plain player on a made-up life, through the same ledger rows, ingest and fold the apps use.
//   node tools/newcomer.mjs [light|steady|full] [bulbasaur|charmander|squirtle] [days]      what each day brings. Nothing real is read or written.
import { pathToFileURL } from 'node:url'
import { begin, catchChance, expected, step, usesLeft } from '../core/battle.ts'
import { FIRST, sealed } from '../core/adventure.ts'
import { DOORS } from '../core/doors.ts'
import { addDays, buildFacts } from '../core/facts.ts'
import { foldGame, leaderOf, nameOf } from '../core/fold.ts'
import { MOVE_LIST } from '../core/moves.ts'
import { levelOf } from '../core/rules.ts'
import { readGymNumber } from '../core/gymfight.ts'
import { favourId } from '../core/towns.ts'
import { leadsOf, setupOf } from '../core/trips.ts'
import { fixture } from '../src/lib/fixtures.ts'
import { ingest } from '../src/lib/ingest.ts'
import { gymTrip, tripTo } from '../src/world/outing.ts'
import { play as fight } from './player.mjs'

const PILLARS = ['leetcode-coding', 'gym', 'woodshed-guitar', 'arbor-morning'], CHORES = ['make-bed', 'drink-water', 'read-20', 'tidy-desk', 'floss', 'stretch', 'journal', 'vitamins', 'walk', 'plan-tomorrow']
/** A day of life: the pillars done (1 code, 2 gym, 3 guitar, 4 arbor), chores, steps, and what a band reads. */
export const LIVES = {
  // a comeback: something small most days, two days with nothing at all
  light: (i) => [{ p: [1], c: 3, steps: 5200 }, { p: [], c: 4, steps: 7400 }, { p: [3], c: 2, steps: 4100 }, { p: [], c: 0, steps: 1800 }, { p: [1], c: 5, steps: 6100 }, { p: [2], c: 3, steps: 8800 }, { p: [], c: 0, steps: 2500 }][i % 7],
  steady: (i) => [{ p: [1, 2], c: 5, steps: 7600 }, { p: [1], c: 6, steps: 9100 }, { p: [1, 4], c: 4, steps: 6300 }, { p: [], c: 0, steps: 3000 }, { p: [1, 2], c: 7, steps: 8200 }, { p: [3], c: 5, steps: 10400 }, { p: [1, 2, 3], c: 6, steps: 7000 }][i % 7],
  full: () => ({ p: [1, 2, 3, 4], c: 9, steps: 11000 }),
}
const stamp = (day, min) => `${day}T${String(6 + Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}:00.000Z`
export const row = (type, day, payload, min) => ({ id: `${day}-${type}-${min}`, device: 'newcomer', at: stamp(day, min), inserted_at: stamp(day, min), day, type, payload })
/** What really happened on a day, as rows. */
export function lived(day, l) {
  const at = (id, n) => row('tick', day, { habitId: id, at: stamp(day, 30 + n) }, 30 + n)
  const gym = l.p.includes(2) ? [row('workout', day, { gear: JSON.stringify({ id: `w-${day}`, finishedAt: stamp(day, 20), routineId: 'd1-chest-delts', exercises: [{ exerciseId: 'bench', sets: [{ kg: 60, reps: 8 }] }] }), at: stamp(day, 20) }, 20)] : []
  // `band: false`: the watch was not worn, and there is no reading at all
  const band = l.band === false ? [] : [row('vitals', day, { steps: l.steps, waterMl: l.water ?? 1500, foodLogged: 1, ...(l.cardio === undefined ? {} : { cardioMin: l.cardio }), ...(l.sleep === undefined ? {} : { sleepScore: l.sleep }) }, 1)]
  return [...band, ...gym, ...l.p.map((k, n) => at(PILLARS[k - 1], n)), ...CHORES.slice(0, l.c).map((id, n) => at(id, 10 + n))]
}
/** A trip against a wild one: hits hardest, blocks what it sees coming, throws when the chance is fair. */
/** `small`: at a low level the ball is thrown from half its health, for there is no time to do more. */
export function hunt(setup, catching, small = false) {
  let b = begin(setup), balls = 3; const acts = []
  for (let i = 0; i < 60 && !b.over; i++) {
    const kit = b.team[b.ti].kit, best = kit.map((id, k) => [k, usesLeft(b, 0, id) > 0 ? expected(b, 0, id).dmg : -1]).sort((x, y) => y[1] - x[1])[0][0], guard = kit.indexOf('protect')
    const a = b.mustSwitch ? 's' + b.team.findIndex((f) => f.hp > 0) : catching && balls > 0 && ((small && b.foes[0].hp * 2 <= b.foes[0].max) || b.worn || catchChance(b, 'poke-ball') > 0.42 || b.stays <= 2) ? (balls--, 'b:poke-ball') : b.worn ? 'run' : MOVE_LIST[b.plan].kind === 'heavy' && guard >= 0 && !b.guardedLast[0] ? 'm' + guard : 'm' + best
    const s = step(b, a); if (!s.ok) { acts.push('run'); b = step(b, 'run').next; continue }
    acts.push(a); b = s.next
  }
  return acts
}
/** Whether to try the leader now, as somebody sensible would: once level with their best, and after a loss not before having trained past it (or a couple of days on). */
export function readyFor(g) {
  if (g.trips.doors?.gym.open === false || g.league.waiting || !leaderOf(g.league.index, g.league.slot) || g.trips.best < g.league.level) return false
  const at = readGymNumber(g.league.n), last = g.trips.log.findLast((x) => { const k = x.gym && readGymNumber(x.n); return k && k.league === at.league && k.slot === at.slot && k.lap === at.lap })
  return !last || g.trips.best > last.gym.best || addDays(last.day, 2) <= g.today.day
}
/** One day played: everything waiting is collected, every trip spent, the leader tried when ready. Returns the rows it wrote. */
/** `roam`: goes round every open place in turn. */
export function playDay(rows, config, day, id = FIRST, stop = Infinity, roam = false) {
  const mine = []; let min = 600
  const game = () => foldGame(buildFacts(ingest([...rows, ...mine], config, day)))
  const act = (payload) => { const s = sealed(id, 'item_use', { uid: '', ...payload, n: `${day}-${min}` }); mine.push(row(s.type, day, s.payload, min++)) }
  let g = game()
  for (const h of g.held) act({ what: 'claim', to: h.key })
  const give = Object.values(g.trips.towns).map((t) => t.now).find((f) => f?.kind === 'give' && (g.inv[f.item] ?? 0) >= f.need); if (give) act({ what: 'favour', to: favourId(give) })
  let tried = false
  for (let k = 0; k < 14 && k < stop; k++) {
    g = game(); if (g.trips.bank < 1) break
    const all = [g.partner, ...g.queue, ...g.graduates].sort((a, b) => b.xp - a.xp), squad = all.slice(0, 3).map((m) => m.uid), t = g.trips
    let trip
    if (!tried && readyFor(g)) { tried = true; trip = gymTrip(g, squad); trip.acts = fight(setupOf(trip, true), false, true) }
    else {
      const f = Object.values(t.towns).map((x) => x.now).find((x) => x?.place && t.open.includes(x.place)), place = f?.place ?? t.open[(t.n * (roam ? 1 : 7)) % t.open.length]
      const leads = leadsOf(place, t.n, { regions: g.regions, badges: t.badges, own: (x) => Boolean(g.dex[x]?.own), best: t.best })
      const way = Math.max(0, [0, 1, 2].find((w) => leads[w].kind === 'wild' && !g.dex[leads[w].foes[0]?.form]?.own) ?? [0, 1, 2].find((w) => leads[w].kind === 'trainer') ?? 0), lead = leads[way]
      trip = tripTo(g, squad, place, way, lead)
      if (lead.kind !== 'find') trip.acts = lead.kind === 'trainer' ? fight(setupOf(trip, true), false, true) : hunt(setupOf(trip, false), true, t.best < 10)
    }
    act({ what: 'trip', to: JSON.stringify(trip) })
  }
  return mine
}
/** No past at all, on a day a new adventure could begin: every rules version so far is in force (an `empty` fixture is in October 2026, before several). */
export const NO_PAST = '2026-12-28'
export const pastOf = (name) => { const f = fixture(name); if (name === 'empty') return { ...f, today: NO_PAST }; if (f.today < NO_PAST) throw new Error(`${name} ends before today's rules`); return f }
/** `n` days of a new adventure begun over `past` (a fixture's whole ledger), day by day. */
export function newcomer({ life = 'steady', starter = 'charmander', n = 14, past = 'late', plays = true, roam = false } = {}) {
  const f = pastOf(past), eve = f.today, id = 'fresh', rows = [...f.events.map((e, i) => ({ id: `past-${String(i).padStart(5, '0')}`, inserted_at: e.at, ...e })), row('item_use', eve, { uid: '', what: 'adventure', to: 'new', prev: FIRST, item: starter, tz: 0, n: id }, 700)], days = []
  for (let i = 0; i < n; i++) {
    const day = addDays(eve, i + 1)
    rows.push(...lived(day, (typeof life === 'function' ? life : LIVES[life])(i)))
    if (plays) rows.push(...playDay(rows, f.config, day, id, Infinity, roam))
    days.push({ day, game: foldGame(buildFacts(ingest(rows, f.config, day))) })
  }
  return { rows, config: f.config, days, eve, id }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [life = 'steady', starter = 'charmander', n = '14'] = process.argv.slice(2), { days } = newcomer({ life, starter, n: Number(n) }); let seen = 0
  days.forEach(({ day, game: g }, i) => {
    const news = g.moments.slice(seen).filter((m) => !['level', 'appear', 'use'].includes(m.kind)); seen = g.moments.length
    console.log(`day ${i + 1}`.padEnd(7), `Lv ${levelOf(g.partner.xp)} ${nameOf(g.partner.form)}`.padEnd(18), `${1 + g.queue.length + g.graduates.length} with you`.padEnd(12), `badges ${g.trips.badges}`, `next Lv ${g.league.level}`.padEnd(11), `trips ${g.trips.log.filter((x) => x.day === day).length}, ${g.trips.bank} left`.padEnd(16), `coins ${g.wallet.coins}`.padEnd(11), `gems ${g.wallet.gems}`.padEnd(8), news.map((m) => (m.kind === 'door' ? `[${DOORS[m.id].name}]` : m.kind === 'catch' ? nameOf(m.form) : m.kind === 'feat' ? `"${m.name}"` : m.kind)).join(', '))
  })
}
