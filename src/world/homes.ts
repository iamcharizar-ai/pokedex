// The nursery and the garden, painted: a warm room under a glass roof, and five beds behind the camp. Pure drawing on a small grid; nothing here knows the rules.
import { rng } from '../../core/economy.ts'
import { mix, type Ctx } from '../screens/stage.ts'

type R = (x: number, y: number, w: number, h: number, c: string) => void
const pen = (g: Ctx): R => (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))) }
const disc = (r: R, x: number, y: number, a: number, b: number, c: string) => { for (let j = -b; j <= b; j++) { const s = Math.sqrt(Math.max(0, 1 - (j / (b + 0.5)) ** 2)) * a; r(x - s, y + j, s * 2, 1, c) } }

/** `dark` 0 to 1: how far into the night it is outside. */
export function paintNursery(g: Ctx, w: number, h: number, t: number, dark: number): void {
  const r = pen(g), floor = Math.round(h * 0.6), wall = mix('#c98f5c', '#7a4c3a', dark * 0.7), beam = '#5f3823'
  r(0, 0, w, h, wall)
  // the glass roof and its sky
  const roof = Math.round(floor * 0.44)
  ridge(r,w,roof,t,dark)
  for (let i = 0; i <= 5; i++) { const x = (i / 5) * w; r(x - 1, 0, 2, roof, beam) } r(0, Math.round(roof * 0.5), w, 1, beam); r(0, roof, w, 3, beam); r(0, roof + 3, w, 1, mix(beam, '#000000', 0.4))
  // planks, a shelf with jars and a folded blanket, a string of lamps
  for (let y = roof + 4; y < floor; y += 7) r(0, y, w, 1, mix(wall, '#000000', 0.16)); for (let x = 9; x < w; x += 23) r(x, roof + 4, 1, floor - roof - 4, mix(wall, '#000000', 0.1))
  const sh = Math.round(roof + (floor - roof) * 0.5); for (const [x, n] of [[4, 30], [w - 34, 30]] as const) { r(x, sh, n, 2, '#6d4128'); r(x, sh + 2, n, 1, '#432616') }
  for (const [x, c] of [[7, '#e0586f'], [14, '#f0c04a'], [21, '#6fbf73']] as const) { r(x, sh - 7, 5, 7, mix(c, '#ffffff', 0.18)); r(x, sh - 8, 5, 1, '#fff3da'); r(x + 1, sh - 6, 1, 4, '#ffffff') }
  r(w - 31, sh - 4, 17, 4, '#5d86c9'); r(w - 31, sh - 4, 17, 1, '#8fb2e6'); r(w - 11, sh - 6, 6, 6, '#c8c1b2'); r(w - 10, sh - 8, 4, 2, '#a89f8e')
  for (let i = 0; i < 7; i++) { const x = ((i + 0.5) / 7) * w, y = roof + 6 + Math.round(Math.sin(((i + 0.5) / 7) * Math.PI) * 5), on = (i + (t >> 2)) % 7 !== 0; r(x, y, 2, 3, on ? '#ffe49a' : '#e0b860'); if (dark > 0.3) { g.globalAlpha = 0.16; disc(r, x + 1, y + 1, 5, 5, '#ffd982'); g.globalAlpha = 1 } }
  furnishings(r,w,roof,floor,t,dark)
  // the floor, and a round rug the nests stand on
  for (let y = floor; y < h; y++) r(0, y, w, 1, mix('#9a6640', '#4f2f22', ((y - floor) / (h - floor)) * 0.7 + dark * 0.2)); for (let y = floor + 6; y < h; y += 9) r(0, y, w, 1, '#53321f')
  disc(r, w / 2, floor + (h - floor) * 0.56, w * 0.44, (h - floor) * 0.36, '#b8465a'); disc(r, w / 2, floor + (h - floor) * 0.56, w * 0.4, (h - floor) * 0.31, '#e9c987'); disc(r, w / 2, floor + (h - floor) * 0.56, w * 0.37, (h - floor) * 0.28, '#c85468')
}
/** A nest of straw at (x, y), its lamp over it; `warm` 0 to 1 is how brightly the lamp burns. */
export function paintNest(g: Ctx, x: number, y: number, t: number, warm: number, big: number): void {
  const r = pen(g), a = 20 * big, s = rng(`nest${big}`)
  g.globalAlpha = 0.12 + warm * 0.2 + Math.sin(t / 5) * 0.02; for (let j = 0; j < 34 * big; j++) { const q = 5 + (j / (34 * big)) * a; r(x - q, y - 40 * big + j, q * 2, 1, '#ffd27a') } g.globalAlpha = 1
  // the lamp it hangs from
  r(x, 0, 1, y - 44 * big, '#4a2a1c'); r(x - 2, y - 46 * big, 5, 2, '#8a5a34'); r(x - 4, y - 44 * big, 9, 3, '#c0392b'); r(x - 5, y - 41 * big, 11, 1, '#e8634f'); r(x - 2, y - 40 * big, 5, 1, warm > 0.02 ? '#fff3c0' : '#c9a35a')
  disc(r, x, y + 3, a + 2, 6 * big, 'rgba(40,16,10,0.4)'); disc(r, x, y, a, 7 * big, '#a8742c'); disc(r, x, y - 1, a - 3, 5 * big, '#6e4517')
  for (let i = 0; i < 46 * big; i++) { const q = s() * 6.28, d = a * (0.72 + s() * 0.34); r(x + Math.cos(q) * d, y + Math.sin(q) * 6.6 * big, 2 + s() * 4, 1, s() < 0.5 ? '#e2b457' : '#c48f38') }
}
/** The front of the nest, over the egg that sits in it. */
export function paintNestFront(g: Ctx, x: number, y: number, big: number): void {
  const r = pen(g), a = 20 * big, s = rng(`front${big}`)
  for (let i = 0; i < 130 * big; i++) { const q = 0.12 + s() * 2.9, d = a * (0.86 + s() * 0.16), deep = 0.55 + s() * 0.5; r(x + Math.cos(q) * d - 2, y + Math.sin(q) * 8 * big * deep, 3 + s() * 4, 1, ['#f0c766', '#d39f45', '#b57f30'][Math.floor(s() * 3)]) }
}
/** Cracks down an egg `size` high whose foot is at (x, y): none, one, two, all of them. */
export function paintCracks(g: Ctx, x: number, y: number, size: number, n: number): void {
  const r = pen(g), u = size / 24, L: [number, number][][] = [[[-1, -17], [1, -15], [-1, -13], [2, -11], [0, -9]], [[2, -11], [5, -10], [4, -8], [5, -6]], [[-1, -13], [-4, -12], [-3, -9], [-6, -7], [-4, -5]]]
  for (const line of L.slice(0, n)) line.slice(1).forEach(([bx, by], i) => { const [ax, ay] = line[i], steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2; for (let k = 0; k <= steps; k++) r(x + (ax + ((bx - ax) * k) / steps) * u, y + (ay + ((by - ay) * k) / steps) * u, u, u, '#3a2030') })
}

