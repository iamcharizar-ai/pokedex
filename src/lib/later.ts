// The parts of the app that are fetched after it has started: the screens from before the journey, and the kit page.
//
// The worker keeps them with the rest of a version all the same (vite.config.ts writes their names into the page, and public/sw.js keeps every file
// the page names), so a first visit is enough to open them with no signal.
import { lazy } from 'react'

/** A file of a version that has since been replaced is gone from the host. The page that asks for it is old: open the new one, once. */
export const orNewer = <T,>(get: () => Promise<T>) => async (): Promise<T> => {
  try { const m = await get(); sessionStorage.removeItem('pokedex.again'); return m } catch (e) {
    if (navigator.onLine && !sessionStorage.getItem('pokedex.again')) { sessionStorage.setItem('pokedex.again', '1'); location.reload(); return new Promise(() => {}) }
    throw e
  }
}
const classic = () => import('../App.tsx')
export const Classic = lazy(orNewer(classic))
export const KitPage = lazy(orNewer(() => import('../Kit.tsx').then((m) => ({ default: m.KitPage }))))
/** Once the first screen is up and nothing is going on, the rest comes in quietly, so opening it later waits for nothing. */
export const fetchRest = (): void => { const go = () => void classic().catch(() => { /* asked for again when it is opened */ }); setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 8000 }) : go()), 4000) }
