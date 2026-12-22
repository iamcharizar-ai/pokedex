// What is news in the new world: how big each thing is, what it says in a few words, and in what order it is gone through. Nothing is drawn here.
//
// Everything said was already earned and is already in the game. What waits to be said is kept on this device until it has been on the screen, so closing
// the app in the middle loses none of it; what has been said is written down for every device, and for Life OS (core/events.ts).
import { DOORS, type DoorId } from '../../core/doors.ts'
import { ITEMS, itemName, MARKS } from '../../core/economy.ts'
import { newsKey } from '../../core/events.ts'
import { addDays } from '../../core/facts.ts'
import { FACILITIES } from '../../core/frontier.ts'
import { isGym, leaderOf, nameOf, type Game, type Mon, type Moment } from '../../core/fold.ts'
import { LEAGUES, lineup } from '../../core/gyms.ts'
import { REGIONS } from '../../core/rules.ts'
import { ROUTES } from '../../core/trips.ts'
import { badgeName, fmtDay, leagueName } from '../lib/art.ts'
import { mine } from '../lib/mine.ts'

type Of<K extends Moment['kind']> = Extract<Moment, { kind: K }>
/** How big it is: the biggest comes first, and only what is big keeps a scene of its own when much is waiting. */
export function weight(m: Moment): number {
  switch (m.kind) {
    case 'lap': return 10
    case 'league': return 9.5
    case 'door': return 9.2 - Object.keys(DOORS).indexOf(m.id) / 100
    case 'region': return 8.8
    case 'road': return 8.7
    case 'key': return 8.6
    case 'symbol': return m.tier === 'gold' ? 8.4 : 6
    case 'gym': return isGym(m.league, m.slot) ? 7.8 : m.slot === lineup(LEAGUES[m.league]).length - 1 ? 8.2 : 7
    case 'mega': return 7.9
    case 'boss': return m.what === 'appear' ? 5 : 7.6
    case 'catch': return m.shiny ? 7.4 : 4.4
    case 'summon': return 7.2
    case 'feat': return 6.8
    case 'master': return 6
    case 'graduate': return 5.8
    case 'evolve': case 'itemevo': return 5.4
    case 'research': return 4
    case 'kit': return 3.8
    case 'review': return 3.6
    case 'track': return 3
    default: return 2
  }
}

export type Page = { k: 'one'; m: Moment; /** what it says as well, and is not said again */ also: Moment[] } | { k: 'board'; ms: Moment[]; also: Moment[] }
/** At most this many are gone through one by one. */
const SCENES = 3
/** Is `m` already said by `by`? The league says its champion's fall, and a boss that came with you had to fall first. */
const within = (m: Moment, by: Moment): boolean => (m.kind === 'gym' && by.kind === 'league' && by.league === m.league && m.slot === lineup(LEAGUES[m.league]).length - 1) || (m.kind === 'boss' && m.what !== 'catch' && by.kind === 'boss' && by.what === 'catch' && by.week === m.week) || (m.kind === 'boss' && m.what === 'appear' && by.kind === 'boss' && by.what === 'kill' && by.week === m.week)
export function pagesOf(all: readonly Moment[]): Page[] {
  const top = all.filter((m) => !all.some((x) => within(m, x))), one = (m: Moment): Page => ({ k: 'one', m, also: all.filter((x) => !top.includes(x) && within(x, m)) })
  const ms = top.sort((a, b) => weight(b) - weight(a) || (a.day < b.day ? 1 : -1))
  if (ms.length <= SCENES) return ms.map(one)
  const big = Math.max(1, Math.min(2, ms.filter((m) => weight(m) >= 5).length))
  return [...ms.slice(0, big).map(one), { k: 'board', ms: ms.slice(big), also: all.filter((x) => !top.includes(x) && ms.slice(big).some((m) => within(x, m))) }]
}
export const inPage = (p: Page): Moment[] => [...(p.k === 'one' ? [p.m] : p.ms), ...p.also]

