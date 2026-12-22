// A Pokemon's story: what happened while it was with you, in the order it happened. Nothing is stored for it: it is read from the game's own
// history and from what the other apps recorded, so a Pokemon met months ago has one too.
import { isGym, leaderOf, nameOf, type Game, type Mon } from '../../core/fold.ts'
import { addDays, type DayFacts } from '../../core/facts.ts'
import { ROUTES } from '../../core/trips.ts'
import { megaStoneName } from '../lib/stone-names.ts'

export interface Page { day: string; icon: string; text: string; big?: boolean; /** how much it stands out among the rest, for the three on its page */ weight: number; /** what it looked like that day */ form: string }
type Draft = Omit<Page, 'weight' | 'form'> & { weight?: number }
const nth = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? 'th'}`

/** The days it led: from each time it took over to the day before the next one did. */
function ledDays(g: Game, m: Mon): (day: string) => boolean {
  const spans: [string, string][] = []
  const turns = g.moments.filter((x): x is Extract<typeof x, { kind: 'partner' | 'use' }> => x.kind === 'partner' || (x.kind === 'use' && x.what === 'lead')).map((x) => ({ day: x.day, uid: x.uid }))
  const first = g.days[0]?.day ?? ''
  const all = [{ day: first, uid: starterOf(g) }, ...turns]
  all.forEach((t, i) => { if (t.uid === m.uid) spans.push([t.day, all[i + 1]?.day ?? '9999']) })
  return (d) => spans.some(([a, b]) => d >= a && d < b)
}
const starterOf = (g: Game): string => [g.partner, ...g.queue, ...g.graduates].find((m) => m.origin === 'starter')?.uid ?? ''

export function storyOf(g: Game, facts: readonly DayFacts[], m: Mon): Page[] {
  const out: Draft[] = [], led = ledDays(g, m), who = m.nick ?? nameOf(m.form), byDay = new Map(facts.map((f) => [f.day, f]))
  const met = g.trips.log.find((l) => l.uid === m.uid && l.how === 'caught' && l.day === m.from)
  const walked = (from: string, to: string) => facts.reduce((n, f) => (f.day >= from && f.day <= to ? n + (f.body?.steps ?? 0) : n), 0)
  const start = nameOf(m.path[0] ?? m.base)
  out.push({ day: m.from, big: true, weight: 6, icon: m.origin === 'egg' ? 'mystery-egg' : m.origin === 'fossil' ? 'old-amber' : m.thrown ?? `${m.ball ?? 'poke'}-ball`,
    text: m.origin === 'starter' ? `${start} was there on the first day of all.` : m.origin === 'egg' ? `Hatched as ${start}, in a week you walked ${walked(addDays(m.from, -6), m.from).toLocaleString('en-IN')} steps.` : m.origin === 'fossil' ? `${start} woke from stone, warmed by your walking.`
      : met ? (met.place && met.kind !== 'here' ? `Met at ${ROUTES[met.place].name}, on trip ${met.n + 1}.` : 'It stood by your camp until you went over.') : byDay.get(m.from)?.habits.every((h) => h.measured || h.done) ? `Caught on a perfect day.` : `Caught after days of keeping at it.` })
  for (const [mega, set] of [...Object.entries(m.facets ?? {}), ...Object.entries(m.forged ?? {}).map(([k, f]) => [k, f.parts] as const)])
    for (const f of set) if (f) out.push({ day: f.day, icon: f.kind, text: `A ${f.kind.split('-')[0]} facet was set in its ${megaStoneName(mega)}.`, weight: 4 })
  let badges = 0, lifts = 0, took = 0
  for (const x of g.moments) {
    if (x.kind === 'evolve' && x.uid === m.uid) out.push({ day: x.day, big: true, icon: 'fire-stone', text: `Evolved into ${nameOf(x.form)}.`, weight: 8 })
    else if (x.kind === 'itemevo' && x.uid === m.uid) out.push({ day: x.day, big: true, icon: x.item, text: `Evolved into ${nameOf(x.form)}, with a stone you chose.`, weight: 8 })
    else if (x.kind === 'mega' && x.uid === m.uid) out.push({ day: x.day, big: true, icon: 'key-stone', text: `Its ${megaStoneName(x.form)} was forged.`, weight: 10 })
    else if (x.kind === 'graduate' && x.uid === m.uid) out.push({ day: x.day, big: true, icon: 'rare-candy', text: 'Finished its training.', weight: 7 })
    else if (x.kind === 'gym') { badges++; if (led(x.day)) { const l = leaderOf(x.league, x.slot); out.push({ day: x.day, icon: 'expert-belt', text: isGym(x.league, x.slot) ? `Led when ${l?.name} fell: your ${nth(badges)} badge.` : `Led when ${l?.name} fell.`, weight: isGym(x.league, x.slot) ? 6 : 4 }) } }
    else if ((x.kind === 'partner' || (x.kind === 'use' && x.what === 'lead')) && x.uid === m.uid && x.day !== m.from) { if (took++ === 0 && m.origin !== 'starter') out.push({ day: x.day, icon: 'soothe-bell', text: 'Became your partner.', weight: 5 }) }
  }
  // what you did while it walked beside you
  for (const f of facts) {
    if (!led(f.day)) continue
    if ((f.marks?.records ?? 0) > 0) { lifts++; out.push({ day: f.day, icon: 'muscle-band', text: lifts === 1 ? `Was beside you for a personal record in the gym.` : `Another record in the gym with ${who} beside you.`, weight: lifts === 1 ? 6 : 3 }) }
    if ((f.marks?.owned ?? 0) > 0) out.push({ day: f.day, icon: 'metronome', text: 'Heard you make a piece of a song your own.', weight: 5 })
  }
  const best = facts.filter((f) => led(f.day) && (f.body?.steps ?? 0) >= 15000).sort((a, b) => (b.body?.steps ?? 0) - (a.body?.steps ?? 0))[0]
  if (best) out.push({ day: best.day, icon: 'float-stone', text: `Your longest walk together: ${best.body!.steps!.toLocaleString('en-IN')} steps.`, weight: 7 })
  const far = facts.filter((f) => led(f.day) && (f.body?.cardioMin ?? 0) >= 30).sort((a, b) => (b.body?.cardioMin ?? 0) - (a.body?.cardioMin ?? 0))[0]
  if (far) out.push({ day: far.day, icon: 'swift-wing', text: `Your longest cardio together: ${far.body!.cardioMin} minutes.`, weight: 6 })
  // perfect days on end are one thing to remember, told on the last of them
  let run = 0
  g.days.forEach((d, i) => {
    if (!d.perfect || !led(d.day)) { run = 0; return }
    run++
    const next = g.days[i + 1]
    if (!next?.perfect || !led(next.day) || next.day !== addDays(d.day, 1)) { out.push({ day: d.day, icon: 'star-piece', text: run === 1 ? 'A perfect day, start to finish.' : `${run} perfect days in a row.`, weight: Math.min(8, 3 + run) }); run = 0 }
  })
  const fought = g.trips.log.filter((l) => l.fought.includes(m.uid) && (l.how === 'caught' || l.how === 'won'))
  fought.forEach((l, i) => { if (i === 0 || (i + 1) % 10 === 0 || l.shiny) out.push({ day: l.day, icon: l.shiny ? 'star-piece' : 'choice-band', text: l.how === 'won' ? `Won ${i ? `its ${nth(i + 1)} battle` : 'its first battle'}, at ${ROUTES[l.place].name}.` : `Helped catch ${l.shiny ? 'a shiny ' : ''}${nameOf(l.form!)}${i ? `, its ${nth(i + 1)}` : ''}.`, weight: l.shiny ? 9 : i === 0 ? 5 : 3 }) })
  // what it was on a day: it began as the first of its line and changed on the days it evolved
  const grew = g.moments.flatMap((x) => ((x.kind === 'evolve' || x.kind === 'itemevo') && x.uid === m.uid ? [{ day: x.day, form: x.form }] : []))
  const formOn = (day: string) => grew.filter((x) => x.day <= day).pop()?.form ?? m.path[0] ?? m.base
  // newest first; a day's own things keep their order
  return out.map((p, i) => [p, i] as const).sort((a, b) => (a[0].day < b[0].day ? 1 : a[0].day > b[0].day ? -1 : b[1] - a[1])).map(([p]) => ({ ...p, weight: p.weight ?? 2, form: formOn(p.day) }))
}
/** The three worth a picture: how it came, the day that stands out most, and the latest that is neither. In the order they happened. */
export function memories(pages: readonly Page[]): Page[] {
  if (pages.length <= 1) return [...pages]
  const met = pages[pages.length - 1], rest = pages.slice(0, -1)
  const best = rest.reduce((a, b) => (b.weight > a.weight ? b : a)), last = rest.find((p) => p !== best && p.text !== best.text)
  return [met, best, ...(last ? [last] : [])].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
}
/** How long it has led, counting every time. */
export const daysLed = (g: Game, m: Mon): number => { const led = ledDays(g, m); return g.days.filter((d) => led(d.day)).length }