// ── the garden ──
export type Stage = 0 | 1 | 2 | 3 | 4 | 5
export const STAGE_WORD = ['Planted', 'Sprouted', 'Growing', 'Flowering', 'Fruiting', 'Ready to pick'] as const
export function paintGarden(g: Ctx, w: number, h: number, t: number, dark: number, wet: boolean, rain: boolean): void {
  const r = pen(g), top = Math.round(h * 0.3), s = rng('garden'), grass = mix('#7cc25a', '#27513f', dark * 0.8)
  ridge(r,w,top,t,dark)
  // hills, a hedge, a fence
  for (let x = 0; x < w; x++) { const a = 7 + Math.sin(x / 17) * 4 + Math.sin(x / 7.3) * 2; r(x, top - a - 4, 1, a + 5, mix('#8dbf88', '#233f52', dark)) } for (let x = -3; x < w; x += 7) disc(r, x + 3, top - 1, 6, 5, mix(x % 2 ? '#3f8b4a' : '#357c42', '#132a2e', dark * 0.8))
  r(0, top, w, h - top, grass); for (let i = 0; i < 90; i++) r(s() * w, top + 3 + s() * (h - top), 1, 1 + s() * 2, mix(grass, s() < 0.5 ? '#ffffff' : '#000000', 0.14))
  for (let x = 3; x < w; x += 13) { r(x, top - 6, 3, 12, '#e9d3a8'); r(x, top - 7, 3, 1, '#fff2d2'); r(x + 2, top - 6, 1, 12, '#b8986a') } r(0, top - 3, w, 2, '#dcc392'); r(0, top + 2, w, 2, '#c9ad7a')
  orchard(r,w,h,top,dark,wet)
  // a rain barrel by the fence, full when water was logged
  r(w - 21, top + 2, 15, 17, '#8a5a34'); r(w - 21, top + 5, 15, 1, '#54331c'); r(w - 21, top + 14, 15, 1, '#54331c'); disc(r, w - 14, top + 2, 7, 2, wet ? '#6fc3ee' : '#4a3020'); if (wet && t % 12 < 6) r(w - 16, top + 2, 3, 1, '#dff5ff')
  // whoever is about: two butterflies by day, fireflies by night
  if (dark < 0.5) for (const [i, c] of [[0, '#ffd23f'], [1, '#ff8fb8']] as const) { const x = ((t * (0.7 + i * 0.3) + i * 60) % (w + 20)) - 10, y = top + 14 + i * 26 + Math.sin(t / 4 + i * 2) * 6; r(x, y, 1, 2, '#3a2a1c'); if (t % 2) { r(x - 2, y - 1, 2, 2, c); r(x + 1, y - 1, 2, 2, c) } else { r(x - 1, y - 1, 1, 2, c); r(x + 1, y - 1, 1, 2, c) } }
  else for (let i = 0; i < 9; i++) if ((t + i * 5) % 18 < 11) r((s() * w + Math.sin(t / 9 + i) * 5 + w) % w, top + s() * (h - top) * 0.8, 1, 1, '#f6ff9a')
  if (rain) for (let i = 0; i < 40; i++) { const x = (i * 37 + t * 3) % w, y = (i * 53 + t * 11) % h; r(x, y, 1, 3, 'rgba(210,235,255,0.6)') }
}
/** One bed and what grows in it, its foot at (x, y). `c`: the berry's colour. `picked`: its fruit is gone. */
/** Five plants, five habits: a round bush, a cane with hanging fruit, a creeper on the ground, a small tree, a spiky crown. */
export type Habit = 'bush' | 'cane' | 'creeper' | 'tree' | 'crown'
interface Shape { stem: [number, number, number, number][]; puffs: [number, number, number][]; young: [number, number, number][]; at: [number, number][]; leaf: string }
const SHAPES: Record<Habit, Shape> = {
  bush: { stem: [[-1, -12, 2, 12]], young: [[-4, -8, 5], [4, -9, 5]], puffs: [[-9, -10, 7], [9, -11, 7], [-3, -17, 8], [5, -16, 7], [0, -9, 8]], at: [[-11, -9], [10, -10], [-4, -17], [5, -18], [1, -9]], leaf: '#3f9a4a' },
  cane: { stem: [[-9, -28, 1, 28], [-1, -34, 1, 34], [8, -28, 1, 28], [-9, -22, 18, 1], [-9, -12, 18, 1]], young: [[-8, -9, 3], [0, -13, 3], [8, -9, 3]], puffs: [[-9, -27, 4], [0, -33, 5], [9, -27, 4], [-5, -20, 4], [5, -18, 4]], at: [[-9, -18], [-4, -12], [1, -25], [6, -11], [10, -20]], leaf: '#55a63f' },
  creeper: { stem: [[-15, -2, 30, 1]], young: [[-8, -4, 4], [6, -4, 4]], puffs: [[-14, -5, 5], [-6, -7, 6], [4, -6, 6], [13, -5, 5]], at: [[-13, -3], [-7, -8], [0, -3], [6, -8], [13, -3]], leaf: '#2f8f5b' },
  tree: { stem: [[-2, -20, 4, 20], [-6, -22, 4, 1], [3, -19, 4, 1]], young: [[0, -17, 6]], puffs: [[-8, -25, 7], [8, -25, 7], [0, -32, 9], [0, -23, 8]], at: [[-10, -22], [10, -22], [-3, -33], [5, -30], [0, -20]], leaf: '#3a8a3c' },
  crown: { stem: [[-1, -8, 2, 8]], young: [[-3, -6, 3], [3, -6, 3]], puffs: [[0, -10, 6]], at: [[-9, -18], [9, -18], [0, -22], [-5, -11], [5, -11]], leaf: '#7aa83a' },
}
export function paintBed(g: Ctx, x: number, y: number, t: number, stage: Stage, c: string, o: { habit?: Habit;  picked?: boolean; on?: boolean; wet?: boolean; i: number }): void {
  const r = pen(g), sway = Math.sin(t / 7 + o.i * 1.7) * (stage > 1 ? 1 : 0)
  if (o.on) { g.globalAlpha = 0.5; disc(r, x, y + 1, 21, 8, '#fff2a8'); g.globalAlpha = 1 }
  disc(r,x,y+4,18,6,'#183f4266')
  disc(r,x,y+3,18,6,'#54343b')
  disc(r,x,y+1,18,6,'#e9ab68')
  for(let j=-14;j<=14;j+=4) r(x+j,y+5-Math.floor(Math.abs(j)/6),1,3,'#754531')
  disc(r, x, y + 2, 17, 5, '#3f2616'); disc(r, x, y, 17, 5, o.wet ? '#5d3a22' : '#8a5c38'); for (let i = -12; i <= 12; i += 5) r(x + i, y - 1 + (Math.abs(i) % 2), 3, 1, o.wet ? '#472a18' : '#74492b')
  if (stage === 0) { disc(r, x, y - 2, 4, 2, '#a8754a'); return }
  const shape = SHAPES[o.habit ?? 'bush'], small = stage < 3, grown = stage === 1 ? 0.5 : 0.74, leaf = shape.leaf, dark = mix(leaf, '#0f2a24', 0.42), lit = mix(leaf, '#e9ffb0', 0.5)
  for (const [a, b, w, h] of shape.stem) if (h > 1) r(x + a, y - (small ? h * grown : h), w, small ? h * grown : h, o.habit === 'cane' ? '#c9a56a' : '#6b4a2a'); else if (!small) r(x + a, y + b, w, h, o.habit === 'creeper' ? dark : '#a98350')
  // the crown is leaves like blades, not a cloud of them
  if (o.habit === 'crown') for (const [i, a] of [-1.25, -0.8, -0.35, 0, 0.35, 0.8, 1.25].entries()) { const n = stage === 1 ? 10 : small ? 15 : 21; for (let k = 0; k < n; k++) { const q = k / n; r(x + Math.sin(a) * k * 0.9 + sway * q, y - 4 - Math.cos(a) * k * 0.85 + q * q * 5, q > 0.75 ? 1 : 2, 1, i % 2 ? leaf : k % 4 ? dark : lit) } }
  const puffs: [number, number, number][] = stage === 1 ? shape.young : small ? shape.puffs.map(([a, b, q]) => [a * grown, b * grown, Math.max(3, q * grown)]) : shape.puffs
  for (const [px, py, s] of puffs) disc(r, x + px + sway * 0.6, y + py + 1, s, s - 1, dark); for (const [px, py, s] of puffs) disc(r, x + px + sway * 0.6 - 0.6, y + py - 0.6, s - 1.4, s - 2.4, leaf); for (const [px, py] of puffs) r(x + px + sway * 0.6 - 3, y + py - 3, 3, 1, lit)
  const at = shape.at
  if (stage === 3 || (o.picked && stage > 3)) for (const [px, py] of at.slice(0, 5)) { r(x + px + sway - 1, y + py, 3, 1, '#ffffff'); r(x + px + sway, y + py - 1, 1, 3, '#ffffff'); r(x + px + sway, y + py, 1, 1, '#ffd23f') }
  if (stage >= 4 && !o.picked) for (const [px, py] of at) { const s = stage === 5 ? 3 : 2, bob = stage === 5 && (t + px) % 16 === 0 ? -1 : 0; disc(r, x + px + sway, y + py + bob, s, s, mix(c, '#000000', 0.32)); disc(r, x + px + sway - 0.4, y + py + bob - 0.5, s - 0.9, s - 0.9, c); r(x + px + sway - 1, y + py + bob - 1, 1, 1, '#ffffff') }
}

