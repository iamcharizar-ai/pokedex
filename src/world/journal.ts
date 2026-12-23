// The adventure journal and the shelf of keepsakes. Nothing is stored for either: both are read from the game's own history and what the other apps recorded, so
// they reach back to the first day, and looking at them (or watching something again) can never pay or change anything. Pure.
import { DOORS } from '../../core/doors.ts'
import { TRIALS } from '../../core/trials.ts'
import { isGym, leaderOf, nameOf, type Game, type Mon } from '../../core/fold.ts'
import type { DayFacts } from '../../core/facts.ts'
import { itemName } from '../../core/economy.ts'
import { LEAGUES } from '../../core/gyms.ts'
import { REGIONS } from '../../core/rules.ts'
import { placesSaid, ROUTES } from '../../core/trips.ts'
import { ARENA_IDS, ARENAS, brainOf, ROUNDS } from '../../core/arena.ts'
import { SPECIES } from '../../core/species.ts'
import { FACILITIES } from '../../core/frontier.ts'
import type { Deed } from './deeds.ts'
import { TOWNS, TOWN_IDS } from '../../core/towns.ts'
import { megaStoneName } from '../lib/stone-names.ts'

export type Kind = 'you' | 'mon' | 'fight' | 'find'
export interface Entry { kind: Kind; icon: string; text: string; uid?: string; form?: string; shiny?: boolean; /** one of the days to remember */ big?: true; /** what can be watched again */ again?: { k: 'evolve'; from: string; to: string } | { k: 'hatch'; form: string; egg: string } }
export interface Day { day: string; entries: Entry[] }
const comma = (n: number) => n.toLocaleString('en-IN')
const count = (n: number, one: string, many = `${one}s`) => `${n === 1 ? 'a' : n} ${n === 1 ? one : many}`

