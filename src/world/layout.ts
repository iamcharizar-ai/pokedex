// Where things stand in a scene, worked out from its size in screen pixels. Pure, so tools/layout.test.mjs can hold every phone width and
// height to the one rule: nothing you came to see is behind something else.
//
// A sprite is drawn at a whole-number scale, so it can come out larger than asked for, by up to a fifth (Place.tsx Figure): GROW is that.
export const GROW = 1.2
export interface Box { l: number; t: number; r: number; b: number }
export interface Foot { x: number; y: number; size: number }
/** How many screen pixels one of a sprite's own is drawn at, for a sprite `own` across asked to be `size`: a whole number of the screen's real pixels
 * (so it is as crisp as a whole scale), as near the size as that goes, and never more than GROW past it. */
export function spriteScale(own: number, size: number, dpr = 1, max = 5): number {
  const d = Math.max(1, dpr), top = Math.min(max, (size * GROW) / own)
  return Math.max(1 / d, Math.min(Math.floor(top * d + 1e-6), Math.max(1, Math.round((size / own) * d))) / d)
}
export const boxOf = (f: Foot): Box => ({ l: f.x - (f.size * GROW) / 2, r: f.x + (f.size * GROW) / 2, t: f.y - f.size * GROW, b: f.y })
export const meets = (a: Box, b: Box): boolean => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b

export interface CampLayout {
  horizon: number
  partner: Foot
  wild: Foot
  /** the wild one's name and HP, over its head */
  tag: Box
  /** where the partner's words go: to the right of the wild one, however tall the partner is */
  bubble: { l: number; w: number }
  egg: { x: number; y: number }
  post: { x: number; y: number }
  fire: { x: number; y: number }
  tent: { x: number; y: number }
  /** where two of the others rest, by the fire and by the tent, when the screen is tall enough for them */
  mates: Foot[]
  /** the first y the button and dials below may use */
  deck: number
}
/** The camp. `w` and `h` are the scene's own size (the screen without the bar at the foot). */
export function campLayout(w: number, h: number): CampLayout {
  const short = h < 600
  // under the name of the place; over "Explore instead" and the button
  const top = short ? 108 : 128, deck = h - (short ? 172 : 185), band = Math.max(120, deck - top)
  const wildSize = Math.round(Math.max(48, Math.min(78, band * 0.33)))
  const tagH = 40, half = Math.max(54, (wildSize * GROW) / 2)
  const wild: Foot = { x: Math.round(half + 10), y: Math.round(top + tagH + wildSize * GROW), size: wildSize }
  const y = deck - 8, aside = (w - 76 - (wild.x + half + 4)) / GROW
  let size = Math.round(Math.max(76, Math.min(188, w * 0.46, band * 0.5)))
  // too low a screen to stand below the wild one: beside it, and no wider than the room there
  if (y - size * GROW <= wild.y) size = Math.floor(Math.min(size, aside))
  const wide = (size * GROW) / 2, over = y - size * GROW
  // with height to spare the partner stands in the middle, below the wild one; without it, beside it
  const right = w - 76 - wide, x = Math.round(over > wild.y ? Math.min(w * 0.47, right) : Math.min(Math.max(wild.x + half + 4 + wide, w * 0.47), right))
  const post = { x: 36, y: Math.round(Math.max(wild.y + 60, over)) }
  const l = Math.round(wild.x + half + 8)
  const fire = { x: 40, y: Math.round(Math.min(deck + 30, Math.max(y - 46, post.y + 62))) }, tent = { x: Math.round(w * 0.81), y: Math.round(Math.max(wild.y + 34, h * 0.45)) }
  const egg = { x: w - 42, y: deck + (short ? 4 : -14) }, seat = (l: number, r: number, foot: number, roof: number, most: number): Foot | null => { const s = Math.floor(Math.min(most, (r - l) / GROW, (foot - roof) / GROW)); return s >= 44 ? { x: Math.round((l + r) / 2), y: foot, size: s } : null }
  const mates = [seat(3, x - wide - 2, fire.y - 22, post.y + 34, 60), seat(x + wide + 2, w - 3, egg.y - 62, tent.y + 6, 68)].filter((f): f is Foot => f !== null)
  return {
    mates, horizon: (wild.y - 16) / h, partner: { x, y, size }, wild, tag: { l: wild.x - half, r: wild.x + half, t: top, b: top + tagH },
    bubble: { l, w: Math.min(236, w - 10 - l) },
    egg, post, fire, tent, deck,
  }
}

export interface PartyLayout { h: number; horizon: number; stands: Foot[] }
/** A name's plate under its Pokemon. */
export const PLATE = 26
/** The six: three behind, two at the partner's shoulders, the partner in front. Each row's names end before the next row's heads begin. */
export function partyLayout(w: number): PartyLayout {
  const top = 66, back = Math.round(w * 0.21), side = Math.round(w * 0.23), lead = Math.round(w * 0.34)
  const y1 = Math.round(top + back * GROW), y3 = Math.round(y1 + PLATE + 4 + lead * GROW), h = y3 + 38
  const edge = Math.round((side * GROW) / 2 + 5), third = Math.round(w * 0.31)
  return {
    h, horizon: (y1 - back * 0.5) / h,
    stands: [{ x: w / 2, y: y3, size: lead }, { x: edge, y: y3 - 24, size: side }, { x: w - edge, y: y3 - 24, size: side }, { x: w / 2 - third, y: y1, size: back }, { x: w / 2, y: y1 - 8, size: back }, { x: w / 2 + third, y: y1, size: back }],
  }
}
