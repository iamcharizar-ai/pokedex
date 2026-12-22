// What stands at the camp, painted on the scene's own pixel grid: the path out, the tent, the fire, a lantern. Drawn here, nothing borrowed.
import { mix, type Ctx } from '../screens/stage.ts'
import { scatter, toned } from './scenes/kit.ts'

const r = (g: Ctx, x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) }
const disc = (g: Ctx, cx: number, cy: number, rx: number, ry: number, c: string) => { for (let y = -ry; y <= ry; y++) { const half = Math.round(rx * Math.sqrt(1 - (y * y) / ((ry + 0.5) * (ry + 0.5)))); r(g, cx - half, cy + y, half * 2 + 1, 1, c) } }

export interface CampState { w: number; h: number; horizon: number; dark: number; /** 0 to 1 of dawn or dusk */ warm?: number; t: number; /** ground colour under the path */ soil: string }

/** Down the middle of the path, and half its width, at a share `d` of the way from the horizon to your feet. */
const bend = (w: number, d: number): number => w * (0.56 + Math.sin(d * 4.4 + 0.5) * 0.13 * (1 - d) - d * 0.05)
const broad = (w: number, d: number): number => 1.5 + d * d * w * 0.36
/** The path: narrow at the horizon, wide at your feet, with a bend. Trodden earth: pale where feet fall, two ruts, stones pushed to the sides, its edge
 *  eaten into by what grows there. It stands still, so it is painted once for a size and an hour and kept. */
export function paintPath(g: Ctx, s: CampState): void {
  const { w, h, horizon: hy, dark, warm = 0 } = s, key = [w, h, hy, Math.round(dark * 12), Math.round(warm * 8), s.soil].join('/')
  let kept = PATHS.get(key)
  if (!kept) {
    kept = document.createElement('canvas'); kept.width = w; kept.height = h
    if (PATHS.size > 5) PATHS.delete(PATHS.keys().next().value!)
    PATHS.set(key, kept); drawPath(kept.getContext('2d')!, s)
  }
  ;(g as CanvasRenderingContext2D).drawImage(kept, 0, 0)
}
const PATHS = new Map<string, HTMLCanvasElement>()
function drawPath(g: Ctx, { w, h, horizon: hy, dark, warm = 0, soil: at }: CampState): void {
  const tone = (c: string) => toned(c, dark, warm), of = (to: string, k: number) => tone(mix(at, to, k)), rnd = scatter(811)
  const soil = tone(at.startsWith('#') ? at : mix(at, at, 0)), lit = of('#fff2cf', 0.24), pale = of('#fff2cf', 0.12), low = of('#3a2348', 0.2), edge = of('#2a1a3c', 0.42), stone = of('#d9d6e4', 0.5), n = h - hy
  // the edge wanders in bites a few rows deep, not row by row
  const bite = (y: number, side: number) => { const a = Math.floor(y / 3), b = Math.sin(a * 12.9898 + side * 78.2) * 43758.5; return (b - Math.floor(b)) * 2 - 1 }
  for (let y = hy + 1; y < h; y++) {
    const d = (y - hy) / n, half = broad(w, d), x = bend(w, d), a = x - half + bite(y, 1) * (0.4 + d * 3.2), b = x + half + bite(y, 2) * (0.4 + d * 3.2), rim = 1 + d * 1.6
    r(g, a - rim, y, b - a + rim * 2, 1, edge); r(g, a, y, b - a, 1, low); r(g, a + rim, y, b - a - rim * 2.6, 1, soil)
    // worn pale down the middle, two ruts either side of it
    r(g, x - half * 0.24, y, half * 0.52, 1, pale)
    if (d > 0.08) for (const q of [-0.46, 0.42]) { r(g, x + half * q, y, 1 + d * 3, 1, low); r(g, x + half * q - 1, y, 1, 1, lit) }
  }
  // patches of light and shade, flat to the ground
  for (let i = 0; i < 46; i++) { const d = 0.1 + Math.pow(rnd(1000) / 1000, 0.8) * 0.88, half = broad(w, d), x = bend(w, d) + (rnd(160) / 100 - 0.8) * half * 0.8, y = hy + d * n, a = 1 + d * (3 + rnd(9)), b = Math.max(0, Math.round(d * (rnd(3)))); disc(g, x, y, Math.round(a), b, i % 3 ? pale : low); if (i % 3 && b) r(g, x - a * 0.6, y - b, a, 1, lit) }
  // stones: most at the sides, where feet have pushed them
  for (let i = 0; i < 40; i++) { const d = 0.12 + Math.pow(rnd(1000) / 1000, 0.7) * 0.86, half = broad(w, d), side = i % 2 ? 1 : -1, x = bend(w, d) + side * half * (i % 5 === 0 ? rnd(60) / 100 : 0.74 + rnd(24) / 100), y = hy + d * n, a = Math.max(1, Math.round(d * (1.5 + rnd(3)))); r(g, x - a, y + 1, a * 2 + 2, 1, edge); r(g, x - a, y - a + 1, a * 2, a, stone); r(g, x - a, y - a + 1, a, 1, lit); r(g, x + a - 1, y - a + 2, 1, a - 1, low) }
}

