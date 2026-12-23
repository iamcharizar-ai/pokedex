// The scenes as a whole: each can be had, says something that can be drawn, and asks nobody to be with two people.   node --test tools/story.test.ts      every ledger here is made up
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { GIFTS } from '../core/story.ts'
import { ROUTES, type Biome } from '../core/trips.ts'
import type { Game } from '../core/fold.ts'
import { CAST, type Who } from '../src/story/cast.ts'
import { FIRST_SCENE, roadTo } from '../src/story/first.ts'
import { SCENES, seen, VISITS, waiting } from '../src/story/index.ts'
import { LOVES, PICTURES, YES, type Choice, type Scene, type Seen, type Step } from '../src/story/kinds.ts'
import { aimAt, thrown, TINS } from '../src/story/tins.ts'
import { LOOKS_AT } from '../src/story/looks.ts'

const PLACES = Object.keys(ROUTES) as Biome[]
interface World { day: number; badges: number; trips: number; at: number; done: Record<string, string>; on: Record<string, string> }
const day = (n: number) => `day-${String(n).padStart(3, '0')}`
const game = (w: World): Game => ({ today: { day: day(w.day) }, story: { done: w.done, on: w.on }, league: { index: w.badges < 8 ? 0 : 1, slot: w.badges % 8, lap: 0 }, partner: { form: 'squirtle' }, trips: { on: true, n: w.trips, badges: w.badges, at: Object.fromEntries(PLACES.map((p) => [p, w.at])), open: PLACES, doors: Object.fromEntries(['dewfall', 'gym', 'nursery', 'lab', 'den', 'frontier', 'forge', 'legends'].map((d) => [d, { open: true, have: 1, need: 1 }])), log: Array.from({ length: Math.min(w.trips, 20) }, () => ({ how: 'caught' })) } }) as unknown as Game
const steps = (c: Scene, s: Seen): Step[] => (typeof c.play === 'function' ? c.play(s) : c.play)
/** Live through a scene, answering with whatever `pick` says. */
function live(c: Scene, s: Seen, pick: (a: Choice[], c: Scene) => number, seenStep: (x: Step) => void = () => {}): string {
  const said: number[] = [], walk = (all: Step[]): void => { for (const x of all) { seenStep(x); if (!Array.isArray(x) && 'ask' in x) { const i = pick(x.ask, c); said.push(i); walk(x.ask[i].then ?? []) } } }
  walk(steps(c, s)); return said.join(',')
}
/** The whole of it, from the first morning: a day at a time, everything that waits is had. */
function play(pick: (a: Choice[], c: Scene, s: Seen) => number, each: (c: Scene, s: Seen) => void = () => {}) {
  const w: World = { day: 1, badges: 0, trips: 1, at: 0, done: { [FIRST_SCENE]: '0' }, on: { [FIRST_SCENE]: day(1) } }
  for (; w.day < 80; w.day++) {
    for (let more = true; more;) { more = false; const s = seen(game(w), true); for (const c of waiting(game(w), s)) { if (Object.hasOwn(w.done, c.id)) continue; each(c, s); w.done[c.id] = live(c, s, (a, x) => pick(a, x, s)); w.on[c.id] = day(w.day); more = true; break } }
    w.trips += 3; w.at += 1; assert.ok(Object.entries(w.on).filter(([id, d]) => d === day(w.day) && id !== FIRST_SCENE && !id.startsWith('meet-')).length <= VISITS)
    if (w.day % 2 === 0 && w.badges < 8) w.badges++
  }
  return { w, end: seen(game(w), true) }
}
const firstOpen = (a: Choice[], _c: Scene, s: Seen): number => a.findIndex((x) => !x.when || x.when(s))
const lastOne = (a: Choice[]): number => a.length - 1

