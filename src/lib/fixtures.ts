// Canned ledgers, so every screen can be seen without your real data.
//
//   ?fixture=empty   a new device: nothing ticked yet
//   ?fixture=week    eleven ordinary days: a wild Pokemon half worn down, rewards to collect
//   ?fixture=late    five months in: evolutions, trained Pokemon, feats, an egg, a chest
//   ?fixture=boss    a full party in a boss week, with the boss weak enough to throw at
//   ?fixture=forge   eight months of full days: a trained Best Friend, shards of every colour, two facets already set
//   add &band=<score> to give any of them a band: fourteen measured nights, the last one scoring that (0 to 100); &band=wait is a band whose reading for this morning has not arrived
//   add &shelve=guitar to take that kind of work off the Life OS list from today: the shop, feats and the boss's task for it go out of sight
//   add &cardio=run (or none) to any of them: a fortnight of steps and recorded cardio from the band, the last run today; none is read, and no session
//   add &journey=off to any of them for a game that has not begun the journey (version 24): the rules and the screens from before it
//   add &news to any of them to have everything recent told again (reveals, toasts, chests)
//
// A fixture is a list of ordinary ledger events (a habit library, ticks, things
// bought and used) and a date to treat as today. The game is folded from it
// exactly as it is from the real ledger, so a fixture cannot show a state the
// rules cannot reach. While one is loaded the ledger is switched off and this
// device's own memory is kept apart (lib/fixture-boot.ts): nothing is read from
// or written to your real game.
//
// Pure TypeScript with no browser in it, so tools/fixtures.test.mjs can fold
// every fixture and fail when a rules change leaves one showing nothing.
import { BOSS_DAY_EVENT, CARD_EVENT, type BossCard } from '../../core/boss.ts'
import { BERRY_OF, rng } from '../../core/economy.ts'
import { JOURNEY } from '../../core/journey.ts'
import { recipeOf } from '../../core/v23.ts'
import { USE_EVENT } from '../../core/events.ts'
import { addDays, mondayOf } from '../../core/facts.ts'
import { GAME_START, START_SPECIES, tagOf } from '../../core/rules.ts'
import type { LedgerEvent } from '../linked/arbor-model.ts'

export const FIXTURES = ['empty', 'week', 'late', 'boss', 'max', 'forge', 'kit', 'lair', 'mega', 'fresh', 'care'] as const
export type FixtureName = (typeof FIXTURES)[number]
export interface Fixture {
  name: FixtureName
  /** the day the app treats as today */
  today: string
  /** what it is for, in a line */
  note: string
  config: LedgerEvent
  events: LedgerEvent[]
  /** `fresh`: which day of the new adventure this is; 0 is the evening before, in the old game */
  day?: number
}

const DEVICE = 'fixture'
const PILLARS = ['leetcode-coding', 'gym', 'woodshed-guitar', 'arbor-morning']
const SLEEP = 'sleep-before-10'
const CHORES = ['make-bed', 'drink-water', 'read-20', 'tidy-desk', 'floss', 'stretch', 'journal', 'vitamins', 'walk', 'plan-tomorrow']
const HABITS = [
  { id: 'leetcode-coding', name: 'LeetCode', emoji: '💻', tier: 'pillar' },
  { id: 'gym', name: 'Gym', emoji: '🏋️', tier: 'pillar' },
  { id: 'woodshed-guitar', name: 'Woodshed', emoji: '🎸', tier: 'pillar' },
  { id: 'arbor-morning', name: 'Arbor', emoji: '🌳', tier: 'pillar' },
  { id: SLEEP, name: 'Sleep by 10', emoji: '🌙', tier: 'core' },
  ...CHORES.map((id, i) => ({ id, name: id.replace(/-/g, ' '), emoji: '•', tier: i < 3 ? 'standard' : 'basic' })),
]

const at = (day: string, hour: number, min = 0): string => `${day}T${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}:00.000Z`
const ev = (type: string, day: string, payload: LedgerEvent['payload'], hour = 12, min = 0): LedgerEvent => ({ device: DEVICE, at: at(day, hour, min), day, type, payload })
const config = (): LedgerEvent => ev('config', GAME_START, { habits: JSON.stringify(HABITS.map((h) => ({ ...h, spans: [{ from: '1970-01-01', to: null }] }))) }, 0)
const tick = (day: string, id: string, n: number): LedgerEvent => ev('tick', day, { habitId: id, at: at(day, 7 + (n % 14), (n * 7) % 60) }, 7 + (n % 14), (n * 7) % 60)
const use = (day: string, what: string, item: string, to?: string, hour = 20): LedgerEvent => ev(USE_EVENT, day, { ...(item ? { item } : {}), uid: '', what, ...(to ? { to } : {}), n: `${day}${what}${item}` }, hour)

