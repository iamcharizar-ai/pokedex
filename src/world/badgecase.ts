// A case for one league's badges: a wooden tray lined with velvet, a hollow for each, and light along the glass. On the pixel grid the badges are on.
import type { Ctx } from '../screens/stage.ts'
import { scatter } from './scenes/kit.ts'
import { brush, disc } from './windows.ts'

/** Lit, body, fold and deep: another cloth for each league, so the shelf of them is not one colour. */
const CLOTH = [['#8f2f55', '#742246', '#591838', '#38102a'], ['#3f6f8f', '#2f5878', '#22435f', '#152b42'], ['#5a4596', '#48367d', '#362761', '#211842'], ['#3d7a5a', '#2e6349', '#214c39', '#143026']]
export function velvet(league: number, got: readonly boolean[], cols: number, rows: number, sel: number | null, full: boolean) {
  let kept: HTMLCanvasElement | null = null
  const [lit, body, fold, deep] = CLOTH[league % CLOTH.length], INK = '#291c33'
  return (g: Ctx, w: number, h: number, t: number) => {
    const cw = (w - 16) / cols, ch = (h - 16) / rows, at = (i: number): [number, number] => { const r = Math.floor(i / cols), n = Math.min(cols, got.length - r * cols); return [Math.round(8 + (i % cols + 0.5 + (cols - n) / 2) * cw), Math.round(8 + (r + 0.5) * ch)] }
    if (!kept || kept.width !== w || kept.height !== h) {
      kept = document.createElement('canvas'); kept.width = w; kept.height = h
      const q = kept.getContext('2d')!, r = brush(q), n = scatter(league * 7 + 3)
      r(0, 0, w, h, INK); r(1, 1, w - 2, h - 2, '#8f4c42'); r(1, 1, w - 2, 1, '#e5a468'); r(1, 1, 1, h - 2, '#c97a4e'); r(w - 2, 1, 1, h - 2, '#5f3035'); r(1, h - 2, w - 2, 1, '#5f3035')
      for (let i = 0; i < 14; i++) { r(4 + n(w - 20), 2 + n(3), 6 + n(12), 1, '#a55c48'); r(4 + n(w - 20), h - 5 + n(3), 6 + n(12), 1, '#7a3f3b') }
      r(6, 6, w - 12, h - 12, INK); r(7, 7, w - 14, h - 14, body)
      // brass corners
      for (const [x, y] of [[1, 1], [w - 9, 1], [1, h - 9], [w - 9, h - 9]]) { r(x, y, 8, 8, '#a8601f'); r(x, y, 7, 7, '#eaa030'); r(x, y, 7, 1, '#fff3b8'); r(x + 3, y + 3, 2, 2, '#7c4a1c') }
      // the nap of the cloth, gathered between the hollows
      for (let y = 7; y < h - 7; y++) for (let x = 7; x < w - 7; x++) { const k = Math.sin(((x - 8) / cw) * Math.PI * 2) * 0.5 + Math.sin(((y - 8) / ch) * Math.PI * 2) * 0.5, d = (x + y * 2) % 4 === 0 ? 0.22 : 0; if (k + d > 0.72) r(x, y, 1, 1, lit); else if (k - d < -0.62) r(x, y, 1, 1, fold) }
      r(7, 7, w - 14, 3, deep); r(7, 7, 2, h - 14, deep)
      got.forEach((_, i) => { const [x, y] = at(i); disc(r, x, y, 14, 14, fold); disc(r, x, y + 1, 13, 13, lit); disc(r, x, y, 13, 13, deep); disc(r, x + 1, y + 2, 11, 10, fold) })
    }
    ;(g as CanvasRenderingContext2D).drawImage(kept, 0, 0)
    const r = brush(g)
    if (sel !== null) { const [x, y] = at(sel); g.globalAlpha = 0.5; disc(r, x, y, 13, 13, '#ffd45c'); g.globalAlpha = 0.6; disc(r, x, y, 10, 10, '#fff3b8'); g.globalAlpha = 1 }
    // light on the glass; along a full case it travels
    const run = full ? ((t * 5) % (w + 160)) - 40 : w * 0.24
    g.globalAlpha = 0.1; for (let y = 7; y < h - 7; y++) { const x = run - y * 0.6; for (const [a, b] of [[x, 9], [x + 13, 3]]) { const l = Math.max(7, a), m = Math.min(w - 7, a + b); r(l, y, m - l, 1, '#ffffff') } } g.globalAlpha = 1
  }
}
