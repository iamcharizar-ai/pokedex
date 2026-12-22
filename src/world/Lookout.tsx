// A timber lookout above the trees: your room. Everything in it is on one pixel grid, two screen pixels to one of the room's. The house is painted here;
// what stands in it is put on top by MyRoom.tsx, at the places room.ts works out.
import { useEffect, useRef } from 'react'
import { brush, disc, mix, OUTSIDE, outside, type Put } from './windows.ts'
import type { LookKind } from '../../core/room.ts'
import type { Plan } from './room.ts'

const INK = '#291c33', BEAM = '#4e2a40', OAK = '#8f4c42', EDGE = '#c97a4e', GOLD = '#efac5b'
const WALL = ['#6b394e', '#643449', '#5d3047'], FLOORS = ['#a35a45', '#99523f', '#ac6249', '#924c3e']
export const LAMPS: Record<string, { glow: string; core: string; lit: string; dim: string; tint: string }> = {
  amber: { glow: '#ffb14e', core: '#fff3b8', lit: '#ffd070', dim: '#c9702c', tint: '#ff9a3c' },
  moon: { glow: '#8fb6ff', core: '#f4f8ff', lit: '#c3d8ff', dim: '#5b76c4', tint: '#3f5fd0' },
  rose: { glow: '#ff86a8', core: '#fff0ee', lit: '#ffb7c4', dim: '#c4476c', tint: '#e0406f' },
  firefly: { glow: '#b7e85a', core: '#fbffd6', lit: '#dcf58c', dim: '#6f9a34', tint: '#5fae3c' },
}
const RUGS: Record<string, [string, string, string, string]> = { ember: ['#a63349', '#c8505a', '#f0b04e', '#5c1f3a'], moss: ['#4f8a5c', '#7cb46c', '#e8d79a', '#274f48'], tide: ['#2f7fa4', '#5cb4c8', '#eaf4ea', '#1f4a78'], ball: ['#d8404a', '#f2e8dc', '#ffffff', '#33243f'] }

