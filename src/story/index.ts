// The scenes there are, and which of them can be had now. Small enough for the first load; the words come with the player (Talk.tsx) from the same files.
import type { Game } from '../../core/fold.ts'
import type { Biome } from '../../core/places.ts'
import { isShut } from '../../core/doors.ts'
import { seenOf, type Scene, type Seen } from './kinds.ts'
import { OPENING } from './scenes/opening.ts'
import { LEADERS } from './scenes/leaders.ts'
import { LOVE } from './scenes/love.ts'
import { FIRST_SCENE, storied } from './first.ts'
import { VALLEY } from './scenes/valley.ts'

export const SCENES: readonly Scene[] = [...OPENING, ...LEADERS, ...VALLEY, ...LOVE]
const BY = new Map(SCENES.map((s) => [s.id, s]))
export const sceneOf = (id: string): Scene | undefined => BY.get(id)
export const isNight = (): boolean => { const h = new Date().getHours(); return h >= 19 || h < 6 }
export const seen = (game: Game, night = isNight()): Seen => seenOf(game, night, SCENES)
/** Visits in a day. A story is something to come back to: whoever is not seen today is there tomorrow. What a leader says at their door is not counted. */
export const VISITS = 2
const atDoor = (id: string): boolean => sceneOf(id)?.at === 'gym'
export const visitsLeft = (s: Seen): number => Math.max(0, VISITS - Object.entries(s.game.story?.on ?? {}).filter(([id, d]) => d === s.today && id !== FIRST_SCENE && !atDoor(id)).length)
/** Every scene waiting somewhere you can go, in the order of the story. */
export function waiting(game: Game, s: Seen = seen(game)): Scene[] {
  if (!storied(game)) return []
  const t = game.trips, open = visitsLeft(s) > 0
  return SCENES.filter((c) => !s.did(c.id) && c.id !== FIRST_SCENE && (open || c.at === 'gym') && (c.at === 'camp' || c.at === 'gym' ? true : c.at === 'dewfall' || c.at === 'halt' || c.at === 'gate' ? !isShut(t.doors, c.at) : t.open.includes(c.at as Biome)) && c.when(s))
}
