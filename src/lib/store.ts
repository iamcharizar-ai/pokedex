// The Pokedex reads the shared ledger and recomputes the game from it.
// Everything you see is earned in Life OS; the one thing written here is an
// item being used from the Bag.
import { useSyncExternalStore } from 'react'
import { BOSS_CARD_REV, BOSS_CARD_REV_V21, BOSS_DAY_EVENT, CARD_EVENT, bossDayChanged } from '../../core/boss.ts'
import { addDays, buildFacts, mondayOf, type DayFacts, type FactsInput } from '../../core/facts.ts'
import { newsKey, USE_EVENT, sleepOf, toldOf, toldPayload, type SleepNight } from '../../core/events.ts'
import { isOptIn, journeyFrom, journeyWaiting, optIn } from '../../core/journey.ts'
import { chooseNew, chooseOld, FIRST, isChoice, sealed, type Playing, type Starter } from '../../core/adventure.ts'
import { settled } from '../../core/order.ts'
import { mine, setMine } from './mine.ts'
import { foldGame, type Game, type Moment } from '../../core/fold.ts'
import { V18_START, V21_START, setScenesStart, setV22Start } from '../../core/rules.ts'
import type { LedgerEvent } from '../linked/arbor-model.ts'
import { deedsFrom, type Deed } from '../world/deeds.ts'
import { DAY_START_EVENT, dayStartsAt, localDate, wakingDay } from '../../core/day.ts'
import { createLedger, type LedgerStatus } from './ledger.ts'
import { measure, planCard } from './boss.ts'
import { FIXTURE, keepPlayed } from './fixture-boot.ts'
import { TYPES, read } from './ingest.ts'
import { keyOf } from './eventkey.ts'
import { note } from './toast.ts'

