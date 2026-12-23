// The story by name, for screens that are in the first load: it is fetched when it is first wanted.
import { lazy, useEffect, useState, type ComponentType } from 'react'
import type { Game } from '../../core/fold.ts'
import { orNewer } from '../lib/later.ts'
import { storied } from './first.ts'
import type { Scene } from './kinds.ts'
type All = typeof import('./Guests.tsx')
let got: All | null = null
const all = orNewer(async () => (got = await import('./Guests.tsx')))
const one = <K extends keyof All>(k: K): All[K] => lazy(async () => ({ default: (await all())[k] as ComponentType<unknown> })) as unknown as All[K]
export const Caller = one('Caller'), InTown = one('InTown'), AtPlace = one('AtPlace'), Look = one('Look'), Threads = one('Threads'), TalkOver = one('TalkOver')
const NONE: ReadonlyMap<string, Scene> = new Map()
/** Who waits where: a place, a town, 'camp' or 'gym', and the first scene there. */
export function useWaiting(game: Game): ReadonlyMap<string, Scene> {
  const [ready, set] = useState(got !== null), on = storied(game)
  useEffect(() => { if (!on || ready) return; let live = true; void all().then(() => { if (live) set(true) }).catch(() => { /* asked for again next time */ }); return () => { live = false } }, [on, ready])
  return on && ready && got ? got.waitingAt(game) : NONE
}
