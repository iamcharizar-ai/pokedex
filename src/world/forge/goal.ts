// The one stone being worked towards, chosen in the workshop and kept on this device. The camp asks here how it stands.
import { useMemo, useSyncExternalStore } from 'react'
import type { Game } from '../../../core/fold.ts'
import { mine } from '../../lib/mine.ts'
import { goalOf, type Goal } from './sources.ts'

const KEY = 'pokedex.forge.goal', ears = new Set<() => void>()
export const goalKey = (): string | null => { try { return localStorage.getItem(mine(KEY)) } catch { return null } }
export function setGoal(key: string | null): void {
  try { if (key) localStorage.setItem(mine(KEY), key); else localStorage.removeItem(mine(KEY)) } catch { /* chosen again next time */ }
  ears.forEach((f) => f())
}
const listen = (f: () => void) => { ears.add(f); return () => { ears.delete(f) } }
export const useGoalKey = (): string | null => useSyncExternalStore(listen, goalKey, () => null)
/** The stone being worked towards: `{ uid, form, have, need, next }`, or null (none chosen, finished, or the Forge still shut). */
export function useForgeGoal(game: Game): Goal | null {
  const key = useGoalKey()
  return useMemo(() => goalOf(game, key), [game, key])
}