/** What a floor is called in each hall, and what a room of the Pike or the Pyramid was. */
const ROOM: Record<string, string> = { rest: 'a warm room', ail: 'spores', gift: 'coins in the dust', skip: 'a way round' }
export function journalOf(g: Game, facts: readonly DayFacts[], deeds: readonly Deed[] = []): Day[] {
  const days = new Map<string, Entry[]>(), put = (day: string, e: Entry) => { const l = days.get(day); if (l) l.push(e); else days.set(day, [e]) }
  // what you did comes first on a day: it is what the rest came from
  for (const f of facts) {
    const m = f.marks, b = f.body
    if (m?.workouts) put(f.day, { kind: 'you', icon: 'muscle-band', text: m.gear?.length ? `You trained: ${m.gear.join(', ')}.` : m.workouts === 1 ? 'You trained.' : `You trained ${m.workouts} times.` })
    if (m?.records) put(f.day, { kind: 'you', icon: 'power-band', text: `You lifted more than ever before${m.records > 1 ? `, on ${m.records} lifts` : ''}.`, big: true })
    if (m?.owned) put(f.day, { kind: 'you', icon: 'metronome', text: `You made ${count(m.owned, 'part')} of a song your own.`, big: true })
    if ((b?.cardioMin ?? 0) >= 15) put(f.day, { kind: 'you', icon: 'swift-wing', text: `${b!.cardioMin} minutes of cardio.` })
    if ((b?.steps ?? 0) >= 12000) put(f.day, { kind: 'you', icon: 'float-stone', text: `You walked ${comma(b!.steps!)} steps.` })
  }
  // what practice added up to, as Arbor and Woodshed tell it
  for (const d of deeds) put(d.day, { kind: 'you', icon: d.source === 'arbor' ? 'quick-claw' : 'poke-flute', text: `${d.title}. ${d.line}`, ...(d.size >= 3 ? { big: true as const } : {}) })
  for (const d of g.days) if (d.perfect) put(d.day, { kind: 'you', icon: 'star-piece', text: 'A perfect day, start to finish.', big: true })
  for (const m of g.moments) {
    switch (m.kind) {
      case 'evolve': case 'itemevo': put(m.day, { kind: 'mon', icon: m.kind === 'itemevo' ? m.item : 'fire-stone', text: `${nameOf(m.from)} evolved into ${nameOf(m.form)}.`, uid: m.uid, form: m.form, big: true, again: { k: 'evolve', from: m.from, to: m.form } }); break
      case 'hatch': put(m.day, { kind: 'mon', icon: 'mystery-egg', text: `An egg opened: ${nameOf(m.form)}.`, uid: m.dupe ?? m.uid, form: m.form, big: true, again: { k: 'hatch', form: m.form, egg: m.egg ?? 'rare-egg' } }); break
      case 'catch': if (!g.trips.log.some((l) => l.day === m.day && l.uid === (m.dupe ?? m.uid) && l.how === 'caught')) put(m.day, { kind: 'mon', icon: m.thrown ?? 'poke-ball', text: `${m.shiny ? 'A shiny ' : ''}${nameOf(m.form)} joined you.`, uid: m.dupe ?? m.uid, form: m.form, shiny: m.shiny, ...(m.shiny || SPECIES[m.form]?.r === 'L' ? { big: true as const } : {}) }); break
      case 'graduate': put(m.day, { kind: 'mon', icon: 'rare-candy', text: `${nameOf(m.form)} finished its training.`, uid: m.uid, form: m.form }); break
      case 'partner': put(m.day, { kind: 'mon', icon: 'soothe-bell', text: `${nameOf(m.form)} became your partner.`, uid: m.uid, form: m.form }); break
      case 'mega': put(m.day, { kind: 'mon', icon: 'key-stone', text: `The ${megaStoneName(m.form)} was forged.`, uid: m.uid, form: m.form, big: true }); break
      case 'key': put(m.day, { kind: 'find', icon: 'key-stone', text: 'The Key Stone is yours.', big: true }); break
      case 'gym': { const l = leaderOf(m.league, m.slot); if (l) put(m.day, { kind: 'fight', icon: 'expert-belt', text: isGym(m.league, m.slot) ? `${l.name} fell: the ${l.badge} Badge.` : `${l.name} of the ${LEAGUES[m.league].name} league fell.`, big: true }); break }
      case 'league': put(m.day, { kind: 'fight', icon: 'choice-band', text: `The ${LEAGUES[m.league]?.name} league is yours.`, big: true }); break
      case 'region': put(m.day, { kind: 'find', icon: 'town-map', text: `The road to ${REGIONS[m.n - 1]} opened.` }); break
      case 'door': put(m.day, { kind: 'find', icon: 'town-map', text: `${DOORS[m.id].name} is open to you.`, big: true }); break
      case 'symbol': { const f = FACILITIES.find((x) => x.id === m.facility); put(m.day, { kind: 'fight', icon: 'rainbow-pass', text: `The ${m.tier === 'gold' ? 'Gold' : 'Silver'} Symbol of the ${f?.name ?? 'Frontier'}.`, big: true }); break }
      case 'boss': if (m.what === 'kill') put(m.day, { kind: 'fight', icon: 'master-ball', text: `The week’s quest is done: ${nameOf(m.form)}.`, form: m.form, big: true }); break
      case 'feat': put(m.day, { kind: 'find', icon: m.id.startsWith('ribbon-') ? 'soothe-bell' : m.items[0] ?? 'star-piece', text: m.id.startsWith('ribbon-') ? `Won at a contest: the ${m.name}.` : `Earned: ${m.name}.` }); break
      case 'pickup': put(m.day, { kind: 'find', icon: m.item, text: `${nameOf(m.form)} came back with something: ${itemName(m.item)}.`, form: m.form }); break
      case 'dream': put(m.day, { kind: 'mon', icon: 'lunar-wing', text: `A good night. ${m.n} of the party dreamt of you.` }); break
      default: break
    }
  }
  for (const l of g.trips.log) {
    const at = l.place ? ROUTES[l.place].name : '', foe = l.form ? nameOf(l.form) : ''
    if (l.arena) {
      const a = l.arena, name = ARENAS[a.id].name, top = a.round === ROUNDS - 1 && l.how === 'won'
      put(l.day, top ? { kind: 'fight', icon: 'rainbow-pass', text: `You beat ${brainOf(a.id)}, and the ${name} is yours.`, big: true } : { kind: 'fight', icon: 'rainbow-pass', text: `${name}, ${a.round + 1} of ${ROUNDS}: ${l.how === 'won' ? 'won' : l.how === 'found' ? ROOM[a.room ?? ''] ?? 'nobody there' : a.id === 'pyramid' && l.how === 'left' ? `you climbed out with ${a.out ?? 0} coins` : 'the run ended'}.` })
    }
    else if (l.raid) put(l.day, { kind: 'fight', icon: 'power-band', text: l.how === 'won' ? `Star ${l.raid.star + 1} from the giant ${foe.replace(/-Gmax$/, '')}.` : `The storm put you out of the den.`, form: l.form, ...(l.how === 'won' ? { big: true as const } : {}) })
    else if (l.trial) { const t = TRIALS[l.trial]; if (l.how === 'won') put(l.day, { kind: 'fight', icon: 'expert-belt', text: `${t.who.name}’s challenge, “${t.name}”, won.`, big: true }) }
    else if (l.gym) { if (l.how !== 'won') put(l.day, { kind: 'fight', icon: 'expert-belt', text: `${leaderOf(l.gym.league, l.gym.slot)?.name ?? 'The leader'} held on. ${l.gym.down} of ${l.gym.of} went down.` }) }
    else if (l.lair) put(l.day, l.how === 'caught' ? { kind: 'mon', icon: 'master-ball', text: `${foe}, in its lair at ${at}. It came with you.`, uid: l.uid, form: l.form, shiny: l.shiny, big: true } : { kind: 'fight', icon: 'soul-dew', text: `You faced ${foe} at ${at}. ${Math.round(l.lair.left * 100)}% of its strength is left.`, form: l.form })
    else if (l.how === 'caught') put(l.day, { kind: 'mon', icon: 'poke-ball', text: `${l.shiny ? 'A shiny ' : ''}${foe} came with you from ${l.kind === 'here' ? 'the edge of the camp' : at}.`, uid: l.uid, form: l.form, shiny: l.shiny, ...(l.shiny ? { big: true as const } : {}) })
    else if (l.kind === 'trainer' && l.how === 'won') put(l.day, { kind: 'fight', icon: 'choice-band', text: `You won a battle at ${at}.` })
    else if (l.kind === 'find' && l.item) put(l.day, { kind: 'find', icon: l.item, text: `Found at ${at}: ${l.count && l.count > 1 ? `${l.count} × ` : ''}${itemName(l.item)}.` })
    if (l.found?.length) put(l.day, { kind: 'find', icon: 'town-map', text: `You found the way to ${placesSaid(l.found)}.` })
  }
  if (g.trips.night?.kind === 'visitor') put(g.trips.night.day, { kind: 'find', icon: 'lunar-wing', text: `${nameOf(g.trips.night.form!)} came by the camp in the night.`, form: g.trips.night.form })
  for (const t of TOWN_IDS) { const s = g.trips.towns[t]; if (s.gift) put(s.gift, { kind: 'find', icon: 'soothe-bell', text: `${TOWNS[t].name} counts you as one of its own.`, big: true }) }
  return [...days].map(([day, entries]) => ({ day, entries })).sort((a, b) => (a.day < b.day ? 1 : -1))
}
/** The journal as it is asked for: one kind, words, or only the days to remember. */
export function search(all: readonly Day[], o: { kind?: Kind | 'big' | null; words?: string }): Day[] {
  const q = (o.words ?? '').trim().toLowerCase()
  if (!q && !o.kind) return [...all]
  return all.map((d) => ({ day: d.day, entries: d.entries.filter((e) => (!o.kind || (o.kind === 'big' ? e.big : e.kind === o.kind)) && (!q || e.text.toLowerCase().includes(q))) })).filter((d) => d.entries.length)
}