test('every scene has its own name, a person, and somewhere to be', () => {
  assert.equal(new Set(SCENES.map((c) => c.id)).size, SCENES.length)
  for (const c of SCENES) { assert.match(c.id, /^[a-z][a-z0-9-]{1,39}$/); assert.ok(c.who in CAST, c.id); assert.ok(['camp', 'gym', 'dewfall', 'halt', 'gate', ...PLACES].includes(c.at), `${c.id}: ${c.at}`) }
  for (const id of Object.keys(GIFTS)) assert.ok(SCENES.some((c) => c.id === id), `a gift for ${id}, which is no scene`)
})
test('all of it can be had, whoever you are with and with nobody', () => {
  for (const [name, pick] of [['the first answer', firstOpen], ['the last answer', lastOne]] as const) { const { w } = play(pick); assert.deepEqual(SCENES.filter((c) => !Object.hasOwn(w.done, c.id)).map((c) => c.id), [], name) }
})
test('one yes at a time, and each of the six can be the one', () => {
  for (const who of LOVES) {
    const [scene, , yes] = YES[who]!, { end } = play((a, c, s) => (c.id === scene ? yes : a.length > 1 && a.some((x) => x.when) ? a.length - 1 : firstOpen(a, c, s)))
    assert.equal(end.love, who); assert.ok(end.warmth(who) >= 5, `${who} is ${end.warmth(who)}`)
    assert.equal(LOVES.filter((l) => { const y = YES[l]!; return end.said(y[0], y[1]) === y[2] }).length, 1)
  }
  assert.equal(play(lastOne).end.love, null)
  const { end } = play(firstOpen); assert.equal(LOVES.filter((l) => { const y = YES[l]!; return end.said(y[0], y[1]) === y[2] }).length, 1, 'saying yes to everybody is not offered')
})
test('what is said fits the box, and every picture asked for is there', () => {
  const have = new Set(fs.readdirSync(new URL('../public/scenes/', import.meta.url)).map((f) => f.replace('.png', ''))), long: string[] = [], missing = new Set<string>()
  for (const p of PICTURES) if (!have.has(p)) missing.add(p)
  const look = (c: Scene, s: Seen) => { const walk = (all: Step[]): void => { for (const x of all) { if (Array.isArray(x)) { assert.ok(x[0] === null || x[0] in CAST); if (x[1].length > 215) long.push(`${c.id}: ${x[1].length}`); assert.doesNotMatch(x[1], /[—–]|undefined/, c.id) } else if ('back' in x) { if (!x.back.includes(':') && !have.has(x.back)) missing.add(x.back) } else if ('ask' in x) { assert.ok(x.ask.length > 0 && x.ask.length < 5); for (const q of x.ask) { assert.ok(q.t.length <= 64, `${c.id}: ${q.t}`); walk(q.then ?? []) } assert.ok(x.ask.some((q) => !q.when), `${c.id}: nothing can be answered`) } } }; walk(steps(c, s)) }
  look(SCENES[0], seen(game({ day: 1, badges: 0, trips: 0, at: 0, done: {}, on: {} }), true)); play(firstOpen, look); play(lastOne, look)
  assert.deepEqual(long, []); assert.deepEqual([...missing], [])
})
test('there is something to say about everything there is to look at', () => {
  for (const d of [{}, Object.fromEntries(SCENES.map((c) => [c.id, '0']))]) for (const night of [true, false]) { const s = seen(game({ day: 9, badges: 8, trips: 60, at: 9, done: d, on: {} }), night); for (const b of PLACES) { assert.ok(LOOKS_AT[b].length >= 3, b); for (const q of LOOKS_AT[b]) { const all = q.says(s).filter(Boolean) as string[]; assert.ok(all.length > 0); for (const t of all) assert.ok(t.length <= 215 && !t.includes('{'), t) } } }
})
test('a road goes through everywhere between, and only where you have been let in', () => {
  assert.deepEqual(roadTo('meadow', 'meadow', PLACES), ['meadow'])
  for (const a of PLACES) for (const b of PLACES) { const w = roadTo(a, b, PLACES)!; assert.equal(w[0], a); assert.equal(w.at(-1), b); for (let i = 1; i < w.length; i++) assert.ok(ROUTES[w[i - 1]].to.includes(w[i]) || ROUTES[w[i]].to.includes(w[i - 1])) }
  assert.equal(roadTo('meadow', 'pass', ['meadow', 'pass']), null); assert.deepEqual(roadTo('meadow', 'pass', ['meadow', 'shore', 'cliff', 'pass']), ['meadow', 'shore', 'cliff', 'pass'])
})
test('the tins: the middle one brings down four, and three good balls bring down all six', () => {
  const all = TINS.map((_, i) => i), a = thrown(all, 0); assert.deepEqual(a, [0, 2]); assert.deepEqual(thrown(thrown(a, -1), 1), []); assert.deepEqual(thrown(all, 5), all); assert.equal(thrown(all, -1).length, 3)
  for (let b = 0; b < 3; b++) { let hi = 0; for (let t = 0; t < 20000; t += 16) hi = Math.max(hi, Math.abs(aimAt(t, b))); assert.ok(hi > 1.3 && hi < 1.6) }
})
export type { Who }