// ── the Professor's lab ──
/** A long room of books and glass, and the tank in the middle of it that fills with what everyone finds out. `full` 0 to 1. */
export function paintLab(g: Ctx, w: number, h: number, t: number, dark: number, full: number): void {
  const r = pen(g), floor = Math.round(h * 0.64), wall = mix('#cfdccf', '#4e6872', dark * 0.75), s = rng('lab')
  for (let y = 0; y < floor; y++) r(0, y, w, 1, mix(mix(wall, '#000000', 0.22), wall, Math.min(1, y / (floor * 0.5))))
  for (let x = 0; x < w; x += 16) r(x, 0, 1, floor, mix(wall, '#000000', 0.09)); r(0, floor - 5, w, 5, '#58727a'); r(0, floor - 5, w, 1, '#86a4aa')
  // bookcases either side, a window over the tank
  for (const [x0, n] of [[3, Math.round(w * 0.25)], [w - 3 - Math.round(w * 0.25), Math.round(w * 0.25)]] as const) {
    const top = Math.round(floor * 0.3); r(x0, top, n, floor - top, '#5d3b27'); r(x0, top, n, 2, '#87603f')
    for (let y = top + 3; y < floor - 8; y += 14) { r(x0 + 2, y, n - 4, 11, '#36211a'); for (let x = x0 + 3; x < x0 + n - 4; ) { const b = 2 + Math.floor(s() * 2), k = 6 + Math.floor(s() * 4); r(x, y + 11 - k, b, k, ['#c74b3f', '#3f7fc7', '#e0b04a', '#5aa46a', '#8b6cc0', '#e8e0cf'][Math.floor(s() * 6)]); x += b + (s() < 0.2 ? 3 : 0) } r(x0 + 1, y + 11, n - 2, 2, '#87603f') }
  }
  // the floor in tiles
  for (let y = floor; y < h; y++) r(0, y, w, 1, mix('#b9c4bd', '#5c6d72', (y - floor) / (h - floor) * 0.7 + dark * 0.25)); for (let y = floor + 5, k = 7; y < h; y += k, k += 2) r(0, y, w, 1, '#7c8f90'); for (let i = -6; i <= 6; i++) for (let y = floor; y < h; y++) r(w / 2 + i * (12 + (y - floor) * 0.42), y, 1, 1, '#8b9c9b')
  // the tank
  const cx = Math.round(w / 2), a = Math.round(Math.min(17, w * 0.15)), top = Math.round(floor * 0.36), foot = floor + 5, deep = foot - 6 - top - 6, up = Math.round(deep * full)
  disc(r, cx, foot + 3, a + 9, 4, 'rgba(24,40,46,0.4)'); r(cx - a - 4, foot - 6, a * 2 + 8, 9, '#4a5b66'); r(cx - a - 4, foot - 6, a * 2 + 8, 1, '#93a9b4'); r(cx - a - 4, top - 5, a * 2 + 8, 8, '#4a5b66'); r(cx - a - 4, top - 5, a * 2 + 8, 1, '#93a9b4'); r(cx - 3, 0, 6, top - 5, '#6f838e'); r(cx - 3, 0, 1, top - 5, '#a6bac4')
  r(cx - a, top + 3, a * 2, foot - top - 9, '#16323c')
  for (let y = 0; y < up; y++) { const at = foot - 7 - y, wave = y === up - 1 ? Math.round(Math.sin(t / 3) * 1) : 0; r(cx - a + 1, at + wave, a * 2 - 2, 1, mix('#1fa58c', '#a4ffd9', y / Math.max(1, deep))) }
  for (let i = 0; i < 7; i++) { const y = (i * 13 + t * (1 + (i % 3))) % Math.max(1, up); if (up > 6) r(cx - a + 3 + ((i * 11) % (a * 2 - 6)), foot - 8 - y, i % 2 ? 2 : 1, i % 2 ? 2 : 1, '#e4fff5') }
  r(cx - a + 2, top + 5, 2, foot - top - 14, 'rgba(255,255,255,0.35)'); r(cx + a - 3, top + 5, 1, foot - top - 14, 'rgba(255,255,255,0.2)')
  // its light, in steps that thin out as they go, so it has no edge at night
  for (const [i, more] of [26, 19, 13, 8, 4].entries()) { g.globalAlpha = 0.018 + dark * 0.03 + Math.sin(t / 6 + i) * 0.004; disc(r, cx, Math.round((top + foot) / 2), a + more, Math.round((foot - top) / 2) + Math.round(more * 0.6), '#8dffd8') } g.globalAlpha = 1
  for (const [i, c] of [[0, '#ff6b5c'], [1, '#ffd23f'], [2, '#6fe08a']] as const) r(cx - 5 + i * 4, foot - 3, 2, 2, (t + i * 5) % 15 < 9 ? c : mix(c, '#000000', 0.6))
}