// ── the shelf ──
export interface Keepsake { id: string; name: string; icon: string; art?: 'badge' | 'mon' | 'stone'; form?: string; uid?: string; day: string; text: string }
/** One thing for each kind of first, and for what lasted. Everything here happened; what has not is not shown as missing. */
const GIFT = { dewfall: ['A pie dish', 'honey', 'Empty now. It was very good pie.'], halt: ['A good hat', 'choice-scarf', 'Somebody lost a bet on you, and was glad to.'], gate: ['A forge ember', 'charcoal', 'It has never gone cold.'] } as const
export function keepsakesOf(g: Game, facts: readonly DayFacts[], deeds: readonly Deed[] = []): Keepsake[] {
  const out: Keepsake[] = [], first = <K extends Game['moments'][number]['kind']>(k: K) => g.moments.find((m) => m.kind === k) as Extract<Game['moments'][number], { kind: K }> | undefined
  const all: Mon[] = [g.partner, ...g.queue, ...g.graduates], start = all.find((m) => m.origin === 'starter')
  if (start) out.push({ id: 'start', name: 'The first ball', icon: 'poke-ball', day: start.from, uid: start.uid, form: start.path[0], text: `${nameOf(start.path[0])} came out of it, and everything else came after.` })
  const gym = g.moments.find((m) => m.kind === 'gym' && isGym(m.league, m.slot)); if (gym?.kind === 'gym') { const l = leaderOf(gym.league, gym.slot)!; out.push({ id: 'badge', name: `${l.badge} Badge`, icon: 'expert-belt', art: 'badge', day: gym.day, text: `The first one, from ${l.name}.` }) }
  const egg = first('hatch'); if (egg) out.push({ id: 'shell', name: 'A piece of shell', icon: 'mystery-egg', day: egg.day, uid: egg.dupe ?? egg.uid, form: egg.form, text: `From the first egg you walked warm. ${nameOf(egg.form)} was in it.` })
  const mega = first('mega'); if (mega) out.push({ id: 'chip', name: 'A chip of crystal', icon: 'key-stone', art: 'stone', form: mega.form, uid: mega.uid, day: mega.day, text: `It came off the ${megaStoneName(mega.form)} when the stone closed.` })
  const legend = g.trips.quests.done[0]; if (legend) out.push({ id: 'photo', name: 'A photograph', icon: 'photo-album', art: 'mon', form: legend.form, uid: legend.uid, day: legend.day, text: `${nameOf(legend.form)} at ${ROUTES[legend.place].name}, after ${count(legend.tries, 'try', 'tries')}.` })
  const old = [...all].sort((a, b) => (b.together ?? 0) - (a.together ?? 0))[0]; if (old && (old.together ?? 0) >= 30) out.push({ id: 'ribbon', name: 'A worn ribbon', icon: 'soothe-bell', day: old.from, uid: old.uid, form: old.form, text: `${old.nick ?? nameOf(old.form)} has led on ${old.together} working days, more than anyone.` })
  const lift = facts.find((f) => (f.marks?.records ?? 0) > 0); if (lift) out.push({ id: 'plate', name: 'A small iron plate', icon: 'iron', day: lift.day, text: 'From the day you first lifted more than ever before.' })
  const arbor = deeds.find((d) => d.source === 'arbor' && d.size >= 3); if (arbor) out.push({ id: 'chalk', name: 'A block of chalk', icon: 'quick-claw', day: arbor.day, text: `${arbor.title}. ${arbor.line}` })
  const played = deeds.find((d) => d.source === 'woodshed' && d.size >= 3); if (played) out.push({ id: 'flute', name: 'A small carved flute', icon: 'poke-flute', day: played.day, text: `${played.title}. ${played.line}` })
  for (const id of ARENA_IDS) { const l = g.trips.log.find((x) => x.arena?.id === id && x.arena.round === ROUNDS - 1 && x.how === 'won'); if (l) out.push({ id: `hall-${id}`, name: `${ARENAS[id].name} plaque`, icon: 'rainbow-pass', day: l.day, text: `${brainOf(id)} handed it over without a word, and then smiled.` }) }
  for (const t of TOWN_IDS) { const s = g.trips.towns[t]; if (s.gift) out.push({ id: `town-${t}`, name: GIFT[t][0], icon: GIFT[t][1], day: s.gift, text: `From ${TOWNS[t].name}. ${GIFT[t][2]}` }) }
  const song = facts.find((f) => (f.marks?.owned ?? 0) > 0); if (song) out.push({ id: 'pick', name: 'A worn-down pick', icon: 'metronome', day: song.day, text: 'From the first part of a song that became yours.' })
  const far = [...facts].sort((a, b) => (b.body?.steps ?? 0) - (a.body?.steps ?? 0))[0]; if ((far?.body?.steps ?? 0) >= 12000) out.push({ id: 'laces', name: 'Old boot laces', icon: 'float-stone', day: far.day, text: `Your longest day on foot: ${comma(far.body!.steps!)} steps.` })
  const run = facts.find((f) => (f.body?.cardioMin ?? 0) >= 15); if (run) out.push({ id: 'feather', name: 'A quick feather', icon: 'swift-wing', day: run.day, text: 'From your first second wind.' })
  const perfect = g.days.find((d) => d.perfect); if (perfect) out.push({ id: 'star', name: 'A bit of a star', icon: 'star-piece', day: perfect.day, text: 'It was on the ground the morning after your first perfect day.' })
  const lead = first('league'); if (lead) out.push({ id: 'cup', name: `The ${LEAGUES[lead.league]?.name} cup`, icon: 'choice-band', day: lead.day, text: 'The whole league, start to finish.' })
  const shiny = all.filter((m) => m.shiny).sort((a, b) => (a.from < b.from ? -1 : 1))[0]; if (shiny) out.push({ id: 'glint', name: 'Something that glints', icon: 'shiny-stone', day: shiny.from, uid: shiny.uid, form: shiny.form, text: `${nameOf(shiny.form)} was not the usual colour.` })
  const places = Object.entries(g.trips.done).sort((a, b) => (a[1]! < b[1]! ? -1 : 1))[0]; if (places) out.push({ id: 'map', name: 'A folded map', icon: 'town-map', day: places[1]!, text: `${ROUTES[places[0] as keyof typeof ROUTES].name}, with every path walked.` })
  return out.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
}