// ── what waits ──
const WAIT_KEY = 'pokedex.news.v1'
/** What says a door's scene has been seen: kept apart from the door's own key, which Life OS may have told in a word. */
const scene = (m: Moment): string => `scene:${newsKey(m)}`
export const toldKeysOf = (ms: readonly Moment[]): string[] => ms.flatMap((m) => (m.kind === 'door' ? [newsKey(m), scene(m)] : [newsKey(m)]))
export function readWaiting(): string[] { try { const v = JSON.parse(localStorage.getItem(mine(WAIT_KEY)) ?? '[]'); return Array.isArray(v) ? v : [] } catch { return [] } }
export function keepWaiting(keys: readonly string[]): void { try { if (keys.length) localStorage.setItem(mine(WAIT_KEY), JSON.stringify([...new Set(keys)])); else localStorage.removeItem(mine(WAIT_KEY)) } catch { /* it is only lost if the page closes now */ } }
export const doneWaiting = (ms: readonly Moment[]): void => { const gone = new Set(ms.map(newsKey)); keepWaiting(readWaiting().filter((k) => !gone.has(k))) }
/** Is it still to be said? Another device, or Life OS, may have said it since. */
export const stillNews = (m: Moment, told: ReadonlySet<string>): boolean => !told.has(m.kind === 'door' ? scene(m) : newsKey(m))
/** Your partner's own evolution is played at the camp (Home.tsx) for three days: it is not news as well. */
export const campTells = (g: Game, m: Moment, since?: string): boolean => (m.kind === 'evolve' || m.kind === 'itemevo') && m.uid === g.partner.uid && since !== undefined && m.day >= since && m.day >= addDays(g.today.day, -3)