// Woodland skyline shared by the greenhouse windows and the orchard.
function ridge(r:R,w:number,h:number,t:number,dark:number){
  const s=rng('orchard')
  const shade=(c:string)=>mix(c,'#111846',dark*.74)
  for(let n=0;n<9;n++)r(0,h*n/9,w,h/9+1,shade(mix('#4199de','#fff1bb',n/8)))
  for(let i=0;i<6;i++){
    const x=(i*61+Math.floor(t/9))%(w+40)-20,y=h*(.22+.22*s())
    for(let j=0;j<4;j++)disc(r,x+j*4,y,5,2+Math.floor(s()*4),shade('#fffbee'))
    r(x-5,y+1,22,2,shade('#dfecff'))
  }
  const sun=w*.76
  disc(r,sun,h*.46,8,8,'#fff2b7');disc(r,sun,h*.46,6,6,'#ffffec')
  if(dark>.45)for(let i=0;i<36;i++)r(s()*w,s()*h*.6,1,1,'#e8edff')
  for(let x=0;x<w;x++){
    const y=h*(.68+Math.sin(x*.087)*.09)+s()*2
    r(x,y,1,h-y,shade('#789ec4'))
    if(y<h*.64)r(x,y,1,2+s()*2,shade('#e1f5fc'))
    const z=h*.79+Math.sin(x*.11)*3-s()*3
    r(x,z,1,h-z,shade('#397c7b'))
  }
  for(let i=0;i<w;i+=5){
    const a=h-4-s()*4
    disc(r,i,a,7,5,shade('#235b53'));disc(r,i+1,a-1,6,4,shade('#51974b'));disc(r,i+1,a-3,4,2,shade('#9fc954'))
  }
}