/** One day's ticks: how many pillars (in order), whether sleep, and what share of the chores. */
function day(d: string, pillars: number, sleep: boolean, chores: number): LedgerEvent[] {
  const ids = [...PILLARS.slice(0, pillars), ...(sleep ? [SLEEP] : []), ...CHORES.slice(0, Math.round(CHORES.length * chores))]
  return ids.map((id, n) => tick(d, id, n))
}
/** `n` days from the start, each shaped by a seeded roll so a fixture is the same every time it is built. */
function days(n: number, seed: string, shape: (r: number, i: number) => [number, boolean, number]): LedgerEvent[] {
  const r = rng(seed)
  const out: LedgerEvent[] = []
  for (let i = 0; i < n; i++) out.push(...day(addDays(GAME_START, i), ...shape(r(), i)))
  return out
}

function week(): Fixture {
  const n = 10
  const today = addDays(GAME_START, n)
  const events = days(n, 'fixture:week', (r, i) => (i === 3 ? [0, false, 0.2] : r < 0.25 ? [1, false, 0.5] : r < 0.7 ? [2, true, 0.7] : [3, true, 0.9]))
  // today so far: two pillars and most of the chores, so the scene has something happening
  events.push(...day(today, 2, false, 0.6))
  return { name: 'week', today, note: 'Eleven ordinary days: a wild Pokemon half worn down, rewards waiting in Collect.', config: config(), events }
}

function late(): Fixture {
  const n = 150
  const today = addDays(GAME_START, n)
  const events = days(n, 'fixture:late', (r, i) => (i % 23 === 11 ? [0, false, 0] : r < 0.12 ? [1, true, 0.6] : r < 0.45 ? [2, true, 0.8] : r < 0.8 ? [3, true, 0.9] : [4, true, 1]))
  // things done by hand along the way: a chest and an egg from the Rare shop, a berry fed, rewards collected each week
  for (let i = 30; i < n; i += 20) events.push(use(addDays(GAME_START, i), 'buy', 'chest', 'rare'))
  events.push(use(addDays(GAME_START, n - 4), 'buy', 'rare-egg', 'rare'))
  events.push(use(addDays(GAME_START, n - 1), 'buy', 'chest', 'rare', 21))
  events.push(...day(today, 3, true, 0.8))
  events.push(ev('vitals',today,{waterMl:1250,foodLogged:1}))
  return { name: 'late', today, note: 'Five months in: evolutions, trained Pokemon, feats, an egg warming, a chest just opened.', config: config(), events }
}

function boss(): Fixture {
  // long enough for a full party, then into the Wednesday of a boss week
  const monday = addDays(mondayOf(addDays(GAME_START, 420)), 7)
  const today = addDays(monday, 2)
  const n = Math.round((Date.parse(today + 'T12:00:00Z') - Date.parse(GAME_START + 'T12:00:00Z')) / 86400000)
  const events = days(n, 'fixture:boss', (r, i) => (i % 31 === 17 ? [1, false, 0.4] : r < 0.25 ? [3, true, 0.9] : [4, true, 1]))
  events.push(...day(today, 3, true, 0.8))
  const card: BossCard = {
    week: monday, species: 'dratini', form: 'dragonite', rarity: 'R', mega: false, level: 62,
    tasks: [
      { kind: 'gym', template: 'volume', target: 42, share: 0.3, text: 'Log 42 sets in Strong this week' },
      { kind: 'arbor', template: 'spread', target: 4, share: 0.25, items: ['l-sit', 'crow-pose', 'wall-handstand'], text: 'Practise L sit, Crow pose and Wall handstand on four days each' },
      { kind: 'shed', template: 'clean', target: 3, share: 0.2, items: ['alt-picking-1', 'pentatonic-box-1'], text: 'Log Alternate picking and Pentatonic box 1 Clean on three days each' },
      { kind: 'sleep', template: 'score', target: 4, share: 0.15, text: 'Four nights at 80 or more' },
      { kind: 'life', template: 'steady', target: 4, share: 0.1, text: 'Four days with three-quarters of your habits ticked' },
    ],
  }
  events.push(ev(CARD_EVENT, monday, { card: JSON.stringify(card) }, 6))
  const progress = [[0.35, 0.33, 0.33, 0.25, 0.25], [0.7, 0.6, 0.67, 0.5, 0.5], [1, 0.83, 0.83, 0.75, 0.75]]
  progress.forEach((p, i) => events.push(ev(BOSS_DAY_EVENT, addDays(monday, i), { p: JSON.stringify(p) }, 22)))
  return { name: 'boss', today, note: 'A full party in a boss week: three days of work on the card, and the boss weak enough to throw at.', config: config(), events }
}

