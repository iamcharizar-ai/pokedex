// The quiet under everything: wind, water, whatever sings at this hour. A place is a bed that never stops and a few things that happen now and then.
import { bell, hiss, noise, thump, tone, type Desk } from './synth.ts'

type Now = [gapFrom: number, gapTo: number, happens: (d: Desk, r: number) => void]
interface Bed { /** loops of noise: filter, its height, how loud, how far and how slowly it swells (seconds) */ air?: [kind: BiquadFilterType, f: number, vol: number, swell: number, secs: number, q?: number][]; /** tones that never stop: height and loudness */ hum?: [f: number, vol: number][]; now?: Now[] }
const wind = (v: number, f = 420): NonNullable<Bed['air']> => [['bandpass', f, v, 0.75, 9, 0.7], ['bandpass', f * 2.3, v * 0.34, 0.9, 5.3, 1.6]]
const waves: NonNullable<Bed['air']> = [['lowpass', 520, 0.34, 0.9, 7.5], ['bandpass', 1700, 0.1, 0.95, 7.5, 0.5], ['lowpass', 190, 0.24, 0.3, 11]]
const crickets: Now = [0.5, 1.5, (d, r) => { const f = 3900 + r * 700, n = 3 + Math.floor(r * 3); for (let i = 0; i < n; i++) tone(d, { f, len: 0.035, vol: 0.022 + r * 0.02, at: i * 0.058, atk: 0.008 }) }]
const birds: Now = [2.6, 8, (d, r) => { const f = 2100 + r * 1500, n = 2 + Math.floor(r * 4); for (let i = 0; i < n; i++) tone(d, { f: f * (1 + ((i * 7) % 5) * 0.06), to: f * (i % 2 ? 0.86 : 1.24), len: 0.08 + r * 0.05, vol: 0.036, at: i * 0.13, atk: 0.02, wet: 0.7 }) }]
const drips: Now = [0.9, 4.2, (d, r) => { const f = 820 + r * 900; tone(d, { f, to: f * 1.7, len: 0.07, vol: 0.1, wet: 1 }); tone(d, { f: f * 1.02, to: f * 1.7, len: 0.06, vol: 0.03, at: 0.24, wet: 1 }) }]
const crackle: Now = [0.05, 0.4, (d, r) => { noise(d, { f: 1500 + r * 3600, len: 0.012 + r * 0.02, vol: 0.05 + r * 0.12, q: 2 }); if (r > 0.86) thump(d, 150, 0.08, 0.1) }]
const frogs: Now = [1.1, 3.8, (d, r) => { const f = 130 + r * 110; for (let i = 0; i < 2 + Math.floor(r * 2); i++) tone(d, { f, to: f * 1.35, len: 0.11, vol: 0.09, at: i * 0.19, type: 'sawtooth', cut: 620, vib: [240, 36], wet: 0.3 }) }]
const plops: Now = [1.4, 5, (d, r) => { tone(d, { f: 300 + r * 260, to: 640 + r * 420, len: 0.08, vol: 0.06, wet: 0.4 }) }]
const chimes: Now = [4, 11, (d, r) => { for (let i = 0; i < 3; i++) bell(d, { f: [784, 1047, 1175, 1568][Math.floor((r * 9 + i * 1.7) % 4)], len: 1.6, vol: 0.022, at: i * (0.2 + r * 0.3), ratio: 3, depth: 0.4, wet: 0.9 }) }]
const clanks: Now = [3, 9, (d, r) => { bell(d, { f: 210 + r * 260, len: 1, vol: 0.035, ratio: 1.41, depth: 2, wet: 1 }); if (r > 0.5) noise(d, { f: 3200, to: 1800, len: 0.6, vol: 0.02, atk: 0.1, wet: 0.5 }) }]
const thunder: Now = [5, 14, (d, r) => { noise(d, { f: 300 + r * 200, to: 60, len: 2.2, vol: 0.34, atk: 0.05 + r * 0.2, kind: 'lowpass', wet: 0.7 }) }]
const crowd: NonNullable<Bed['air']> = [['bandpass', 480, 0.2, 0.4, 6, 0.8], ['bandpass', 950, 0.09, 0.6, 3.7, 1.2], ['lowpass', 220, 0.16, 0.2, 9]]
const claps: Now = [6, 15, (d, r) => { for (let i = 0; i < 12; i++) noise(d, { f: 1100 + ((i * 331) % 900), len: 0.03, vol: 0.03 + r * 0.02, at: ((i * 0.137) % 1.1), q: 1.4, wet: 0.6 }) }]