function furnishings(r:R,w:number,roof:number,floor:number,t:number,dark:number) {
  const ink='#422438',wood='#874336',rim='#e69855',lit='#ffe397',s=rng('nursery')
  const sh=Math.round((roof+floor)/2)
  // A continuous sill and a low cabinet on each side of the nests.
  r(0,roof,w,2,rim);r(0,roof+2,w,2,ink)
  for(let x=0;x<w;x+=5)r(x,roof-1,3,1,'#ffd486')
  for(const side of [-1,1]){
    const left=side===1?w-33:0
    const x=side===1?w-10:10
    for(let j=0;j<roof;j++){
      const q=Math.max(3,Math.round(12-Math.sin(j/roof*2.6)*9))
      r(side===1?w-q:0,j,q,1,'#822f46')
      r(side===1?w-q:0,j,Math.max(1,q-2),1,'#ba3f4d')
      r(side===1?w-q:q-1,j,1,1,'#ed7960')
    }
    r(side===1?w-6:0,roof*.64,6,2,lit)
    r(left,floor-18,33,20,ink);r(left,floor-19,33,2,rim)
    for(let j=0;j<3;j++){
      const a=left+j*11+1
      r(a,floor-16,9,16,wood);r(a,floor-16,9,1,'#bb6846')
      if(j===1)for(let k=0;k<3;k++){r(a+1,floor-12+k*5,7,1,ink);r(a+3,floor-14+k*5,3,1,lit)}
      else for(let k=0;k<3;k++){
        const z=7+Math.floor(s()*7),b=a+1+k*2
        r(b,floor-1-z,2,z,['#669c85','#dc6952','#d8a759'][k]);r(b,floor-z,1,1,lit)
      }
    }
    // Glazed plant pots.
    for(let i=-3;i<=3;i++)for(let k=0;k<8;k++){
      const a=x+i*k*.39,b=floor-23-k*(1.9-Math.abs(i)*.32)+k*k*.065
      r(a,b,2,3,'#20463f');r(a,b,2,1,i%2?'#6cb04d':'#acd76c')
    }
    r(x-4,floor-25,9,6,'#9a4240');r(x-3,floor-24,5,5,'#e67d4d');r(x-5,floor-26,11,2,lit)
    const p=side===1?w*.69:w*.31, y=sh-6
    if(floor-roof>46){
      r(p-8,y-9,17,21,ink);r(p-7,y-8,15,19,rim);r(p-6,y-7,13,17,'#ffe1a9')
      disc(r,p,y,5,5,'#ae6552');disc(r,p,y,4,4,side===1?'#6bc7cb':'#ea7057')
      r(p-4,y,9,2,ink);r(p-4,y+2,9,1,'#fff3ca');disc(r,p,y+1,2,2,ink);r(p-1,y,3,2,'#fffcee')
    }
  }
  for(let j=0;j<w;j++){
    const a=roof+6+Math.sin((j/w)*Math.PI)*5
    r(j,a,1,1,wood)
    if(j%15===7){r(j-1,a,3,4,'#f6a153');r(j,a+1,1,2,'#fffee4');disc(r,j,a+2,4,4,'#ffe08c2b')}
  }
  for(let i=0;i<25;i++)r(s()*w,roof+6+(s()*(floor-roof)+t*.18)%(floor-roof),1,1,'#fff5c887')
  if(dark>.2)r(0,roof,w,floor-roof,'rgba(42,23,65,'+dark*.25+')')
}

