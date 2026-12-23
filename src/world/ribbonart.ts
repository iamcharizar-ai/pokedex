// Contest ribbons hung on a stage curtain: a rosette for each contest, plain wood pegs where none is won yet. Original pixel art, painted in code.
import type { Care } from '../../core/contest.ts'
import type { Ctx } from '../screens/stage.ts'

/** lit, body, fold, deep: each contest's own colour */
const HUE: Record<Care, string[]> = { skin: ['#9fd4ff', '#4f9ef0', '#2f6cc4', '#1d4288'], hair: ['#ffb09a', '#ee5b48', '#b93237', '#751d30'], body: ['#ffe28a', '#eeae2f', '#b8761f', '#74451c'], smile: ['#ffc4e4', '#f07fb6', '#bd4c8d', '#782b63'] }
/** what the medal in the middle is made of, by rank */
const METAL = [['#f6d7b0', '#c98a55', '#8a5232'], ['#ffffff', '#b9c6d8', '#6d7b96'], ['#fff3b8', '#ffcf4c', '#b8761f'], ['#ffffff', '#b8f3ff', '#7f8df0']]
const INK = '#2a1230'
function disc(g: Ctx, x: number, y: number, r: number, c: string): void { g.fillStyle = c; for (let j = -r; j <= r; j++) { const n = Math.round(Math.sqrt((r + 0.4) ** 2 - j * j)); g.fillRect(x - n, y + j, n * 2 + 1, 1) } }
/** Petals round a disc, lit from the upper left. */
function ruff(g: Ctx, x: number, y: number, r: number, n: number, c: string[], turn: number): void {
  const at = (i: number, k: number): [number, number] => { const a = (i / n) * Math.PI * 2 + turn; return [Math.round(x + Math.cos(a) * k), Math.round(y + Math.sin(a) * k)] }
  for (let i = 0; i < n; i++) { const [px, py] = at(i, r - 2); disc(g, px, py, 4, INK) }
  for (let i = 0; i < n; i++) { const [px, py] = at(i, r - 2); disc(g, px, py, 3, i % 2 ? c[1] : c[2]) }
  disc(g, x, y, r - 2, c[1])
  for (let i = 0; i < n; i++) { const [px, py] = at(i, r - 3), lit = px + py < x + y; g.fillStyle = lit ? c[0] : c[3]; g.fillRect(px, py, 1, 1); const [qx, qy] = at(i + 0.5, r - 4); g.fillStyle = c[3]; g.fillRect(qx, qy, 1, 2) }
}
function tails(g: Ctx, x: number, y: number, c: string[], long: number, sway: number): void {
  for (const s of [-1, 1]) for (let j = 0; j < long; j++) { const q = Math.round(x + s * (2 + j * 0.34) + Math.sin(j * 0.16 + sway) * (j / long) * 1.6), notch = j > long - 4 ? (j - long + 4) : 0; g.fillStyle = INK; g.fillRect(q - 4, y + j, 9, 1); g.fillStyle = s < 0 ? c[1] : c[2]; g.fillRect(q - 3, y + j, 7, 1); g.fillStyle = s < 0 ? c[0] : c[1]; g.fillRect(q - 1, y + j, 1, 1); g.fillStyle = c[3]; g.fillRect(q + 3, y + j, 1, 1); if (notch) g.clearRect(q - Math.floor(notch / 2), y + j, notch, 1) }
}
const MARK: Record<Care, string[]> = {
  skin: ['..#..', '.###.', '#####', '#####', '.###.'], hair: ['##...', '.##..', '..##.', '.##..', '##...'], body: ['#...#', '##.##', '#####', '.###.', '..#..'], smile: ['.#.#.', '#####', '#####', '.###.', '..#..'],
}
/** One rosette, hung with its middle at (x, y). It grows with its rank. */
export function rosette(g: Ctx, x: number, y: number, care: Care, rank: number, t: number): void {
  const c = HUE[care], m = METAL[rank], r = 11 + rank
  tails(g, x, y + 4, c, 22 + rank * 3, t * 0.12 + x)
  if (rank >= 2) ruff(g, x, y, r + 3, 16, [c[1], c[2], c[3], INK], 0.2)
  ruff(g, x, y, r, 12 + rank * 2, c, 0)
  disc(g, x, y, 7, INK); disc(g, x, y, 6, m[2]); disc(g, x, y, 5, m[1]); g.fillStyle = m[0]; g.fillRect(x - 3, y - 4, 4, 1); g.fillRect(x - 4, y - 3, 1, 3)
  MARK[care].forEach((row, j) => [...row].forEach((p, i) => { if (p === '#') { g.fillStyle = c[3]; g.fillRect(x - 2 + i, y - 2 + j, 1, 1) } }))
  // a glint goes round it now and then
  const k = (t + x * 3) % 46; if (k < 5) { const s = [1, 2, 3, 2, 1][k]; g.fillStyle = '#ffffff'; g.fillRect(x + 5 - s, y - 7, s * 2 + 1, 1); g.fillRect(x + 5, y - 7 - s, 1, s * 2 + 1) }
}
/** The curtain and its rail, with what is won. `on`: the one looked at stands in the light. */
export const stage = (ranks: readonly [Care, number][], on: number) => (g: Ctx, w: number, h: number, t: number): void => {
  for (let x = 0; x < w; x++) { const f = Math.sin(x * 0.36) + Math.sin(x * 0.113 + 1) * 0.5, c = f > 0.85 ? '#a2365f' : f > 0.1 ? '#842a55' : f > -0.75 ? '#661f49' : '#48153a'; g.fillStyle = c; g.fillRect(x, 0, 1, h) }
  const at = (i: number): number => Math.round((w / ranks.length) * (i + 0.5)), y = 42
  if (on >= 0) for (let j = 0; j < h; j++) { const n = Math.round(7 + j * 0.3), x = at(on); g.fillStyle = 'rgba(255, 236, 190, 0.2)'; g.fillRect(x - n, j, n * 2, 1); g.fillStyle = 'rgba(255, 246, 214, 0.13)'; g.fillRect(x - Math.round(n * 0.6), j, Math.round(n * 1.2), 1) }
  // the pelmet, scalloped, with a gold edge, and the rail the ribbons hang on
  for (let x = 0; x < w; x++) { const d = 8 + Math.round(Math.abs(Math.sin((x / w) * Math.PI * 5)) * 4); g.fillStyle = '#5b1941'; g.fillRect(x, 0, 1, d); g.fillStyle = '#ffcf4c'; g.fillRect(x, d, 1, 1); g.fillStyle = '#b8761f'; g.fillRect(x, d + 1, 1, 1) }
  g.fillStyle = INK; g.fillRect(0, 16, w, 4); g.fillStyle = '#ffd45c'; g.fillRect(0, 17, w, 1); g.fillStyle = '#b8761f'; g.fillRect(0, 18, w, 1)
  ranks.forEach(([care, rank], i) => {
    const x = at(i), cord = rank >= 0 ? 12 : 6; g.fillStyle = INK; g.fillRect(x - 1, 18, 3, cord); g.fillStyle = '#ffd45c'; g.fillRect(x, 18, 1, cord - 1)
    if (rank >= 0) rosette(g, x, y + (i === on ? 1 : 0), care, rank, t)
    else { disc(g, x, 25, 3, INK); disc(g, x, 25, 2, '#c98a55'); g.fillStyle = '#f6d7b0'; g.fillRect(x - 1, 24, 1, 1) }
  })
}