/** A rug lying on the boards, by rows: the far edge is shorter than the near one. */
export function rug(r: Put, id: string, x: number, y: number, a: number, b: number): void {
  const [c, lit, mark, dark] = RUGS[id] ?? RUGS.ember, oval = id === 'moss' || id === 'ball'
  const half = (j: number, k = 1) => (oval ? a * k * Math.sqrt(Math.max(0, 1 - (j / (b * k + 0.4)) ** 2)) : a * k * (0.86 + 0.14 * ((j + b) / (2 * b))))
  const ring = (k: number, q: string, down = 0) => { const n = Math.round(b * k); for (let j = -n; j <= n; j++) { const m = Math.round(half(j, k)); r(x - m, y + j + down, m * 2, 1, q) } }
  ring(1.02, '#4a2338', 2)
  if (id === 'ball') {
    ring(1, dark); ring(0.95, c); for (let j = 0; j <= Math.round(b * 0.95); j++) { const m = Math.round(half(j, 0.95)); r(x - m, y + j, m * 2, 1, j > b * 0.75 ? '#d5c9c6' : lit) }
    for (let j = Math.round(-b * 0.9); j < -b * 0.35; j++) { const m = Math.round(half(j, 0.95) * 0.8); r(x - m, y + j, Math.round(m * 0.7), 1, '#ee6a68') }
    r(x - half(0, 0.98), y - 2, half(0, 0.98) * 2, 4, dark); ring(0.34, dark); ring(0.25, mark); ring(0.13, '#cfc6d6')
  } else if (id === 'moss') { for (const [k, q] of [[1, dark], [0.96, c], [0.84, lit], [0.76, mark], [0.7, c], [0.54, lit], [0.46, dark], [0.42, c], [0.24, mark], [0.16, lit]] as const) ring(k, q); for (let i = 0; i < 60; i++) { const t = i * 0.55, k = 0.9 - (i % 4) * 0.17; r(x + Math.cos(t) * a * k, y + Math.sin(t) * b * k, 2, 1, i % 2 ? mark : dark) } }
  else {
    ring(1, dark); ring(0.97, c); ring(0.86, mark); ring(0.82, c); const n = Math.round(b * 0.8)
    // a row of diamonds down the middle and half ones at the sides, woven in steps of two rows
    const kilim = (j: number, w: number) => { const step = Math.max(9, Math.round(b * 0.52)), f = (((j + step * 4) % step) / step) * 2 - 1, d = 1 - Math.abs(f); for (const [at, wide] of [[0, 0.3], [-0.62, 0.2], [0.62, 0.2]] as const) for (const [k, q] of [[1, dark], [0.78, mark], [0.5, c], [0.3, lit]] as const) { const m = Math.round((w * wide * (d - (1 - k))) / 2) * 2; if (m > 0) r(x + at * w - m, y + j, m * 2, 1, q) } if (Math.abs(j) === n) r(x - w + 2, y + j, w * 2 - 4, 1, lit) }
    for (let j = -n; j <= n; j++) for (let i = -10; i <= 10; i++) {
      const w = half(j, 0.8), p = x + (i * w) / 10.5
      if (id === 'tide') { const q = Math.round(Math.sin(i * 1.05) * 2); if ((j + q + 40) % 7 < 2) r(p, y + j, Math.ceil(w / 10) + 1, 1, (j + q + 40) % 7 ? mark : lit) }
      else if (i === 0) kilim(j, w)
    }
    // tassels at both ends
    for (let j = -b + 1; j <= b; j += 2) { const m = Math.round(half(j)); r(x - m - 3, y + j, 3, 1, mark); r(x + m, y + j, 3, 1, mark) }
  }
}
export function lantern(r: Put, x: number, y: number, id: string): void {
  const l = LAMPS[id] ?? LAMPS.amber
  r(x - 5, y - 15, 11, 2, INK); r(x - 4, y - 15, 9, 1, '#a9764a'); r(x - 3, y - 17, 7, 2, '#7c4f3e'); r(x - 1, y - 19, 3, 2, INK)
  r(x - 6, y - 13, 13, 12, INK); r(x - 5, y - 13, 11, 11, l.dim); r(x - 4, y - 12, 9, 9, l.lit); r(x - 2, y - 10, 5, 7, l.core); r(x - 1, y - 13, 1, 11, '#7c4f3e'); r(x - 6, y - 7, 13, 1, '#7c4f3e'); r(x - 6, y - 2, 13, 2, '#a9764a'); r(x - 5, y, 11, 1, INK)
}
/** The house itself, once: everything but what is outside the glass. `framed`, `stools`: which places have something in them that needs one. */
function house(r: Put, g: CanvasRenderingContext2D, p: Plan, look: Record<LookKind, string>, badges: number, framed: readonly [number, number][], stools: readonly [number, number][]): void {
  const { w, h, floor, side, win, sill, desk, shelves } = p, lamp = LAMPS[look.lamp] ?? LAMPS.amber, soft = (a: number, d: () => void) => { g.globalAlpha = a; d(); g.globalAlpha = 1 }
  // log walls
  for (let y = 0, i = 0; y < floor; y += 9, i++) { r(0, y, w, 9, WALL[i % 3]); r(0, y, w, 1, '#8a4b56'); r(0, y + 1, w, 1, '#77404f'); r(0, y + 8, w, 1, '#472539'); for (let x = (i * 53) % 47; x < w; x += 47) { r(x, y + 3, 7, 1, '#532b42'); r(x + 2, y + 5, 4, 1, '#532b42') } }
  // the light of the lamp, in three steps, on the wall
  for (const [a, k] of [[0.1, 62], [0.12, 42], [0.16, 25]] as const) soft(a, () => disc(r, p.lamp[0], p.lamp[1] - 5, k * 1.35, k, lamp.glow))
  // bookcase
  const rows = shelves[1] - shelves[0], top = shelves[0] - rows + 3
  r(0, top - 5, side + 3, floor - top + 5, INK); r(0, top - 4, side + 2, 4, OAK); r(0, top - 4, side + 2, 1, GOLD); r(0, top, side, floor - top, '#3a2136')
  r(side - 3, top, 4, floor - top, OAK); r(side - 3, top, 1, floor - top, EDGE); r(side, top, 1, floor - top, BEAM)
  shelves.forEach((y, i) => {
    r(0, y - rows + 4, side - 3, 5, '#2c182c')
    for (let x = 4; x < side - 4; x += 11) r(x, y - rows + 8, 1, rows - 8, '#432841')
    const from = i === 1 ? 2 : 33, to = i === 1 ? side - 34 : side - 4
    for (let x = from, n = i * 3; x + 3 <= to; n++) { const wide = 3 + (n % 3 === 0 ? 1 : 0), tall = Math.min(rows - 9, 14 + ((n * 7) % 9)), c = ['#3f8f92', '#c84f4f', '#6a51a0', '#d0913f', '#4f7fb8'][n % 5]; r(x, y - tall, wide, tall, INK); r(x, y - tall, wide - 1, tall, c); r(x, y - tall, 1, tall, mix(c, '#ffffff', 0.3)); r(x, y - tall + 3, wide - 1, 1, '#ffe2a0'); r(x, y - 4, wide - 1, 1, '#ffe2a0'); x += wide }
    r(0, y, side - 2, 4, OAK); r(0, y, side - 2, 1, GOLD); r(0, y + 3, side - 2, 1, BEAM); r(0, y + 4, side - 3, 2, '#22132a')
  })
  // the window: frame, sill, curtains
  const { x: wx, y: wy, w: ww } = win, bar = (x: number, y: number, a: number, b: number) => { r(x - 1, y - 1, a + 2, b + 2, INK); r(x, y, a, b, OAK); r(x, y, a, 1, EDGE); r(x, y, 1, b, EDGE); r(x + a - 1, y, 1, b, BEAM) }
  bar(wx - 4, wy - 5, ww + 8, 4); bar(wx - 4, wy - 1, 4, sill - wy + 1); bar(wx + ww, wy - 1, 4, sill - wy + 1); bar(Math.round(wx + ww / 2) - 1, wy, 3, sill - wy); bar(wx, wy + Math.round((sill - wy) * 0.34), ww, 2)
  r(wx - 9, wy - 9, ww + 18, 3, INK); r(wx - 9, wy - 9, ww + 18, 2, GOLD); r(wx - 11, wy - 10, 3, 4, GOLD); r(wx + ww + 8, wy - 10, 3, 4, GOLD)
  const fall = sill + 6 - (wy - 6), tie = fall * 0.6
  for (let j = 0; j < fall; j++) { const n = Math.round(5 + (j < tie ? ((tie - j) / tie) ** 1.6 * 12 : (j - tie) * 0.12)); for (let i = 0; i < n; i++) { const c = Math.abs(j - tie) < 2 ? GOLD : ['#611f42', '#a62748', '#d6404b', '#ef6050', '#b52c4a'][Math.floor((i * 8) / n + 0.3) % 5]; r(wx - 9 + i, wy - 6 + j, 1, 1, c); r(wx + ww + 8 - i, wy - 6 + j, 1, 1, c) } }
  r(wx - 8, sill, ww + 16, 6, INK); r(wx - 7, sill, ww + 14, 4, OAK); r(wx - 7, sill, ww + 14, 1, '#ffcb7c'); r(wx - 7, sill + 3, ww + 14, 1, BEAM); r(wx - 3, sill + 6, ww + 6, 3, '#4a2539')
  // under the sill: a chest to sit on
  const bx = wx + 2, bw = ww - 4, seat = floor - 20
  r(bx - 2, seat - 7, bw + 4, 29, INK); r(bx, seat + 1, bw, 19, OAK); r(bx, seat + 1, bw, 1, '#5f3035'); r(bx, seat + 19, bw, 1, BEAM)
  for (let i = 0, n = Math.max(3, Math.round(bw / 26)); i < n; i++) { const a = bx + 3 + (i * (bw - 3)) / n, b = (bw - 3) / n - 3; r(a, seat + 4, b, 13, '#5c3040'); r(a + 1, seat + 5, b - 2, 11, '#a55c48'); r(a + 1, seat + 5, b - 2, 1, EDGE); r(a + b - 2, seat + 5, 1, 11, '#7a4040') }
  // a cushion along it, and one leaning at each end
  r(bx - 1, seat - 6, bw + 2, 7, '#b8344a'); r(bx, seat - 6, bw, 2, '#e0626a'); r(bx - 1, seat - 1, bw + 2, 2, '#7a2143'); for (let i = 1; i < 5; i++) r(bx + (i * bw) / 5, seat - 5, 1, 5, '#8b2243')
  for (const [x, c, d, e] of [[bx + 3, '#3f8f92', '#7cc4b8', '#28626e'], [bx + bw - 19, '#d0913f', '#ffd070', '#8f5a2c']] as const) { r(x - 1, seat - 17, 18, 12, INK); r(x, seat - 16, 16, 10, c); r(x + 1, seat - 16, 13, 2, d); r(x, seat - 8, 16, 2, e); r(x + 7, seat - 12, 2, 2, d); r(x - 1, seat - 17, 1, 1, '#643449'); r(x + 16, seat - 17, 1, 1, '#643449') }
  // the league's pennant, a star for each badge up to eight, when there is wall for it
  if (floor > 130) {
    const x = w - Math.round(side / 2) - 8, y = 0
    r(x - 1, y, 20, 21, INK); for (let j = 0; j < 27; j++) { const d = Math.max(0, j - 19); r(x + d, y + j, 18 - 2 * d, 1, GOLD); r(x + 1 + d, y + j, 16 - 2 * d, 1, j < 3 ? '#1f2f63' : '#2d4584') }
    for (let i = 0; i < 8; i++) { const a = x + 3 + (i % 4) * 3, b = y + 8 + Math.floor(i / 4) * 4; r(a, b, 2, 3, i < badges ? '#ffe483' : '#1f2f63') }
  }
  // frames, only round what hangs in them
  for (const [x, y] of framed) { r(x - 13, y - 26, 29, 30, '#3f2036'); r(x - 14, y - 27, 28, 29, INK); r(x - 13, y - 26, 26, 27, OAK); r(x - 13, y - 26, 26, 1, GOLD); r(x - 13, y - 26, 1, 27, EDGE); r(x - 11, y - 24, 22, 23, '#e9d9b4'); r(x - 11, y - 24, 22, 2, '#c6ae83'); r(x - 11, y - 24, 1, 23, '#c6ae83') }
  // desk
  const dx = w - Math.max(53, side + 1)
  r(dx - 2, desk, w - dx + 2, 6, INK); r(dx - 1, desk, w, 4, OAK); r(dx - 1, desk, w, 1, '#ffcb7c'); r(dx - 1, desk + 3, w, 1, BEAM)
  r(dx + 2, desk + 5, w, floor - desk - 2, INK); r(dx + 3, desk + 5, w, floor - desk - 4, '#7a4040'); r(dx + 3, desk + 5, 1, floor - desk - 4, EDGE)
  const mid = Math.round((dx + 4 + w) / 2); for (const x of [dx + 6, mid + 1]) { r(x, desk + 7, mid - dx - 7, floor - desk - 11, '#5c3040'); r(x + 1, desk + 8, mid - dx - 9, floor - desk - 14, OAK); r(x + 1, desk + 8, mid - dx - 9, 1, EDGE); r(x + (mid - dx - 9) / 2, desk + 7 + (floor - desk - 12) / 2, 4, 2, GOLD) }
  // floorboards, wider the nearer they are
  r(0, floor - 2, w, 3, INK); r(0, floor - 2, w, 1, OAK)
  for (let y = floor + 1, i = 0; y < h; i++) { const t = 6 + Math.floor(i * 0.9); r(0, y, w, t, FLOORS[i % 4]); r(0, y, w, 1, '#c77a55'); r(0, y + t - 1, w, 1, '#6f3639'); for (let x = (i * 67) % 59; x < w; x += 59 + i * 4) { r(x, y, 1, t, '#6f3639'); r(x + 2, y + 2, 1, 1, '#6f3639') } for (let n = 0; n < 5; n++) r((n * 71 + i * 37) % w, y + 2 + (n % Math.max(1, t - 4)), 8 + (n * 5) % 13, 1, i % 2 ? '#b56a4d' : '#8c4840'); y += t }
  soft(0.4, () => r(0, floor + 1, w, 3, '#3c1d33')); soft(0.28, () => { r(0, floor + 4, side + 4, 4, '#3c1d33'); r(dx, floor + 4, w, 4, '#3c1d33') })
  // the window falls across the floor in two panes
  const out = OUTSIDE[look.view] ?? OUTSIDE.lake
  soft(0.26, () => { for (let j = 0; j < (h - floor) * 0.72; j++) { const k = 1 + j * 0.006, a = wx + 4 - j * 0.42; for (const i of [0, 1]) r(a + i * (ww / 2) * k, floor + 3 + j, (ww / 2 - 5) * k, 1, out.light) } })
  rug(r, look.rug, p.rug.x, p.rug.y, p.rug.a, p.rug.b)
  for (const [x, y] of stools) { soft(0.35, () => disc(r, x + 2, y + 13, 14, 2, '#2a1230')); r(x - 11, y + 3, 4, 11, INK); r(x + 7, y + 3, 4, 11, INK); r(x - 10, y + 3, 2, 10, OAK); r(x + 8, y + 3, 2, 10, '#6d3a3c'); r(x - 8, y + 7, 16, 2, '#6d3a3c'); disc(r, x, y + 1, 14, 3, INK); disc(r, x, y + 1, 13, 2, OAK); disc(r, x, y, 13, 2, '#c47b50'); r(x - 9, y - 1, 12, 1, '#e5a468') }
  // beams over all of it
  r(0, 0, w, 5, INK); r(0, 0, w, 4, BEAM); r(0, 3, w, 1, OAK)
  soft(0.14, () => r(0, 0, w, h, lamp.tint))
  // the lamp hangs from the beam
  r(p.lamp[0], 4, 1, p.lamp[1] - 22, INK); lantern(r, p.lamp[0], p.lamp[1], look.lamp)
}
/** The room behind everything in it. */
export function Lookout({ plan, k, look, badges, framed, stools }: { plan: Plan; k: number; look: Record<LookKind, string>; badges: number; framed: readonly [number, number][]; stools: readonly [number, number][] }) {
  const ref = useRef<HTMLCanvasElement>(null), key = JSON.stringify([plan, look, badges, framed, stools])
  useEffect(() => {
    const g = ref.current?.getContext('2d')
    if (!g) return
    const { w, h, win, lamp } = plan, kept = document.createElement('canvas'); kept.width = w; kept.height = h
    const q = kept.getContext('2d')!; house(brush(q), q, plan, look, badges, framed, stools)
    // the glass is cut out of the house, so what is outside shows through it
    const bar = Math.round((win.y + win.y + (win.h) * 0.68) / 2), mid = Math.round(win.x + win.w / 2)
    for (const [x, a] of [[win.x, mid - 2 - win.x], [mid + 3, win.x + win.w - mid - 3]] as const) for (const [y, b] of [[win.y, bar - 1 - win.y], [bar + 3, win.y + win.h - bar - 3]] as const) q.clearRect(x, y, a, b)
    const over = document.createElement('canvas'); over.width = w; over.height = h
    const o = over.getContext('2d')!; house(brush(o), o, plan, look, badges, framed, stools)
    // the curtains and the lamp hang in front of the glass
    const front = brush(g), glow = LAMPS[look.lamp] ?? LAMPS.amber, fall = win.h + 12, tie = fall * 0.6
    const paint = (t: number) => {
      g.save(); g.beginPath(); g.rect(win.x, win.y, win.w, win.h); g.clip(); g.translate(win.x, win.y); outside(g, look.view, win.w, win.h, t); g.restore()
      g.drawImage(kept, 0, 0)
      for (let j = 6; j < fall - 6; j++) { const n = Math.round(5 + (j < tie ? ((tie - j) / tie) ** 1.6 * 12 : (j - tie) * 0.12)) - 9, y = win.y - 6 + j; if (n > 0) { g.drawImage(over, win.x, y, n, 1, win.x, y, n, 1); g.drawImage(over, win.x + win.w - n, y, n, 1, win.x + win.w - n, y, n, 1) } }
      const [x, y] = lamp; g.drawImage(over, x - 7, 4, 15, y, x - 7, 4, 15, y)
      // the flame breathes; dust, or fireflies, in its light
      if (t % 9 > 5) front(x - 1, y - 9, 3, 4, '#ffffff')
      g.globalAlpha = 0.1; disc(front, x, y - 6, 13 + (t % 8 > 4 ? 1 : 0), 12, glow.glow); g.globalAlpha = 1
      for (let i = 0; i < 12; i++) { const a = (i * 43 + 17 + Math.sin(t * 0.07 + i) * 6 + w) % w, b = 8 + ((i * 37 + t * (i % 2 ? 0.35 : -0.25)) % (h - 40) + h - 40) % (h - 40); if (look.lamp === 'firefly' ? (t + i * 3) % 11 < 7 : (t + i * 5) % 20 < 12) front(a, b, 1, 1, look.lamp === 'firefly' ? '#e6ff8a' : glow.lit) }
    }
    paint(0)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let t = 0
    const id = setInterval(() => { if (!document.hidden && ref.current?.offsetWidth) paint(++t) }, 180)
    return () => clearInterval(id)
  }, [key])
  return <canvas ref={ref} width={plan.w} height={plan.h} style={{ width: plan.w * k, height: plan.h * k }} aria-hidden className="lookout" />
}
