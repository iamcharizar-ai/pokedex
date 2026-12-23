// You, from above: sixteen pixels wide, four ways to face and a step for each foot. The shape is one; the colours are read off the trainer you chose.
import { Pix, blend, hex } from './pix.ts'

export type Way = 'down' | 'up' | 'left' | 'right'
/** hat (or the crown of the hair), hair, coat, trousers */
export interface Look { hat: string; hair: string; coat: string; legs: string; skin: string }
export const PLAIN: Look = { hat: '#e2413a', hair: '#5b3a2a', coat: '#e2413a', legs: '#4a6cb8', skin: '#ffd9b0' }
const HEAD: Record<'down' | 'up' | 'side', string[]> = {
  down: ['.....oooooo.....', '...oohhhhhhoo...', '..ohhhwwhhhhho..', '..ohhwwwwhhhHo..', '.ohhhhwwhhhhHHo.', '.oHHHHHHHHHHHHo.', '.orHooooooooHro.', '.orrsssssssSrro.', '.orsesssssesSro.', '..oseessseesso..', '..ossssssssSSo..', '...oosssssSoo...'],
  up: ['.....oooooo.....', '...oohhhhhhoo...', '..ohhhhhhhhhho..', '..ohhhhhhhhhHo..', '.ohhhhhhhhhhHHo.', '.ohhhhhhhhhHHHo.', '.oHHHhhhhHHHHHo.', '.orrHHHHHHHHrro.', '.orrrrrrrrrrrRo.', '..orrrrrrrrrRo..', '..oRrrrrrrrRRo..', '...ooRRRRRRoo...'],
  side: ['.....oooooo.....', '...oohhhhhhoo...', '..ohwwhhhhhhho..', '..owwwwhhhhhHo..', '.oohwwhhhhhhHHo.', 'oHHHHHHHHhhhHHo.', 'oooooosHHHHHHro.', '..osssssrrrrrRo.', '..osesssSrrrrRo.', '..oseesssSrrRo..', '...ossssssSRo...', '....oosssSoo....'],
}
const BODY: Record<'down' | 'up' | 'side', string[][]> = {
  down: [['...ojjwwwwjjo...', '..osjjjwwjjJso..', '..osjjjjjjjJSo..', '...ojjjjjjJJo...', '...ottttttTTo...', '...ottto.otTo...', '...obbbo.obbo...', '....ooo...oo....'], ['...ojjwwwwjjo...', '..osjjjwwjjJoo..', '..osjjjjjjjJso..', '...ojjjjjjJJso..', '...ottttttTToo..', '...ottttootbo...', '...obbbo..oo....', '....ooo.........']],
  up: [['...ojppppppjo...', '..osjpppppPJso..', '..osjpppppPJSo..', '...ojppppPPJo...', '...ottttttTTo...', '...ottto.otTo...', '...obbbo.obbo...', '....ooo...oo....'], ['...ojppppppjo...', '..osjpppppPJoo..', '..osjpppppPJso..', '...ojppppPPJso..', '...ottttttTToo..', '...ottttootbo...', '...obbbo..oo....', '....ooo.........']],
  side: [['....owjjjjppo...', '....ojjsjjpPo...', '....ojjsjJpPo...', '....ojjsjJppo...', '....otttttTo....', '.....ottttTo....', '.....obbbbbo....', '......ooooo.....'], ['....owjjjjppo...', '...oosjjjjpPo...', '...osjjjjJpPo...', '....ojjjjJppo...', '....otttttTo....', '...ottto.ottoo..', '..obbbo...obbo..', '...ooo.....oo...']],
}
/** Three pictures for each way: standing, and one with either foot forward. */
export function walker(look: Look): Record<Way, [Pix, Pix, Pix]> {
  const d = (c: string, t: number): string => { const n = blend(hex(c), hex('#241640'), t); return '#' + [0, 8, 16].map((s) => ((n >> s) & 255).toString(16).padStart(2, '0')).join('') }
  const ink = { o: '#2b1d33', h: look.hat, H: d(look.hat, 0.32), w: '#fff6e6', r: look.hair, R: d(look.hair, 0.35), s: look.skin, S: d(look.skin, 0.2), e: '#2b1d33', j: look.coat, J: d(look.coat, 0.32), t: look.legs, T: d(look.legs, 0.35), b: '#5a3b38', p: '#e8b13d', P: '#b57a25' }
  const make = (v: 'down' | 'up' | 'side', k: number): Pix => { return new Pix(16, 22).rows(BODY[v][k], ink, 0, 14).rows(HEAD[v], ink, 0, 2) }
  const of = (v: 'down' | 'up'): [Pix, Pix, Pix] => { const a = make(v, 1); return [make(v, 0), a, a.flip()] }, l: [Pix, Pix, Pix] = [make('side', 0), make('side', 1), make('side', 1)]
  return { down: of('down'), up: of('up'), left: l, right: [l[0].flip(), l[1].flip(), l[2].flip()] }
}
/** The colours of a trainer's picture: 80 by 80, its face in the middle of `face`. */
export function lookOf(px: Uint8ClampedArray, w: number, face: readonly [number, number]): Look {
  const often = (x0: number, y0: number, x1: number, y1: number, skip: string[] = []): string | null => {
    const n = new Map<string, number>()
    for (let y = Math.max(0, y0); y <= y1; y++) for (let x = Math.max(0, x0); x <= x1; x++) { const i = (y * w + x) * 4; if (i + 3 >= px.length || px[i + 3] < 200) continue; const r = px[i], g = px[i + 1], b = px[i + 2], l = r * 0.3 + g * 0.59 + b * 0.11; if (l < 34 || (r > 225 && g > 165 && g < 232 && b > 120 && b < 215)) continue; const c = '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join(''); if (!skip.includes(c)) n.set(c, (n.get(c) ?? 0) + 1) }
    return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
  }
  const [x, y] = face, hat = often(x - 9, y - 16, x + 9, y - 7) ?? PLAIN.hat
  return { hat, hair: often(x - 12, y - 4, x + 12, y + 7, [hat]) ?? often(x - 10, y - 8, x + 10, y + 4) ?? PLAIN.hair, coat: often(x - 8, y + 11, x + 8, y + 22) ?? PLAIN.coat, legs: often(x - 9, y + 27, x + 9, Math.min(79, y + 44)) ?? PLAIN.legs, skin: PLAIN.skin }
}
