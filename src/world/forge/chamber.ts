// The room the Forge is in, painted on its own pixel grid: old stone, a vault, and behind the pedestal a window of leaded glass in three lights, one for each
// facet. A facet set lights its own third in the colour of its shard, and the whole room is a step brighter: cold at none, a furnace once the stone is forged.
import { rng } from '../../../core/economy.ts'
import { mix, type Ctx } from '../../screens/stage.ts'

export interface Glass { /** the colour of the shard in each place, as facetAt numbers them, or null */ panes: (string | null)[]; /** facets set, or 4: forged */ level: number }
const LAMP = (w: number, floor: number): [number, number, number] => [Math.round(w / 2 - w * 0.42), Math.round(w / 2 + w * 0.42), Math.round(floor * 0.5)]
const FLOOR = 0.6

export function paintChamber(g: Ctx, w: number, h: number, hue: string, { panes, level }: Glass): void {
  const r = rng('chamber'), floor = Math.round(h * FLOOR), f = Math.min(1, level / 3), warm = [0.12, 0.42, 0.7, 1, 1.15][level], cx = Math.round(w / 2)
  const deep = '#0c0a18', stone = '#2f2a42', light = mix('#ffb765', hue, 0.3)
  const rect = (x: number, y: number, a: number, b: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)) }
  const [lx, rx, ly] = LAMP(w, floor)
  rect(0, 0, w, h, deep)
  // the wall: courses of stone, each lit by the nearest lamp and by the window
  for (let y = 0, row = 0; y < floor; y += 9, row++) for (let x = -(row % 2) * 9; x < w; ) {
    const len = 14 + Math.floor(r() * 9), mx = x + len / 2, lamp = Math.max(0, 1 - Math.min(Math.hypot((mx - lx) / 1.1, y + 4 - ly), Math.hypot((mx - rx) / 1.1, y + 4 - ly)) / (15 + 15 * f)), far = Math.max(0, 1 - Math.hypot((mx - cx) / (w * 0.62), (y - floor * 0.62) / (floor * 0.9)))
    const step = Math.round((lamp * lamp * warm * 0.62 + far * warm * 0.16) * 6) / 6, c = mix(mix(deep, stone, 0.42 + far * 0.4 + r() * 0.12), light, Math.min(0.62, step))
    rect(x, y, len - 1, 8, c); rect(x, y, len - 1, 1, mix(c, '#ffdca8', 0.1 + step * 0.2)); rect(x, y + 7, len - 1, 1, mix(c, '#05030f', 0.4)); rect(x + len - 2, y, 1, 8, mix(c, '#05030f', 0.22))
    if (r() < 0.16) { const at = x + 3 + r() * 6; rect(at, y + 2, 1, 3, mix(c, '#05030f', 0.45)); rect(at + 1, y + 4, 1, 2, mix(c, '#05030f', 0.45)) }
    x += len
  }
  // the vault: ribs of the ceiling coming down into the wall
  for (let i = 0; i < 4; i++) rect(0, i, w, 1, mix('#1a1426', deep, i / 4))
  // the window: an arch of three lights, dark lead between them
  const half = Math.round(Math.min(w * 0.31, 44)), top = Math.round(floor * 0.12), mid = top + (floor - top) * 0.5
  const span = (y: number): number => (y - top < half ? Math.round(Math.sqrt(half * half - (half - (y - top)) ** 2)) : half)
  const third = (x: number, y: number): number => Math.floor(((Math.atan2(x, -(y - mid)) + Math.PI * 2 + Math.PI / 3) % (Math.PI * 2)) / ((Math.PI * 2) / 3)) % 3
  for (let y = top; y < floor; y++) {
    const s = span(y)
    for (let x = -s; x < s; x++) {
      const t = third(x, y), pane = level > 3 ? hue : panes[t], u = Math.abs(x), bar = third(x + 1, y) !== t || third(x, y + 1) !== t, lead = (y + u) % 14 === 0 || (y - u + 140) % 14 === 0
      const odd = (Math.floor((y + u) / 14) + Math.floor((y - u + 140) / 14)) % 2 === 0, away = Math.hypot(x / half, (y - mid) / (floor - mid)), low = (y - top) / (floor - top)
      // a lit pane is brightest toward the edge, where nobody stands in front of it
      const lit = pane ? mix(mix('#1b1030', pane, (odd ? 0.36 : 0.24) + (level > 3 ? 0.16 : 0)), '#fff0c8', level > 3 ? 0.06 + 0.16 * low : 0) : mix('#17122a', '#3a3560', (odd ? 0.42 : 0.2) + 0.16 * low)
      rect(cx + x, y, 1, 1, bar ? (pane ? '#d9a35a' : '#5b4358') : lead ? mix('#120b1e', pane ?? '#241a38', pane ? 0.26 : 0.5) : pane ? mix(lit, pane, Math.min(0.4, Math.max(0, Math.floor(away * 5) - 1) * 0.1)) : lit)
    }
  }
  // its frame: brass over a dark edge, brighter as the room is
  const lip = mix('#8a6a58', '#ffe09a', Math.min(1, warm)), brass = mix('#5b4250', '#c68d4d', Math.min(1, warm)), shade = '#33223a'
  for (let y = top; y < floor; y++) for (const side of [-1, 1]) {
    const x = cx + side * (span(y) + 2)
    rect(x - 2, y, 5, 1, shade); rect(x - 1, y, 3, 1, y % 7 === 0 ? mix(shade, brass, 0.5) : brass); rect(x - 1, y, 1, 1, lip)
  }
  for (let x = -6; x <= 6; x++) { const d = Math.abs(x); rect(cx + x, top - 4 + (d >> 1), 1, 5 - (d >> 1), d < 2 ? lip : brass) } // the keystone of the arch
  for (let i = 0; i < 3; i++) { rect(cx - half - 4 - i * 2, floor - 2 - i * 3, half * 2 + 8 + i * 4, 3, shade); rect(cx - half - 4 - i * 2, floor - 2 - i * 3, half * 2 + 8 + i * 4, 1, i === 2 ? lip : mix(shade, brass, 0.6)) }
  for (const side of [-1, 1]) {
    const x = cx + side * (half + 3), cap = Math.min(floor - 8, top + half)
    rect(x - 4, cap, 9, floor - cap, mix('#2b2038', '#4b3a55', f)); rect(x - 3, cap, 2, floor - cap, mix('#453648', '#7d6070', f)); rect(x + 2, cap, 1, floor - cap, mix('#3d2a3c', '#a8704f', f))
    for (const y of [cap - 4, cap, floor - 6]) { rect(x - 6, y, 13, 4, shade); rect(x - 6, y, 13, 1, lip); rect(x - 5, y + 1, 11, 1, brass) }
    // a banner, with the mark of the stones on it
    const at = cx + side * Math.round(w * 0.42), cloth = mix(mix('#241226', hue, 0.2), hue, 0.2 * warm)
    for (let j = -6; j <= 6; j++) { const drop = Math.floor(floor * 0.36) - Math.abs(j); rect(at + j, 0, 1, drop, Math.abs(j) === 6 ? brass : j % 4 === 0 ? mix(cloth, '#05030f', 0.22) : cloth); rect(at + j, drop - 2, 1, 2, lip) }
    for (let i = -4; i < 5; i++) { const e = 4 - Math.abs(i); rect(at - e, floor * 0.15 + i, e * 2 + 1, 1, lip); if (e > 1) rect(at - e + 1, floor * 0.15 + i, e * 2 - 1, 1, shade) }
    // the lamp's iron; its flame is drawn as it burns (lampLight)
    const y = ly
    rect(at - 5, y + 4, 11, 1, lip); rect(at - 4, y + 5, 9, 2, brass); rect(at - 3, y + 7, 7, 2, mix(shade, brass, 0.6)); rect(at - 1, y + 9, 3, 8, '#3a2a30'); rect(at - 1, y + 9, 1, 8, brass); rect(at - 3, y + 17, 7, 1, brass)
  }
  // the floor: flagstones going away from you, and the light lying on them, thrown by the window in its own colours
  for (let y = floor; y < h; y++) { const d = (y - floor) / (h - floor); rect(0, y, w, 1, mix(mix('#2b2236', light, 0.1 * warm), deep, d * 0.62)) }
  for (let i = 0, y = floor; y < h; i++, y += 3 + i * 2) { rect(0, y, w, 1, mix('#120d1c', deep, (y - floor) / (h - floor))); const n = 9; for (let j = -n; j <= n; j++) { const x = cx + (j + (i % 2) / 2) * (w / 9) * (0.72 + (y - floor) / (h - floor) * 0.8); for (let q = 0; q < 3 + i * 2 && y + q < h; q++) rect(x, y + q, 1, 1, mix('#120d1c', deep, 0.3)) } }
  rect(0, floor, w, 1, mix('#5a4252', light, 0.4 * f))
  for (let y = floor + 1; y < h; y++) {
    const d = (y - floor) / (h - floor), a = 1 - ((d - 0.5) / 0.62) ** 2
    if (a <= 0) continue
    const s = Math.round(Math.sqrt(a) * w * 0.52), left = level > 3 ? hue : panes[2] ?? panes[0], right = level > 3 ? hue : panes[1] ?? panes[0]
    const reach = s + (y % 2 ? 2 : 0)
    for (const [part, k] of [[1, 0.05], [0.8, 0.06], [0.6, 0.07]] as const) {
      g.globalAlpha = k * (0.4 + 0.6 * Math.min(1, warm))
      if (left) rect(cx - reach * part, y, reach * part, 1, left)
      if (right) rect(cx, y, reach * part, 1, right)
    }
    g.globalAlpha = 1
  }
}

