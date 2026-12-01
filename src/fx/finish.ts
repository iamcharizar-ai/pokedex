// What a card's finish is, and in which colours (CARD-VISUALS-PLAN.md, section 3).
// A finish means something: a common Pokemon in the party looks as it always did,
// and each thing that makes one special adds its own layer of light. Pure: the
// drawing is fx/holo.ts. tools/holo.test.mjs holds the rule.

export type Rarity = 'C' | 'U' | 'R' | 'L'

export interface Finish {
  /** how much of the flowing colour covers the type's gradient, 0 to 1 */
  flow: number
  /** drifting diagonal light bands */
  streak: number
  /** twinkling points */
  spark: number
  /** a bright edge circling the card, 0 to 1 */
  rim: number
  /** four stops of flowing colour */
  colours: [string, string, string, string]
  /** the two colours the edge circles between */
  edge: [string, string]
}

export interface Traits { type: string; rarity: Rarity; shiny?: boolean; mega?: boolean; partner?: boolean; /** the big card on a Pokemon's own page */ hero?: boolean }

const clamp = (x: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, x))

export function toHsl(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min
  const l = (max + min) / 2
  if (d === 0) return [0, 0, l]
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, clamp(s), l]
}

export function toHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((hue / 60) % 2) - 1)), m = l - c / 2
  const [r, g, b] = hue < 60 ? [c, x, 0] : hue < 120 ? [x, c, 0] : hue < 180 ? [0, c, x] : hue < 240 ? [0, x, c] : hue < 300 ? [x, 0, c] : [c, 0, x]
  return `#${[r, g, b].map((v) => Math.round(clamp(v + m) * 255).toString(16).padStart(2, '0')).join('')}`
}

/** A type's colour spread into four: itself, a neighbour each side, and a pale tint. `spread` is how far the neighbours sit, in degrees. */
export function paletteFor(type: string, spread: number): Finish['colours'] {
  const [h, s0, l0] = toHsl(type)
  const s = Math.max(s0, 0.52), l = clamp(l0, 0.4, 0.6)
  return [toHex(h, s, l * 0.78), toHex(h + spread, s, l), toHex(h - spread, Math.max(s, 0.7), Math.min(l + 0.14, 0.7)), toHex(h + spread / 2, Math.max(s, 0.7), 0.76)]
}

/** The lab's holographic set: a Mega wears it whatever its type. */
export const PRISM: Finish['colours'] = ['#2aa9c4', '#8a5be0', '#ec6fd0', '#5ff0e0']
export const GOLD_EDGE: Finish['edge'] = ['#ffc83d', '#fff6c2']

const BY_RARITY: Record<Rarity, { flow: number; streak: number; spark: number; rim: number; spread: number }> = {
  C: { flow: 0, streak: 0, spark: 0, rim: 0, spread: 28 },
  U: { flow: 0.65, streak: 0, spark: 0, rim: 0, spread: 32 },
  R: { flow: 0.85, streak: 1, spark: 0, rim: 0, spread: 48 },
  L: { flow: 1, streak: 1, spark: 1, rim: 1, spread: 85 },
}

/** How big a moment a reveal tells (Kit.tsx KReveal's tiers). */
export type RevealTier = 'ordinary' | 'big' | 'rare'
const GOLD: Finish['colours'] = ['#a8600a', '#e8a400', '#ff9438', '#ffe27a']

/**
 * The finish behind a reveal. A Pokemon arriving is always a moment, so even a common one gets moving colour and the light
 * bands, and its rarity adds what it adds on a card. Anything else is lit only when the moment is big (gold) or rare (the
 * prism); an ordinary notice stays quiet.
 */
export function revealFinish(tier: RevealTier, mon?: Traits, typeColour = '#5a78c8'): Finish | null {
  if (mon) {
    const f = finishFor({ ...mon, hero: true }, typeColour)!
    return { ...f, flow: Math.max(f.flow, 0.9), streak: 1 }
  }
  if (tier === 'ordinary') return null
  if (tier === 'big') return { flow: 0.9, streak: 1, spark: 0, rim: 0, colours: GOLD, edge: GOLD_EDGE }
  return { flow: 1, streak: 1, spark: 1, rim: 1, colours: PRISM, edge: [PRISM[2], PRISM[3]] }
}

const RARITY_NAME: Record<Rarity, string> = { C: 'Common', U: 'Uncommon', R: 'Rare', L: 'Legendary' }
/** The words a reveal puts on a Pokemon, so the player knows why it glows as it does. */
export const tagsFor = (t: Pick<Traits, 'rarity' | 'shiny' | 'mega'>): string[] => [RARITY_NAME[t.rarity] ?? RARITY_NAME.C, ...(t.shiny ? ['Shiny'] : []), ...(t.mega ? ['Mega'] : [])]

/** The finish for one card, or null when it stays as the plain card. `typeColour` is the type's colour as a hex string. */
export function finishFor(t: Traits, typeColour: string): Finish | null {
  const base = BY_RARITY[t.rarity] ?? BY_RARITY.C
  let { flow, streak, spark, rim } = base
  if (t.shiny) { spark = 1; flow = Math.max(flow, 0.65) }
  if (t.mega) { rim = 1; flow = Math.max(flow, 0.9) }
  if (t.partner) rim = 1
  // the page you open is alive for everyone; rarity still decides what else it carries
  if (t.hero) flow = Math.max(flow, 0.7)
  if (!flow && !streak && !spark && !rim) return null
  const colours = t.mega ? PRISM : paletteFor(typeColour, base.spread)
  return { flow, streak, spark, rim, colours, edge: t.partner ? GOLD_EDGE : [colours[2], colours[3]] }
}