export function paintTent(g: Ctx, x: number, y: number, dark: number, lamp: boolean): void {
  const W = 58, H = 40, cloth = mix('#d8452f', '#141a3a', dark * 0.5), shade = mix(cloth, '#000000', 0.28), lit = mix(cloth, '#ffd9a0', 0.32), trim = mix('#f3e3bd', '#1a2146', dark * 0.45)
  g.globalAlpha = 0.28; disc(g, x + 2, y, W / 2 + 5, 4, '#0a1024'); g.globalAlpha = 1
  for (let i = 0; i < H; i++) {
    const half = Math.round((i / H) * (W / 2)), yy = y - H + i
    r(g, x - half, yy, half, 1, i % 9 === 8 ? shade : cloth)
    r(g, x, yy, half, 1, shade)
    r(g, x - half, yy, 2, 1, trim); r(g, x + half - 1, yy, 1, 1, mix(shade, '#000000', 0.3))
    if (i > 4) r(g, x - half + 2, yy, 2, 1, lit)
  }
  // the way in, lit from inside after dark
  for (let i = 0; i < 27; i++) { const half = Math.round((i / 27) * 9), yy = y - 27 + i; r(g, x - 8 - half, yy, half * 2, 1, lamp ? mix('#ffcf6a', '#c96a1c', i / 40) : '#2a1a22'); r(g, x - 8 + half, yy, 2, 1, trim) }
  r(g, x - 1, y - H - 5, 2, 7, mix('#8a5a34', '#141a3a', dark * 0.4))
  r(g, x + 1, y - H - 5, 8, 4, mix('#ffc93a', '#141a3a', dark * 0.35)); r(g, x + 7, y - H - 4, 2, 2, mix('#d8892a', '#141a3a', dark * 0.35))
  for (const k of [-1, 1]) { r(g, x + k * (W / 2 + 4), y - 1, 2, 3, '#5a4030'); for (let i = 0; i < 7; i++) r(g, x + k * (W / 2 - 2 + i), y - 7 + i, 1, 1, trim) }
}

export function paintFire(g: Ctx, x: number, y: number, t: number, dark: number): void {
  if (dark > 0.1) for (const [rad, a] of [[34, 0.07], [24, 0.1], [14, 0.14]] as const) { g.globalAlpha = a * (0.6 + dark) * (1 + 0.12 * Math.sin(t * 0.9)); disc(g, x, y - 3, rad, Math.round(rad * 0.5), '#ffab3a') }
  g.globalAlpha = 1
  const stone = mix('#8d93a6', '#141a3a', dark * 0.45)
  for (const [dx, dy] of [[-9, 0], [-7, 3], [-2, 4], [3, 4], [7, 2], [9, 0]]) { disc(g, x + dx, y + dy, 2, 1, stone); r(g, x + dx - 1, y + dy - 1, 2, 1, mix(stone, '#ffffff', 0.25)) }
  r(g, x - 8, y, 16, 2, '#6b4326'); r(g, x - 5, y - 2, 11, 2, '#855632')
  const f = t % 4, tall = [13, 15, 12, 14][f], lean = [0, 1, 0, -1][f]
  for (let i = 0; i < tall; i++) { const k = i / tall, half = Math.max(0, Math.round((1 - k) * (5 + (i === 2 ? 1 : 0)))), cx = x + Math.round(lean * k * 2); r(g, cx - half, y - 2 - i, half * 2 + 1, 1, k < 0.35 ? '#ff7a1f' : '#ff9a2f'); if (half > 1) r(g, cx - half + 2, y - 2 - i, Math.max(1, half * 2 - 3), 1, k < 0.55 ? '#ffd75a' : '#ffb53a') }
  r(g, x - 1, y - 4, 3, 3, '#fff3c0')
  for (let i = 0; i < 4; i++) { const a = (t * 1.3 + i * 11) % 34; g.globalAlpha = 1 - a / 34; r(g, x + Math.round(Math.sin((t + i * 9) * 0.3) * 4) + i * 2 - 4, y - 14 - a, 1, 1, '#ffc65a') }
  g.globalAlpha = 1
}

/** A pole with a board on it: where you are, and somewhere to go. */
export function paintPost(g: Ctx, x: number, y: number, dark: number): void {
  const wood = mix('#8a5a34', '#141a3a', dark * 0.45), lit = mix(wood, '#ffe0a8', 0.3), low = mix(wood, '#000000', 0.3)
  g.globalAlpha = 0.25; disc(g, x + 1, y, 6, 2, '#0a1024'); g.globalAlpha = 1
  r(g, x - 1, y - 26, 3, 26, wood); r(g, x - 1, y - 26, 1, 26, lit)
  r(g, x - 11, y - 25, 21, 8, wood); r(g, x - 11, y - 25, 21, 1, lit); r(g, x - 11, y - 18, 21, 1, low); r(g, x + 10, y - 24, 2, 6, wood); r(g, x + 12, y - 22, 1, 2, wood)
  r(g, x - 9, y - 15, 17, 6, wood); r(g, x - 9, y - 15, 17, 1, lit); r(g, x - 11, y - 14, 2, 4, wood)
  r(g, x - 8, y - 22, 12, 1, low); r(g, x - 6, y - 12, 10, 1, low)
}
export function paintFireflies(g: Ctx, w: number, h: number, horizon: number, t: number, dark: number): void {
  if (dark < 0.35) return
  for (let i = 0; i < 14; i++) {
    const x = (i * 37 + Math.sin((t + i * 20) * 0.06) * 12 + w) % w, y = horizon + 6 + ((i * 53) % Math.round((h - horizon) * 0.55)) + Math.cos((t + i * 13) * 0.08) * 6
    const a = Math.max(0, Math.sin((t + i * 17) * 0.13)); if (a <= 0) continue
    g.globalAlpha = a * dark; r(g, x, y, 1, 1, '#f4ff9a'); g.globalAlpha = a * dark * 0.25; r(g, x - 1, y - 1, 3, 3, '#d8ff6a')
  }
  g.globalAlpha = 1
}
