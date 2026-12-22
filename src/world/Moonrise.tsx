// Where rumours are kept: the old observatory, open to the moon, with whatever is being asked about held in the brass rings; and the lights that mark how
// far a search has come, in the place itself.
import { useMemo, type ReactNode } from 'react'
import { observatory, roomView } from './listart.ts'
import type { View } from './Place.tsx'
import { Scene } from './Scene.tsx'
import { sceneryOf } from './scenes/index.ts'
import type { Biome } from '../../core/places.ts'
import type { Ctx } from '../screens/stage.ts'
import type { Painter } from './scenes/kit.ts'

/** The light each key gives; a pale gold for any other. */
const LIGHT: Record<string, string> = {
  'red-orb': '#ff6a52', 'blue-orb': '#5aa6ff', 'jade-orb': '#5ff0a0', 'adamant-orb': '#9fd0ff', 'lustrous-orb': '#ff9fd8', 'griseous-orb': '#d6b45a', 'soul-dew': '#8fc8ff', 'rainbow-wing': '#ffb35a', 'tidal-bell': '#8fdcff',
  gracidea: '#ff9ec4', meteorite: '#d79aff', 'azure-flute': '#8fe4ff', 'magma-stone': '#ff7a3a', 'red-chain': '#ff5a5a', 'dark-stone': '#a08cff', 'secret-key': '#9fe0ff',
}
export const lightOf = (key?: string): string => (key && LIGHT[key]) || '#ffe39a'
export function Moonrise({ of, children }: { /** the key held in the rings */ of?: string; children?: ReactNode }) {
  const tint = lightOf(of), paint = useMemo(() => observatory(tint), [tint])
  return <Scene className="moonrise" keyed={tint} paint={(g, w, h, t) => paint(g, roomView(w, h, 0), t)}>{({ h, k }) => <div className="obs-at" style={{ top: (h - 6 - Math.round(Math.min(56, h * 0.44))) * k }}>{children}</div>}</Scene>
}

/** The same place, always by night: that is when it is looked for. */
export const byNight = (place: Biome): Painter | undefined => { const p = sceneryOf(place); return p && ((g, v, t) => p(g, { ...v, dark: 1, warm: 0 }, t)) }
/** A lantern for each sign, from your feet to where it is: lit as they are found, the next one waiting. */
export const lanterns = (signs: number, need: number) => (g: Ctx, v: View, t: number): void => {
  const r = (x: number, y: number, w: number, h: number, c: string, a = 1) => { g.globalAlpha = a; g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); g.globalAlpha = 1 }
  const foot = v.h * 0.95, far = v.lay.horizon + (v.h - v.lay.horizon) * 0.3
  for (let i = need - 1; i >= 0; i--) {
    const f = need > 1 ? i / (need - 1) : 0, s = 1 - f * 0.45, y = foot + (far - foot) * f, x = v.w * (0.5 + (i % 2 ? 0.3 : -0.32) * (1 - f * 0.4)), H = 20 * s, on = i < signs, next = i === signs, blink = 1 + Math.sin(t * 0.5 + i) * 0.14
    if (on) for (const [d, a] of [[17, 0.1], [11, 0.16], [6, 0.26]]) for (let j = -d; j <= d; j += 1) { const q = Math.sqrt(d * d - j * j) * s * blink; r(x - q, y - H + j * s, q * 2, 1, '#ffcf6a', a) }
    r(x - 5 * s, y, 10 * s, 1, '#05060f', 0.5); r(x - 0.5, y - H, 2, H, on ? '#8a5c38' : '#8d84c4'); r(x - 3 * s, y - H - 7 * s, 7 * s, 7 * s, on ? '#6a4230' : '#a79fd8'); r(x - 2 * s, y - H - 6 * s, 5 * s, 5 * s, on ? '#ffe9a0' : '#1a1838'); if (on) r(x - s, y - H - 4 * s, 2 * s, 3 * s, '#ffffff'); r(x - 4 * s, y - H - 8 * s, 9 * s, 2 * s, on ? '#d9a441' : '#c4bdec')
    if (next && t % 12 < 9) for (const [a, b, w, h] of [[-6, -9, 2, 1], [6, -9, 2, 1], [0, -13, 1, 2]]) r(x + a * s, y - H + b * s, w, h, '#fff0b0')
  }
}
