// The three towns, put together: what lies behind, the houses, what stands in front, and what moves. The buttons ask here where the doors are.
import type { Service, TownId } from '../../core/towns.ts'
import type { Ctx } from '../screens/stage.ts'
import type { View } from './Place.tsx'
import { painted, type Kit, type Painter } from './scenes/kit.ts'
import { dewfall } from './scenes/town-dewfall.ts'
import { halt } from './scenes/town-halt.ts'
import { gate } from './scenes/town-gate.ts'

/** A house: the middle of its doorstep, and how far it reaches from there. All in the picture's own units. */
export interface House { room: Service; x: number; base: number; wide: number; tall: number }
export interface Plan { /** where the ground begins */ line: number; houses: House[]; /** where a Pokemon may stand about, and which */ strays: { x: number; y: number; form: string; size: number; walk: number }[] }
export interface TownArt {
  plan: (w: number, h: number) => Plan
  behind: (k: Kit, p: Plan) => void
  houses: Partial<Record<Service, (k: Kit, x: number, base: number, p: Plan) => void>>
  front: (k: Kit, p: Plan) => void
  move: (k: Kit, p: Plan, t: number) => void
}
const TOWN: Record<TownId, TownArt> = { dewfall, halt, gate }
/** One unit is two pixels of the screen. */
export const TOWN_K = 2
export const planOf = (id: TownId, w: number, h: number): Plan => TOWN[id].plan(w, h)

interface Kept { behind: Painter; houses: [Service, Painter][]; front: Painter }
const kept = new Map<TownId, Kept>()
function keep(id: TownId): Kept {
  let q = kept.get(id)
  if (!q) {
    const a = TOWN[id], plan = (k: Kit) => a.plan(k.w, k.h)
    kept.set(id, q = {
      behind: painted(611, (k) => a.behind(k, plan(k))),
      houses: a.plan(200, 280).houses.map(({ room }, i) => [room, painted(97 + i * 31, (k) => { const p = plan(k), s = p.houses.find((x) => x.room === room)!; a.houses[room]?.(k, s.x, s.base, p) })]),
      front: painted(433, (k) => a.front(k, plan(k)), (k, t) => a.move(k, plan(k), t)),
    })
  }
  return q
}
/** `dark` 0 to 1 is the night, `warm` 0 to 1 the low sun, `held` the house under a finger. */
export function paintTown(g: Ctx, id: TownId, w: number, h: number, t: number, dark: number, warm = 0, held: Service | null = null): void {
  const at = { x: 0, y: 0, rx: 0, ry: 0 }, v: View = { w, h, k: TOWN_K, dark, warm, lay: { w, h, horizon: planOf(id, w, h).line, foe: at, me: at } }, q = keep(id)
  q.behind(g, v, t)
  for (const [room, paint] of q.houses) {
    paint(g, v, t); if (room !== held) continue
    const c = g as CanvasRenderingContext2D; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.3; paint(g, v, t); c.restore()
  }
  q.front(g, v, t)
}