// ── the words ──
export interface Say { title: string; line: string }
const who = (g: Game, uid: string): Mon | undefined => [g.partner, ...g.queue, ...g.graduates].find((m) => m.uid === uid)
const an = (s: string): string => `${/^[aeiou]/i.test(s) ? 'an' : 'a'} ${s}`
export const shinyOf = (g: Game, m: Moment): boolean => ('shiny' in m && m.shiny === true) || ('uid' in m && m.uid !== undefined && who(g, m.uid)?.shiny === true)
/** What fell out of a feat that no shop sells. */
export const prizeOf = (m: Of<'feat'>): string | undefined => m.items.find((id) => ITEMS[id]?.kind === 'unique')
/** What a full track pays: the one, or the two to choose from. */
export const trackPays = (m: Of<'track'>): string[] => [...(MARKS[m.tag].shard ? [MARKS[m.tag].shard!] : []), `egg-${m.tag}`]
const TRACK: Record<Of<'track'>['tag'], string> = { code: 'Code', fitness: 'Gym', guitar: 'Guitar', arbor: 'Arbor', sleep: 'Sleep' }
const DOOR_LINE: Record<DoorId, string> = {
  dewfall: 'A mart, a garden, and somebody who could use a hand.',
  gym: 'Three can stand together now. The first leader will see you.',
  nursery: 'An egg, for your help. Your steps keep it warm.',
  lab: 'Whoever is not in your party can help the Professor.',
  boss: 'Something very large is asleep in there.',
  frontier: 'Seven halls across the water. The Tower takes you first.',
  forge: 'You have a shard. The smith knows what it could become.',
  quests: 'Your key belongs to somebody. Find out who.',
}
/** What a moment says, or nothing when it is not worth stopping for. */
export function say(m: Moment, g: Game): Say | null {
  const nick = 'uid' in m && m.uid ? who(g, m.uid)?.nick : undefined
  switch (m.kind) {
    case 'door': return { title: DOORS[m.id].name, line: DOOR_LINE[m.id] }
    case 'road': return m.all.length === 1 ? { title: ROUTES[m.id].name, line: ROUTES[m.id].line } : { title: `${m.all.length === 2 ? 'Two' : m.all.length === 3 ? 'Three' : m.all.length} new roads`, line: `Out of ${ROUTES[m.from].name}. Where first?` }
    case 'region': return { title: REGIONS[m.n - 1], line: `Pokémon from ${REGIONS[m.n - 1]} can turn up in the wild now.` }
    case 'evolve': return { title: nameOf(m.form), line: `${nick ?? `Your ${nameOf(m.from)}`} evolved.` }
    case 'itemevo': return { title: nameOf(m.form), line: `The ${itemName(m.item)} did it: ${nick ?? `your ${nameOf(m.from)}`} evolved.` }
    case 'graduate': { const n = who(g, m.uid)?.nature?.name; return { title: nick ?? nameOf(m.form), line: `Fully trained${n ? `, and ${n.toLowerCase()} by nature` : ''}.` } }
    case 'master': return { title: nick ?? nameOf(m.form), line: 'Level 100. There is nothing left to teach it.' }
    case 'partner': return { title: nick ?? nameOf(m.form), line: 'It walks beside you now.' }
    case 'catch': return { title: nameOf(m.form), line: m.dupe ? 'Caught again. The one you have grew closer to you.' : m.how === 'perfect' ? `Caught on a perfect day${m.shiny ? ', and it is shiny' : ''}.` : m.how === 'worn' ? `Your day’s work wore it out${m.shiny ? ', and it is shiny' : ''}. It is with you now.` : `The ball held${m.shiny ? ', and it is shiny' : ''}. It is with you now.` }
    case 'form': return { title: nameOf(m.form), line: 'A new form in your Dex.' }
    case 'mega': return { title: nameOf(m.form), line: 'Its stone is forged, and yours for good.' }
    case 'boss': return m.what === 'appear' ? { title: nameOf(m.form), line: `Level ${m.level}, and here for the week.` } : m.what === 'kill' ? { title: nameOf(m.form), line: 'You brought it down. Its prize is in Collect.' } : m.what === 'catch' ? { title: nameOf(m.form), line: `You brought it down, and it came with you${m.shiny ? '. It is shiny' : ''}. Its prize is in Collect.` } : null
    case 'gym': {
      const t = leaderOf(m.league, m.slot), l = LEAGUES[m.league]
      if (!t || !l) return null
      return isGym(m.league, m.slot) ? { title: badgeName(t), line: `${t.name} is beaten: gym ${m.slot + 1} of ${l.gyms.length} in ${l.name}.` } : { title: t.name, line: m.slot === lineup(l).length - 1 ? `The Champion of ${l.name} is beaten.` : `Beaten: ${m.slot - l.gyms.length + 1} of the ${l.name} Elite Four.` }
    }
    case 'league': return { title: 'Hall of Fame', line: `${LEAGUES[m.league].champion.name} is beaten. You are the Champion of ${leagueName(m.league)}.` }
    case 'lap': return { title: `Rematch rank ${m.lap + 1}`, line: 'Every league is yours. Now they all come back, stronger.' }
    case 'symbol': { const f = FACILITIES.find((x) => x.id === m.facility); return f ? { title: `${m.tier === 'gold' ? 'Gold' : 'Silver'} Symbol`, line: `${f.brain} of the ${f.name} is beaten${m.tier === 'gold' ? `, and hands you the ${itemName(f.goldKey)}` : ''}.` } : null }
    case 'key': return { title: 'Key Stone', line: 'It wakes the Mega Stones. Three shards forge one.' }
    case 'feat': { const it = prizeOf(m); return it ? { title: itemName(it), line: `For a feat: ${m.name}. No shop sells it.` } : null }
    case 'summon': return { title: 'A legend stirs', line: `The ${itemName(m.key)} was heard. ${nameOf(m.form)} is on its way.` }
    case 'track': return { title: `${TRACK[m.tag]} track`, line: m.tag === 'sleep' ? 'Seven good nights. An egg is waiting in Collect.' : `Full. ${trackPays(m).map((x) => an(itemName(x))).join(' or ').replace(/^a/, 'A')}: choose in Collect.` }
    case 'kit': return { title: 'Training kit', line: m.shard ? 'All seven pieces, and they became a Red Shard.' : 'All seven pieces. They paid gems and iron.' }
    case 'review': return { title: 'A month looked back on', line: 'It left you a Comet Shard. It fits any stone.' }
    case 'research': return { title: `Research rank ${m.rank}`, line: 'The Lab found something out. The Professor’s gift is in Collect.' }
    default: return null
  }
}
/** The day it happened, when that was not today. */
export const whenOf = (day: string, today: string): string => (day === today ? '' : day === addDays(today, -1) ? 'Yesterday' : fmtDay(day))
/** The few words under a thing on the board. */
export function tagOf(m: Moment, g: Game): string {
  if (m.kind === 'graduate') return 'Fully trained'
  if (m.kind === 'master') return 'Level 100'
  if (m.kind === 'research') return `Rank ${m.rank}`
  if (m.kind === 'review') return 'Month reviewed'
  if (m.kind === 'boss' && m.what === 'kill') return 'Brought down'
  return say(m, g)?.title ?? ''
}
/** What is said aloud, and on the slip of the board: the thing by its name, then what it did. */
export const whole = (m: Moment, g: Game): string => { const s = say(m, g); return s ? `${s.title}. ${s.line}` : '' }