function orchard(r:R,w:number,h:number,top:number,dark:number,wet:boolean) {
  const s=rng('orchard-floor'),shade=(c:string)=>mix(c,'#142440',dark*.64)
  // A glasshouse with panes that light up after sunset.
  const x=Math.round(w*.51)
  for(let j=0;j<11;j++){
    const a=3+j
    r(x-a,top-23+j,2*a+1,1,shade('#365268'));r(x-a+2,top-23+j,2*a-3,1,shade('#78d3dc'))
    r(x-1,top-23+j,2,1,shade('#fff3c7'))
  }
  r(x-13,top-12,27,13,shade('#654339'))
  for(let j=0;j<5;j++){
    const a=x-12+j*5
    r(a,top-11,4,10,dark>.5?'#ffa24d':'#71adc5')
    r(a,top-10,2,6,'#fff7ce88');r(a,top-6,4,1,'#704637')
  }
  r(x-2,top-10,5,10,'#633747');r(x-1,top-9,3,5,'#ffd884')
  // Flagstones curve through the beds to the picnic table.
  for(let j=0;j<12;j++){
    const y=top+11+j*(h-top-16)/12, a=x+Math.sin(j*.59)*w*.13
    if(j>1&&j<5)continue
    disc(r,a,y+1,6,2,shade('#609148'));disc(r,a,y,6,2,shade('#e2ca8a'));r(a-3,y-1,6,1,shade('#fff2b9'))
  }
  for(let i=0;i<340;i++){
    const a=s()*w,y=top+8+s()*(h-top-8)
    r(a,y,2,1,i%2?'#204e4938':'#fbff9b44')
    if(i%4===0){r(a,y-1,1,2,shade('#368845'));r(a+1,y-2,1,2,shade('#588b43'))}
  }
  for(const side of [0,w]){
    for(let i=0;i<22;i++){
      const a=side+(s()-.5)*16,y=top+6+s()*(h-top)
      if(y<h*.58&&y>h*.41)continue
      disc(r,a,y,6,5,shade('#23584e'));disc(r,a,y-2,5,4,shade('#4b9e49'));r(a-2,y-5,5,2,shade('#abce53'))
      r(a,y-2,3,1,i%2?'#fff4be':'#ff9297');r(a+1,y-3,1,3,'#ffe89b')
    }
    const a=side?side-6:7
    r(a-2,top-16,5,21,shade('#724239'));r(a,top-16,2,21,shade('#b3653f'))
    for(let j=0;j<11;j++){
      const b=a+s()*20-10,y=top-16-s()*12
      disc(r,b,y,11,9,shade('#214f49'));disc(r,b,y-3,10,8,shade('#498c47'));disc(r,b+1,y-6,8,5,shade('#8cc252'))
      if(j%2){disc(r,b,y,2,2,shade(wet?'#f9634b':'#ffb658'));r(b,y-1,1,1,litFruit)}
    }
  }
}
const litFruit='#fff9ce'