const PLACES: Record<string, (dark: boolean) => Bed> = {
  meadow: (n) => ({ air: [...wind(0.1), ['lowpass', 420, 0.08, 0.7, 4.4]], now: n ? [crickets, plops] : [birds, plops] }),
  flowers: (n) => ({ air: wind(0.09, 520), now: n ? [crickets] : [birds, birds] }),
  plain: (n) => ({ air: wind(0.2, 360), now: n ? [crickets] : [birds] }),
  shore: () => ({ air: waves }),
  marsh: (n) => ({ air: [['lowpass', 300, 0.12, 0.5, 8]], now: n ? [frogs, crickets, plops] : [plops, birds] }),
  canyon: () => ({ air: wind(0.24, 260) }), cliff: (n) => ({ air: [...wind(0.24, 380), ['lowpass', 320, 0.12, 0.9, 8]], now: n ? [] : [birds] }),
  pass: () => ({ air: wind(0.28, 460) }), snow: () => ({ air: wind(0.26, 640), now: [chimes] }),
  cave: () => ({ air: [['lowpass', 150, 0.2, 0.4, 12]], now: [drips, drips] }), ruins: () => ({ air: wind(0.13, 300), now: [chimes, drips] }),
  volcano: () => ({ air: [['lowpass', 120, 0.44, 0.5, 6], ['bandpass', 700, 0.05, 0.8, 4]], now: [crackle] }),
  steel: () => ({ air: [['lowpass', 180, 0.14, 0.3, 7]], hum: [[55, 0.035], [110.4, 0.02]], now: [clanks] }),
  // rooms, and what is not a biome
  fire: (n) => ({ air: [...wind(0.06), ['lowpass', 210, 0.12, 0.5, 3]], now: n ? [crackle, crickets] : [crackle] }), forge: () => ({ air: [['lowpass', 170, 0.34, 0.4, 3.4]], now: [crackle, clanks] }),
  stadium: () => ({ air: crowd, now: [claps] }), den: () => ({ air: [['lowpass', 130, 0.4, 0.6, 5], ...wind(0.16, 240)], now: [thunder] }), town: (n) => ({ air: wind(0.07), now: n ? [crickets] : [birds, chimes] }),
}
PLACES.camp = PLACES.fire; PLACES.garden = PLACES.flowers; PLACES.gym = PLACES.stadium
export const AMBIENT = Object.keys(PLACES)

/** Build it on a desk; `out` is already as loud as it should be. Returns how to stop it. `ahead`: for a rendering without a clock, everything in that many seconds at once. */
export function lay(d: Desk, place: string, dark: boolean, ahead = 0): () => void {
  const { c } = d, bed = (PLACES[place] ?? PLACES.plain)(dark), going: (OscillatorNode | AudioBufferSourceNode)[] = [], clocks: number[] = []
  let over = false
  for (const [kind, f, vol, swell, secs, q] of bed.air ?? []) {
    const s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), a = c.createGain()
    s.buffer = hiss(c); s.loop = true; k.type = kind; k.frequency.value = f; k.Q.value = q ?? 0.7
    g.gain.value = vol * (1 - swell / 2); l.frequency.value = 1 / secs; a.gain.value = (vol * swell) / 2; l.connect(a).connect(g.gain)
    s.connect(k).connect(g).connect(d.out); s.start(d.t, (f * 0.0017) % 1.8); l.start(d.t); going.push(s, l)
  }
  for (const [f, vol] of bed.hum ?? []) { const s = c.createOscillator(), g = c.createGain(); s.frequency.value = f; g.gain.value = vol; s.connect(g).connect(d.out); s.start(d.t); going.push(s) }
  for (const [lo, hi, happens] of bed.now ?? []) {
    const gap = (): number => lo + Math.random() * (hi - lo)
    if (ahead) { for (let t = gap() * 0.5; t < ahead; t += gap()) happens({ ...d, t: d.t + t }, Math.random()); continue }
    const next = (): void => { if (over) return; clocks.push(window.setTimeout(() => { if (over) return; if ((c as AudioContext).state === 'running') happens({ ...d, t: c.currentTime + 0.02 }, Math.random()); clocks.shift(); next() }, gap() * 1000)) }
    next()
  }
  return () => { over = true; for (const t of clocks) window.clearTimeout(t); for (const s of going) try { s.stop() } catch { /* it had stopped */ } }
}