const empty = (): Fixture => ({ name: 'empty', today: addDays(GAME_START, 9), note: 'A new device: a habit library and nothing ticked.', config: config(), events: [] })

function max():Fixture {
  const today='2026-12-23'
  const events:LedgerEvent[]=[]
  for(let i=-13;i<=0;i++) events.push(...day(addDays(today,i),4,true,1))
  for(const [i,m] of ['pursuit','focus','rush'].entries()) events.push(use(addDays(today,i-2),'technique','',m))
  return {name:'max',today,events,config:config(),note:'Max day after three different moves with a Frontier exhibition ready.'}
}
/** Eight months of full days, every berry to the starter: its Mega Stones can be made. Two facets of the first are set already. */
function forge(): Fixture {
  const n = 240, today = addDays(GAME_START, n), uid = `${START_SPECIES}.${GAME_START}`, stone = 'charizard-megax'
  const events = days(n, 'fixture:forge', () => [4, true, 1])
  for (let i = 5; i < n; i++) for (const item of Object.values(BERRY_OF)) events.push({ ...use(addDays(GAME_START, i), 'feed', item, undefined, 21), payload: { item, uid, what: 'feed', n: `${i}${item}` } })
  // rewards are collected as they come, so the shards are in the Bag
  events.push(...day(today, 3, true, 0.8))
  recipeOf(stone).slice(0, 2).forEach((item, i) => events.push({ ...use(addDays(today, -9 + i * 5), 'facet', item), payload: { item, uid, what: 'facet', to: `${stone}#${i}`, n: `facet${i}` } }))
  return { name: 'forge', today, events, config: config(), note: 'A trained Best Friend with a Mega Stone two facets full, and the shard for the third.' }
}
/** `forge`, with both of the starter's stones finished yesterday: a Mega to choose, and which. */
function mega(): Fixture {
  const f = forge(), eve = addDays(f.today, -1), uid = `${START_SPECIES}.${GAME_START}`, [x, y] = ['charizard-megax', 'charizard-megay']
  const row = (what: 'facet' | 'forge', to: string, hour: number, item = '') => ({ ...use(eve, what, item, undefined, hour), payload: { item, uid, what, to, n: `mega${hour}` } })
  const events = [...f.events, row('facet', `${x}#2`, 9, recipeOf(x)[2]), row('forge', x, 10), ...recipeOf(y).map((s, i) => row('facet', `${y}#${i}`, 11 + i, s)), row('forge', y, 15)]
  return { ...f, name: 'mega', events, note: 'Both of the starter’s Mega Stones finished, and a battle to choose them in.' }
}
/** The five months of `late`, gone on for longer and shopped for: things to hold, evolution stones and Rare Candies, and two teams with a name. */
function kit(): Fixture {
  const n = 210, today = addDays(GAME_START, n), eve = addDays(today, -1), events = days(n, 'fixture:late', (r, i) => (i % 23 === 11 ? [1, false, 0.5] : r < 0.4 ? [3, true, 0.9] : [4, true, 1]))
  for (const [i, id] of ['expert-belt', 'rocky-helmet', 'lucky-punch', 'soothe-bell', 'everstone', 'rare-candy', 'rare-candy'].entries()) events.push({ ...use(eve, 'buy', id, 'rare', 8), payload: { item: id, uid: '', what: 'buy', to: 'rare', n: `kit${i}` } })
  for (const id of ['fire-stone', 'water-stone', 'leaf-stone', 'thunderstone', 'moon-stone', 'sun-stone']) events.push(use(eve, 'buy', id, 'mart', 9))
  events.push(...day(today, 3, true, 0.8))
  return { name: 'kit', today, note: 'Seven months in, with things to hold, stones and candies in the Bag.', config: config(), events }
}
/** `kit`, with two months of looking after yourself behind it, for the contests. */
function care(): Fixture {
  const f = kit()
  return { ...f, name: 'care', note: 'Two months of looking after yourself, and the ribbons for it.', events: [...f.events, ...Array.from({ length: 60 }, (_, i) => { const d = addDays(f.today, -i), n = 60 - i; return { device: 'fixture', type: 'day_list', day: d, at: at(d, 22), payload: { care: JSON.stringify({ skin: n % 11 ? 1 : 0, smile: n % 3 ? 1 : 0.5, body: n % 9 ? 0.8 : 0.3, ...(n % 7 === 0 || n % 7 === 3 || n % 7 === 5 ? { hair: 1 } : {}) }) } } })] }
}
/** `kit`, on the trail of a legend: its three signs found and one try made, so it stands wounded in its lair. */
function lair(): Fixture {
  const f = kit(), eve = addDays(f.today, -1), uid = `${START_SPECIES}.${GAME_START}`, squad = [{ uid, form: 'charizard', lv: 50 }]
  const trip = (n: number, foe: string, lv: number, acts: string[], hour: number, more: object = {}) => ({ ...use(eve, 'trip', ''), at: at(eve, hour), payload: { uid: '', what: 'trip', to: JSON.stringify({ v: 1, n, place: 'shore', way: 0, squad, foes: [{ uid: 'wild', form: foe, lv }], edges: [], acts, ...more }), n: `lair${hour}` } })
  const events = [...f.events, { ...use(eve, 'quest', 'blue-orb', 'kyogre', 10), payload: { item: 'blue-orb', uid: '', what: 'quest', to: 'kyogre', n: 'lair' } }, ...[0, 1, 2].map((n) => trip(n, 'krabby', 12, ['run'], 11 + n)), trip(20_000_000_000, 'kyogre', 53, ['m0', 'm1', 'm0', 'run'], 15, { hp: 1 })]
  return { ...f, name: 'lair', events, note: 'Three signs of a legend found, and one try at it made.' }
}
/** What a made-up fortnight brings, each day by itself: pillars (in order), chores, steps, minutes of cardio, and last night's score. */
const FORTNIGHT: [number, number, number, number, number][] = [[2, 0.5, 7600, 0, 78], [1, 0.6, 9100, 22, 84], [1, 0.4, 6300, 0, 66], [0, 0, 3000, 0, 71], [2, 0.7, 8200, 0, 88], [1, 0.5, 10400, 31, 80], [3, 0.6, 7000, 0, 75]]
export const FRESH_DAYS = 21
/**
 * A new adventure over the five months of `late`, to be played: `day` 0 is the evening before, in the old game, with nothing chosen; from day 1 on it is the new
 * one, begun with `starter` unless `played` (what this page has done so far, kept by lib/fixture-boot.ts) says otherwise.
 */
