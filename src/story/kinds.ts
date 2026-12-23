// What a scene is made of, and what it can ask about the game before it is had. Pure.
import type { Game } from '../../core/fold.ts'
import type { Biome } from '../../core/places.ts'
import type { TownId } from '../../core/towns.ts'
import type { Mood } from './figure.ts'
import type { Who } from './cast.ts'

export const PICTURES = ['lamphill-morning', 'lamphill-evening', 'lamphill-night', 'lamphill-woken', 'inn-evening', 'inn-morning', 'maproom', 'storm', 'rockfall-day', 'rockfall-dusk', 'mine', 'house-night', 'fair', 'house-dawn-roz', 'house-dawn-wyn', 'house-dawn-isa', 'house-dawn-sable', 'house-dawn-dal', 'house-dawn-juno'] as const
export type Picture = (typeof PICTURES)[number]
/** a painted picture, or a place the game already paints at the hour it is */
export type Back = Picture | `at:${Biome}` | `town:${TownId}`
export interface Choice { t: string; then?: Step[]; /** who is closer to you for it */ warm?: Partial<Record<Who, number>>; /** offered only when this is so */ when?: (s: Seen) => boolean }
export type Step =
  | [who: Who | null, says: string, mood?: Mood]
  | { back: Back } | { ask: Choice[] } | { mon: string | null } | { shake: true } | { hearts: boolean } | { starter: true }
export interface Scene {
  id: string; title: string
  /** where it waits: by the camp, in a town, at a place on the map, or before a leader's door */
  at: 'camp' | TownId | Biome | 'gym'
  who: Who
  when: (s: Seen) => boolean
  play: Step[] | ((s: Seen) => Step[])
}
export interface Seen { game: Game; badges: number; trips: number; caught: number; today: string; night: boolean; /** lived through */ did: (id: string) => boolean; /** lived through, and not today: the next one waits for a morning */ slept: (id: string) => boolean; /** the nth answer given in it */ said: (id: string, n?: number) => number; been: (b: Biome) => number; /** who you are with */ love: Who | null; warmth: (w: Who) => number }
export const LOVES = ['roz', 'wyn', 'isa', 'sable', 'dal', 'juno'] as const
const said = (raw: string | undefined, n: number): number => { const x = raw?.split(',')[n]; return x === undefined || x === '' ? -1 : Number(x) }
/** Where somebody said yes: the scene, the number of the question in it, and the answer that means it. */
export const YES: Partial<Record<Who, [scene: string, ask: number, answer: number]>> = { roz: ['twins-5', 0, 0], wyn: ['twins-5', 0, 1], isa: ['isa-4', 0, 0], sable: ['sable-4', 0, 0], dal: ['dal-4', 0, 0], juno: ['juno-4', 0, 0] }
export function seenOf(game: Game, night: boolean, scenes: readonly Scene[]): Seen {
  const done = game.story?.done ?? {}, on = game.story?.on ?? {}, today = game.today.day, badges = game.trips.badges
  const love = LOVES.find((w) => { const y = YES[w]!; return said(done[y[0]], y[1]) === y[2] }) ?? null
  const s: Seen = {
    game, badges, today, night, trips: game.trips.n, caught: game.trips.log.filter((l) => l.how === 'caught').length, love,
    did: (id) => Object.hasOwn(done, id), slept: (id) => Object.hasOwn(done, id) && on[id] < today, said: (id, n = 0) => said(done[id], n), been: (b) => game.trips.at[b] ?? 0,
    warmth: (w) => { let n = 0; for (const c of scenes) { if (!Object.hasOwn(done, c.id)) continue; let i = 0; for (const a of asksOf(c, s, done[c.id])) { n += a?.warm?.[w] ?? 0; i++ } void i } return n },
  }
  return s
}
/** The answers given in a scene, in order: a question can stand inside an answer, so they are followed as they were. */
export function asksOf(c: Scene, s: Seen, raw: string): (Choice | undefined)[] {
  const out: (Choice | undefined)[] = [], walk = (steps: readonly Step[]): void => { for (const x of steps) if (!Array.isArray(x) && 'ask' in x) { const q = x.ask[said(raw, out.length)]; out.push(q); if (q?.then) walk(q.then) } }
  walk(typeof c.play === 'function' ? c.play(s) : c.play); return out
}