const env = import.meta.env
// a fixture is a canned ledger: the real one is never read or written while it is loaded
const OFF = env.VITE_SUPABASE_DISABLE === '1' || FIXTURE !== null
const URL_ = OFF ? '' : ((env.VITE_SUPABASE_URL as string | undefined) ?? '')
const KEY = OFF ? '' : ((env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? '')

/** The newest day Vitals has readings for. Absent until Vitals writes something: nothing here depends on it. */
export interface BodyDay {
  day: string
  sleepMin?: number
  steps?: number
  weightKg?: number
}
/** Where the habits are ticked. */
export const LIFEOS_URL: string = (env.VITE_LIFEOS_URL as string | undefined) ?? 'https://redesign-life-os-ui.vercel.app'

export interface View {
  /** day → the night that ended on it, as the band reported it */
  nights: Record<string, SleepNight>
  body: BodyDay | null
  game: Game
  facts: DayFacts[]
  status: LedgerStatus
  today: string
  /** the news already told, in this app or in Life OS (core/events.ts): what neither should tell again */
  told: Set<string>
  /** what Arbor's and Woodshed's evidence adds up to: worked out only when the journal or the morning asks */
  deeds: () => Deed[]
  /** which adventure this is (core/adventure.ts), and whether it rests: looked at, and nothing in it can be done */
  play: Playing<LedgerEvent>
}

const events: LedgerEvent[] = FIXTURE ? [...FIXTURE.events] : []
/** what the last compute read from the ledger: the boss is planned and measured from it (declared before the first compute below) */
let input: FactsInput | null = null
const seen = new Set<string>()
/**
 * The habit library, kept on this device so a reload has it at once. It is read apart from the ledger (pullConfig), and a game
 * folded without it is a different game: on 5 Nov 2026 it moved two badges a day and beat Erika, and that game was told as news.
 */
const CONFIG_KEY = 'pokedex.config.v1'
const keptConfig = (): LedgerEvent | undefined => {
  try { const v = JSON.parse(localStorage.getItem(CONFIG_KEY) ?? 'null'); return v && typeof v.at === 'string' && v.payload ? v as LedgerEvent : undefined } catch { return undefined }
}
let config: LedgerEvent | undefined = FIXTURE ? FIXTURE.config : OFF ? undefined : keptConfig()
/** The server has answered for the habit library at least once this visit (or failed to: offline, the kept copy stands). */
let configAsked = OFF || !URL_ || !KEY
/**
 * A fixture carries its own date; the real game uses the waking day (core/day.ts): after midnight it stays yesterday until the band
 * reads the night (a sleep score filed under the date), the day is started in Life OS, or the day's start time (two hours before you
 * usually wake). Life OS reads it the same way.
 */
const begun = (date: string): boolean => events.some((e) => e.day === date && (e.type === DAY_START_EVENT || (e.type === 'vitals' && typeof e.payload?.sleepScore === 'number')))
const todayISO = (): string => {
  if (FIXTURE) return FIXTURE.today
  const now = new Date()
  return wakingDay(now, begun, dayStartsAt(sleepOf(settled(events.filter((e) => e.type === 'vitals'))), localDate(now)))
}
let status: LedgerStatus = URL_ && KEY ? 'connecting' : 'off'
/** a resting adventure being looked at; null: the one being played */
let look: string | null = null
let view: View = compute()
const listeners = new Set<() => void>()

function compute(extra?: LedgerEvent): View {
  const now = read(extra ? [...events, extra] : events, config, todayISO(), look), play = now.play, today = play.today
  input = now.input
  setMine(play.id)
  const facts = buildFacts(input)
  const vit = events.filter((e) => e.type === 'vitals').sort((a, b) => (a.at < b.at ? -1 : 1))
  const last = vit.map((e) => e.day).sort().pop()
  let body: BodyDay | null = null
  if (last) {
    body = { day: last }
    for (const e of vit) if (e.day === last) for (const k of ['sleepMin', 'steps', 'weightKg'] as const) if (typeof e.payload[k] === 'number') body[k] = e.payload[k] as number
  }
  // until the habit library has been asked for, the game is still loading: nothing is drawn, told or auto-filled from a game without it
  const from = input
  let deeds: Deed[] | null = null
  return { deeds: () => (deeds ??= deedsFrom(from).filter((d) => !play.save?.starter || d.day >= play.save.spans[0].from)), play, nights: sleepOf(settled(vit)), body, game: foldGame(facts), facts, status: status === 'live' && !configAsked ? 'connecting' : status, today, told: toldOf(input.uses ?? []) }
}
function refresh(): void {
  view = compute()
  syncBoss()
  listeners.forEach((l) => l())
}

/** In the dev preview, `?v22` (or `?v22=2026-10-20`) turns version 22 on from that day, so its screens can be seen on a fixture. Never in the real game. */
if (env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('v22')) setV22Start(new URLSearchParams(location.search).get('v22') || '2000-01-01')

/** In the dev preview, `?scenes` (or `?scenes=2026-10-20`) turns scenes on from that day (it needs `?v22` too), so the shop and the Bag can be seen on a fixture. Never in the real game. */
if (env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('scenes')) setScenesStart(new URLSearchParams(location.search).get('scenes') || '2000-01-01')

/** In the dev preview, `?boss` brings a boss whatever the party is, so the screens can be seen. */
const FORCE_BOSS = env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('boss')
let bossBusy = false
/**
 * What this device has already written for the boss, and when. The ledger's rule is "the last one written for a day stands", and what
 * is last is decided by the order of the rows, not by who wrote it: two devices that measured a day differently each saw the other's
 * number standing, wrote its own, and never won, round and round (about nine thousand rows in two hours, 27 Oct 2026). So a device
 * never writes the same thing twice, and never more than BOSS_WRITES_PER_HOUR rows an hour, whatever the ledger says.
 */
const BOSS_WROTE_KEY = 'pokedex.bosswrote.v1', BOSS_WRITES_PER_HOUR = 12
function bossWrote(): { sent: Record<string, string>; at: number[] } {
  try { const v = JSON.parse(localStorage.getItem(mine(BOSS_WROTE_KEY)) ?? '{}'); return { sent: v.sent ?? {}, at: Array.isArray(v.at) ? v.at : [] } } catch { return { sent: {}, at: [] } }
}
function bossRemember(w: { sent: Record<string, string>; at: number[] }): void {
  try { localStorage.setItem(mine(BOSS_WROTE_KEY), JSON.stringify(w)) } catch { /* private mode: the in-page copy still holds for this visit */ }
}
let bossFor = FIRST
let bossMemory: { sent: Record<string, string>; at: number[] } | null = null
/**
 * The boss lives in the ledger: this week's card is written once (by whoever
 * opens the Pokedex first: the draw is seeded, so two devices write the same
 * one and the earlier stands), and each day's progress whenever it has changed.
 * Nothing is written until the ledger has been read, or a card could be drawn
 * for a week that already has one.
 */
function syncBoss(): void {
  // a fixture is frozen: its card and its days are part of it
  if (FIXTURE || bossBusy || status === 'connecting' || status === 'error' || !configAsked || !input) return
  const today = view.today, week = mondayOf(today), own = view.play.save
  // a week is measured from everything done in it, so it needs every day of it so far to be this adventure's: work is never counted in two
  if (view.play.resting || view.game.trips.doors?.boss.open === false) return
  if (own) for (let d = week; d <= today; d = addDays(d, 1)) if (!own.spans.some((s) => d >= s.from && (s.to === null || d < s.to))) return
  if (bossFor !== view.play.id) { bossMemory = null; bossFor = view.play.id }
  const wrote: LedgerEvent[] = []
  const mem = (bossMemory ??= bossWrote())
  const hourAgo = Date.now() - 3_600_000
  mem.at = mem.at.filter((t) => t > hourAgo)
  // what was written for other weeks is forgotten, so this does not grow
  for (const k of Object.keys(mem.sent)) if (k.slice(k.indexOf(':') + 1, k.indexOf(':') + 11) < week) delete mem.sent[k]
  const may = (key: string, payload: string): boolean => mem.sent[key] !== payload && mem.at.length + wrote.length < BOSS_WRITES_PER_HOUR
  let card = input.boss?.cards[week]
  // the week version 18 began had its card drawn by the old planner, which had one rare line to pick from and so brought the same boss again:
  // drawn once more by the new one, whatever is done on it (the work is measured from the raw events, so it carries over to the new card)
  // and version 21's weeks are drawn by its planner (core/boss.ts tasksV21): a card an older app drew for one of them (opened before the deploy) is drawn again
  const stale = Boolean(card) && ((week === V18_START && (card?.rev ?? 1) < BOSS_CARD_REV) || (week >= V21_START && (card?.rev ?? 1) < BOSS_CARD_REV_V21))
  if (!card || stale) {
    const before = Object.keys(input.boss?.cards ?? {}).filter((w) => w < week).length
    const drawn = planCard(week, today, view.game, input, events, before, FORCE_BOSS)
    if (drawn) {
      card = drawn
      const body = JSON.stringify(drawn)
      if (may(`card:${week}`, body)) { mem.sent[`card:${week}`] = body; wrote.push(act(CARD_EVENT, { card: body }, week)) }
    } else if (!card) return
  }
  for (let d = week; d <= today; d = addDays(d, 1)) {
    const p = measure(card, input, events, d)
    const body = JSON.stringify(p)
    if (bossDayChanged(input.boss?.days[d], p) && may(`day:${d}`, body)) { mem.sent[`day:${d}`] = body; wrote.push(act(BOSS_DAY_EVENT, { p: body }, d)) }
  }
  if (wrote.length) { mem.at.push(...wrote.map(() => Date.now())); bossRemember(mem) }
  if (!wrote.length) return
  bossBusy = true
  for (const ev of wrote) { seen.add(keyOf(ev)); events.push(ev) }
  view = compute()
  bossBusy = false
}

/** Only the newest habit library matters, and each one is a full copy: fetch just that row. */
async function pullConfig(): Promise<void> {
  if (!URL_ || !KEY) return
  try {
    // only a row newer than the one held: an unchanged library answers with an empty list, not the ~10 KB copy again
    const q = new URLSearchParams({ select: 'device,at,day,type,payload', type: 'eq.config', order: 'at.desc', limit: '1' })
    if (config?.at) q.set('at', `gt.${config.at}`)
    const res = await fetch(`${URL_.replace(/\/$/, '')}/rest/v1/events?${q}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } })
    if (!res.ok) return
    const [row] = (await res.json()) as LedgerEvent[]
    if (row && row.at !== config?.at) {
      config = row
      try { localStorage.setItem(CONFIG_KEY, JSON.stringify(row)) } catch { /* no storage: it is read again next visit */ }
      configAsked = true
      refresh()
    }
  } catch {
    /* offline: keep what we have */
  } finally {
    if (!configAsked) { configAsked = true; refresh() }
  }
}

const ledger = createLedger({
  url: URL_,
  key: KEY,
  app: 'pokedex',
  types: TYPES,
  // the game is a fold over the whole history: keep it on the device and read only what is new
  cache: true,
  // new rows (the band's night, a tick in Life OS) arrive by push; the poll is only a safety net while the socket is up
  realtime: true,
  onEvents: (fresh) => {
    // something done here is added at once, then comes back from the ledger: take it once
    for (const e of fresh) if (!seen.has(keyOf(e))) { seen.add(keyOf(e)); events.push(e) }
      // but the journey's row is waited for: its beginning is the server's stamp, which the copy made here does not have
      else if (e.inserted_at && (isOptIn(e) || isChoice(e))) { const mine = events.find((x) => keyOf(x) === keyOf(e)); if (mine) mine.inserted_at ??= e.inserted_at }
    refresh()
    void pullConfig()
  },
  onStatus: (s) => {
    status = s
    refresh()
  },
})

/** Written to the ledger as something done in the adventure on the screen, and in no other. */
const act = (type: string, payload: LedgerEvent['payload'], day: string): LedgerEvent => { const s = sealed(view.play.id, type, payload); const e = ledger.emit(s.type, s.payload, day); keepPlayed(e); return e }

let started = false
export function start(): void {
  if (started) return
  started = true
  void pullConfig()
  ledger.start()
  // with no ledger to wait for, the boss is planned and measured straight away
  refresh()
  // the day rolls over while the tab is open
  setInterval(() => {
    if (document.hidden) return // nobody is looking: the next visible minute catches up
    if (todayISO() !== view.today) refresh()
    else void pullConfig()
  }, 60_000)
}

/** Something chosen by hand: who is next, a branch, who leads, which form shows. None of it costs anything from version 4; `item` is only sent for a stone spent under version 3. */
/**
 * Asked first: would the game be any different? The rules ignore whatever does not apply (core/fold.ts `spend`), and until 10 Nov 2026
 * the screen was never told: a Rare Candy tapped seven times on a Pokemon that could not take one made the sound and did nothing.
 * So the action is folded here before it is written. One that would change nothing is not written at all, and the reason is said.
 * Returns whether it was done.
 */
export function useItem(item: string, uid: string, what: string, to?: string): boolean {
  const payload = { ...(item ? { item } : {}), uid, what, ...(to ? { to } : {}), n: Math.random().toString(36).slice(2, 10) }
  if (view.play.resting) { note('This adventure is resting. Go back to it to play on.', true); return false }
  const trial: LedgerEvent = { device: 'trial', at: new Date().toISOString(), day: view.today, ...sealed(view.play.id, USE_EVENT, payload) }
  const kept = input, would = compute(trial)
  if (digestOf(would.game) === digestOf(view.game)) {
    input = kept
    // arranging the same way again is not worth a word; anything else is
    if (!QUIET.has(what)) note(REFUSED[what] ?? 'Nothing happened: that cannot be done right now.', true)
    return false
  }
  const ev = act(USE_EVENT, payload, view.today)
  seen.add(keyOf(ev))
  events.push(ev)
  // the game with it done has just been worked out, to ask whether it changes anything: it is the game now, not worked out again
  view = would
  syncBoss()
  listeners.forEach((l) => l())
  return true
}
/**
 * Record news as told, so Life OS does not tell it again (and this app does not tell what Life OS told). One row for the lot; what is already
 * told is left out, and nothing is written when nothing is left. It changes nothing in the game, so it skips the trial fold useItem makes.
 */
export function markTold(keys: string[]): void {
  const payload = toldPayload(keys, view.told)
  if (!payload || view.play.resting) return
  const ev = act(USE_EVENT, payload, view.today)
  seen.add(keyOf(ev))
  events.push(ev)
  // it changes nothing in the game, so the game is not worked out again for it
  view = { ...view, told: new Set([...view.told, ...keys]) }
  listeners.forEach((l) => l())
}
/**
 * News a screen has just played itself (a catch at the end of a fight, an evolution on a Pokemon's page): told, so nothing tells it again.
 * `was`: the game as it stood before; `kinds`: what the screen showed.
 */
export function tellNew(was: Game, kinds: readonly Moment['kind'][]): void {
  const had = new Set(was.moments.map(newsKey))
  markTold(view.game.moments.filter((m) => kinds.includes(m.kind)).map(newsKey).filter((k) => !had.has(k)))
}
/** Where the journey (core/journey.ts) stands on this ledger. */
export interface JourneyState { /** its first day, once the server has taken the choice */ from: string | null; /** chosen here or elsewhere, and not stamped yet */ waiting: boolean; /** it can be chosen now: the ledger has answered and nothing is chosen */ can: boolean }
export const journeyState = (): JourneyState => { const from = journeyFrom(events), waiting = journeyWaiting(events); return { from, waiting, can: !from && !waiting && view.play.id === FIRST && !view.play.resting && (FIXTURE !== null || (status === 'live' && configAsked)) } }
/** Begin the journey: one row, once, for every app and device. It opens the morning after the server has it, and cannot be taken back. */
export function beginJourney(): boolean {
  if (!journeyState().can) return false
  const payload = { ...optIn(new Date()), n: Math.random().toString(36).slice(2, 10) }
  const ev = ledger.emit(USE_EVENT, payload, view.today)
  // a fixture has no server to stamp it
  if (FIXTURE) (ev as LedgerEvent).inserted_at = `${view.today}T12:00:00.000Z`
  seen.add(keyOf(ev))
  events.push(ev)
  refresh()
  return true
}
/** Whether another adventure can be chosen now: the ledger has answered, and no choice is on its way to it. */
export const canChoose = (): boolean => !view.play.all.waiting && (FIXTURE !== null || (status === 'live' && configAsked))
function choose(payload: LedgerEvent['payload']): boolean {
  if (!canChoose()) return false
  const today = todayISO(), ev = ledger.emit(USE_EVENT, payload, today) as LedgerEvent
  if (FIXTURE) { ev.inserted_at = `${today}T12:00:00.000Z`; keepPlayed(ev) }
  seen.add(keyOf(ev))
  events.push(ev)
  look = null
  refresh()
  return true
}
/** Begin a new adventure tomorrow morning, beside the one being played: that one is kept as it is and can be gone back to. */
export const beginAdventure = (starter: Starter): boolean => choose({ ...chooseNew(view.play.all.head, starter, new Date()) })
/** Go back to an adventure there is already, tomorrow morning; or keep the one being played, when another was to open. */
export const returnTo = (id: string): boolean => id !== view.play.all.head && choose({ ...chooseOld(view.play.all.head, id, new Date()) })
/** Look at a resting adventure as it was left; null: back to the one being played. Nothing is written. */
export function lookAt(id: string | null): void { look = id; refresh() }
/** What an action can change, as one string: every day but the last is history, which no action today rewrites. */
const digest = (g: Game): string => JSON.stringify({ ...g, days: g.days.length })
const digests = new WeakMap<Game, string>()
const digestOf = (g: Game): string => { let d = digests.get(g); if (d === undefined) { d = digest(g); digests.set(g, d) } return d }
/** Actions that only arrange or choose: one that leaves things as they are is dropped without a word. */
const QUIET = new Set(['kit', 'nick', 'team', 'study', 'aim', 'theme', 'show', 'next', 'move', 'hold', 'room', 'story', 'starter'])
/** Why the rules ignored it, in the player's words. */
const REFUSED: Record<string, string> = {
  candy: 'That Pokemon cannot take a Rare Candy: it has no level left to gain.',
  feed: 'Nothing happened: it has all the hearts it can hold, or the berry is gone.',
  throw: 'Nothing to throw at: there is no wild Pokemon in front of you, or the ball is gone.',
  buy: 'Not bought: you cannot afford it, it is sold out today, or it is yours already.',
  vitamin: 'That Pokemon has had all it can take of that vitamin.',
  evolve: 'That item does not evolve this Pokemon.',
  fossil: 'Not revived: the fossil is gone, or the Lab asks for more coins than you have.',
  forge: 'Not forged: it takes the Key Stone and three shards of three different colours.',
  train: 'Not trained: not enough marks, or that mastery is full.',
  lead: 'That Pokemon cannot lead right now.',
  claim: 'That reward has been collected already.',
  wish: 'Another Pokemon is already on its way: the incense is kept.',
  honey: 'Another Pokemon is already on its way: the Honey is kept.',
  summon: 'Another Pokemon is already on its way: the key is kept.',
  repel: 'A Max Repel is already on this Pokemon, or there is none in front of you.',
  revive: 'The leader has won nothing back: the Revive is kept.',
  guard: 'A Guard Spec is already standing guard.',
  boost: 'That boost is already on today.',
  warm: 'The Nursery already has an egg.',
  trip: 'That trip was already made, perhaps on another device.',
  grow: 'It cannot evolve right now.',
  facet: 'That shard is not in your Bag any more, or the place is taken.',
  unfacet: 'There is nothing in that place.',
  sell: 'Nothing to sell.',
}

export const useView = (): View =>
  useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => view)

/** Sprites are served by this site, next to the app. */
export { spritePath } from '../../core/fold.ts'