export function freshFixture(day: number, starter: string, played: LedgerEvent[]): Fixture {
  const f = withJourney(late()), n = Math.max(0, Math.min(FRESH_DAYS, Math.floor(day) || 0)), today = addDays(f.today, n), events = [...f.events]
  for (let i = 1; i <= n; i++) {
    const d = addDays(f.today, i), [p, chores, steps, cardioMin, sleepScore] = FORTNIGHT[(i - 1) % FORTNIGHT.length]
    events.push(ev('vitals', d, { steps, cardioMin, sleepScore, waterMl: 1600, foodLogged: 1 }, 5), ...dayOf(d, p, false, chores))
    if (p > 1) events.push(ev('workout', d, { gear: JSON.stringify({ id: `fresh-${d}`, finishedAt: at(d, 9), routineId: 'd1-chest-delts', exercises: [{ exerciseId: 'bench', sets: [{ kg: 50 + i, reps: 8 }] }] }), at: at(d, 9) }, 9))
  }
  const mine = played.filter((e) => e.day <= today)
  if (n > 0 && !mine.some((e) => e.type === USE_EVENT && e.payload.what === 'adventure')) events.push({ ...ev(USE_EVENT, f.today, { uid: '', what: 'adventure', to: 'new', prev: 'first', item: starter, tz: 0, n: 'fresh' }, 12), inserted_at: at(f.today, 12) } as LedgerEvent)
  return { ...f, name: 'fresh', today, day: n, events: [...events, ...mine], note: n ? `Day ${n} of a new adventure. What you do is kept on this page only, for the days after it.` : 'The evening before: choose a new adventure on the trainer card.' }
}
const dayOf = day
const fresh = (): Fixture => freshFixture(1, 'charmander', [])
const BUILD: Record<FixtureName, () => Fixture> = { empty, week, late, boss, max, forge, kit, lair, mega, fresh, care }
export const isFixture = (x: string | null | undefined): x is FixtureName => typeof x === 'string' && (FIXTURES as readonly string[]).includes(x)
/** Fourteen nights a band measured, the last (this morning's) scoring `last`: Sleep becomes a pillar paid by the score, and the Last night section has something to show. */
function withBand(f: Fixture, last: number | null): Fixture {
  const events = [...f.events]
  for (let i = 0; i < 14; i++) {
    if (i === 13 && last === null) continue // this morning's reading has not arrived
    const day = addDays(f.today, i - 13)
    const score = i === 13 ? last! : [84, 71, 92, 66, 88, 79, 95, 58, 83, 90, 74, 86, 81][i]
    const sleepMin = Math.round(300 + score * 2.4)
    const deepMin = Math.round(sleepMin * 0.17), remMin = Math.round(sleepMin * 0.22), awakeMin = 24 + (100 - score)
    events.push(ev('vitals', day, { sleepScore: score, sleepMin, deepMin, remMin, lightMin: sleepMin - deepMin - remMin, awakeMin, bed: `${addDays(day, -1)}T22:${String(10 + (i * 7) % 40)}`, wake: `${day}T0${5 + (i % 3)}:${String((i * 11) % 60).padStart(2, '0')}` }, 7))
  }
  return { ...f, events }
}
/** Version 18: the same fixture with a kind of work archived in Life OS from yesterday (?shelve=guitar), to see what the game hides. */
function withShelved(f: Fixture, tag: string): Fixture {
  const habits = (JSON.parse(String(f.config.payload.habits)) as { id: string; spans: { from: string; to: string | null }[] }[])
    .map((h) => (tagOf(h.id) === tag ? { ...h, spans: [{ from: '1970-01-01', to: f.today }] } : h))
  return { ...f, config: { ...f.config, payload: { ...f.config.payload, habits: JSON.stringify(habits) } } }
}
/** A fortnight the band was worn: steps every day, and (for `run`) cardio on four days with today the last. `none`: the same with no session. */
function withCardio(f: Fixture, how: string): Fixture {
  const events = [...f.events]
  for (let i = 0; i < 14; i++) events.push(ev('vitals', addDays(f.today, i - 13), { steps: 5200 + ((i * 2713) % 6100), cardioMin: how === 'run' && [2, 6, 9, 13].includes(i) ? 28 + i : 0 }, 21))
  return { ...f, events }
}
/** The journey (core/journey.ts) began a few days before its today, or on 22 December for the later ones; `?journey=off` is a game from before it. */
function withJourney(f: Fixture): Fixture {
  const day = [addDays(f.today, -4), '2026-12-21'].sort()[0], row = { ...ev(USE_EVENT, day, { uid: '', what: JOURNEY, tz: 0, n: 'journey' }, 9), inserted_at: at(day, 9) }
  return { ...f, events: [...f.events, row] }
}
export const fixture = (name: string | null | undefined, band?: string | null, shelve?: string | null, cardio?: string | null, journey?: string | null): Fixture | null => {
  if (!isFixture(name)) return null
  if (name === 'fresh') return BUILD.fresh()
  const f0 = journey === 'off' ? BUILD[name]() : withJourney(BUILD[name]())
  const f1 = shelve ? withShelved(f0, shelve) : f0
  const f = cardio ? withCardio(f1, cardio) : f1
  if (band === 'wait') return withBand(f, null)
  const score = band === null || band === undefined || band === '' ? NaN : Number(band)
  return Number.isFinite(score) ? withBand(f, Math.max(0, Math.min(100, Math.round(score)))) : f
}
