// What the first load needs to know of the story, and no more: whether there is one, whether it is the first morning, and the way from here to there. The scenes come later (near.ts).
import type { Game } from '../../core/fold.ts'
import { ROUTES, type Biome } from '../../core/trips.ts'
export const FIRST_SCENE = 'oak-start'
/** The story is in an adventure begun from nothing, where places open as you go. A game from before it is as it was. */
export const storied = (g: Game): boolean => g.trips.on && Boolean(g.trips.doors)
/** The first morning, before anywhere has been gone: the Professor is at the door. */
export const begins = (g: Game): boolean => storied(g) && g.trips.log.length === 0 && !Object.hasOwn(g.story?.done ?? {}, FIRST_SCENE)
/** The shortest way by roads you have found, both ends in it; null when none goes there. */
export function roadTo(from: Biome, to: Biome, open: readonly Biome[]): Biome[] | null {
  const back = new Map<Biome, Biome | null>([[from, null]]), q: Biome[] = [from]
  for (let b = q.shift(); b; b = q.shift()) {
    if (b === to) { const way: Biome[] = []; for (let x: Biome | null = to; x; x = back.get(x) ?? null) way.unshift(x); return way }
    for (const n of Object.keys(ROUTES) as Biome[]) if (!back.has(n) && open.includes(n) && (ROUTES[b].to.includes(n) || ROUTES[n].to.includes(b))) { back.set(n, b); q.push(n) }
  }
  return null
}
/** Trips to a place before the old bird has somewhere to land there. */
export const PERCH = 3
/** Fennimore takes you: his letter is delivered, and there is a perch at both ends. */
export const flies = (g: Game, from: Biome, to: Biome): boolean => Object.hasOwn(g.story?.done ?? {}, 'post-6') && from !== to && [from, to].every((b) => (g.trips.at[b] ?? 0) >= PERCH)