/** The lamps as they burn: embers in a cold room, taller and whiter with every facet. Eight times a second, on the room's own grid. */
export function lampLight(g: Ctx, w: number, h: number, t: number, level: number, hue: string): void {
  const [lx, rx, y] = LAMP(w, Math.round(h * FLOOR)), tall = [1, 5, 8, 11, 13][level], rect = (x: number, yy: number, a: number, b: number, c: string) => { g.fillStyle = c; g.fillRect(x, yy, a, b) }
  for (const [n, x] of [lx, rx].entries()) {
    const flick = Math.sin(t * 9 + n * 2) + Math.sin(t * 15.7 + n), reach = tall + (level ? Math.round(flick * 0.7) : 0)
    // its light on the wall, in flat steps
    if (level) for (const [k, a] of [[reach + 9, 0.07], [reach + 5, 0.1], [reach + 2, 0.14]] as const) { g.globalAlpha = a; for (let j = -k; j <= k; j++) { const s = Math.floor(Math.sqrt(k * k - j * j)); rect(x - s, y - 1 + j, s * 2 + 1, 1, '#ffb765') } g.globalAlpha = 1 }
    rect(x - 4, y + 2, 9, 2, level ? '#e0642e' : '#5a2c2c'); rect(x - 2, y + 2, 2, 1, level ? '#ffd27a' : '#a8482e'); rect(x + 1, y + 3, 2, 1, level ? '#ffd27a' : '#c25a30')
    if (!level) { if (flick > 0.7) rect(x + (n ? 1 : -1), y, 1, 1, '#c25a30'); continue }
    for (let i = 0; i < reach; i++) {
      const p = i / reach, lean = Math.round(Math.sin(t * 8 + i * 0.6 + n * 2) * p * 1.7), wide = Math.max(0, Math.round(4 * Math.sqrt(Math.max(0, 1 - p)) * (p < 0.18 ? 0.8 : 1)))
      rect(x - wide + lean, y + 2 - i, wide * 2 + 1, 1, '#e2552c')
      if (p < 0.78 && wide > 1) rect(x - wide + 1 + lean, y + 2 - i, wide * 2 - 1, 1, '#ff9a3c')
      if (p < 0.56 && wide > 2) rect(x - wide + 2 + lean, y + 2 - i, wide * 2 - 3, 1, '#ffd766')
      if (p < 0.32 && wide > 2) rect(x - 1 + lean, y + 2 - i, 3, 1, '#fff6d8')
    }
    const spark = (t * 1.3 + n * 0.5) % 1
    if (level > 1) rect(x + Math.round(Math.sin(t * 3 + n) * 3), Math.round(y - reach - spark * 9), 1, 1, spark < 0.6 ? '#ffd27a' : hue)
  }
}
