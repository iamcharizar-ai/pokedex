// The game's sound: when it may be heard, and by how much. What each thing sounds like is in lib/sound/. Off until it is turned on (in the "?" window or on the
// trainer's page), and remembered on this device. Nothing here is a file: it is all made as it is played.
import { lay } from './sound/ambience.ts'
import { soundNamed, type Sound } from './sound/sounds.ts'
import { master, type Desk } from './sound/synth.ts'
export type { Sound }

const KEY = 'pokedex.sound.v1', AIR = 'pokedex.ambience.v1'
const kept = (key: string): string | null => { try { return localStorage.getItem(key) } catch { return null } }
const keep = (key: string, on: boolean): void => { try { localStorage.setItem(key, on ? '1' : '0') } catch { /* no storage: it stays as it was */ } }

let ctx: AudioContext | null = null, desk: Omit<Desk, 't'> | null = null
function audio(): AudioContext | null {
  try {
    if (!ctx) { ctx = new AudioContext(); desk = { c: ctx, ...master(ctx, ctx.destination) } }
    if (ctx.state === 'suspended' && !document.hidden) void ctx.resume().catch(() => undefined)
    return ctx
  } catch { return null }
}

export const soundOn = (): boolean => kept(KEY) === '1'
export const setSoundOn = (on: boolean): void => { keep(KEY, on); tend() }

/** What the phone does under each sound (milliseconds on, off, on...). Off with the sound. */
const BUZZ: Partial<Record<Sound, number | number[]>> = {
  tap: 6, press: 8, nav: 6, buy: 12, throw: 10, hit: 18, catch: [30, 40, 30, 40, 70], feed: 12, collect: 14, thud: 25, click: 8, level: [20, 30, 60], coins: [6, 30, 6, 30, 6], item: 14,
  'hit-light': 14, 'hit-heavy': 34, 'hit-super': [30, 20, 50], 'hit-weak': 6, block: [20, 20, 12], faint: [16, 60, 40], caught: [30, 40, 30, 40, 70], victory: [30, 60, 30, 60, 90], badge: [20, 50, 20, 50, 100], evolved: [40, 30, 90], forge: 30, crack: 14, hatch: [20, 30, 50], wobble: 14, burst: [20, 20, 40], 'mega-now': [30, 30, 60], 'giant-now': [60, 30, 90], grow: 22,
}
const last = new Map<string, number>(), going = new Map<string, GainNode[]>()
/** `rise` is in semitones: a chain of collects climbs, one step each, and wraps after an octave. */
export function play(sound: Sound, rise = 0): void {
  if (!soundOn()) return
  try { navigator.vibrate?.(BUZZ[sound] ?? 0) } catch { /* no vibration here: carry on */ }
  try {
    const c = audio(), how = soundNamed(sound)
    // the same thing asked for twice at once is one sound
    if (!c || !desk || !how || c.currentTime - (last.get(sound) ?? -1) < 0.03) return
    last.set(sound, c.currentTime)
    const out = c.createGain(), wet = c.createGain(); out.connect(desk.out); wet.connect(desk.wet); going.set(sound, [out, wet])
    how({ c, out, wet, t: c.currentTime + 0.005 }, 2 ** ((rise % 13) / 12))
  } catch { /* no audio here: carry on silently */ }
}

/** Stop one that is still going, quickly and without a click: what it led up to has come early. */
export function cut(sound: Sound): void { for (const g of going.get(sound) ?? []) { const t = g.context.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0.0001, t, 0.03) } going.delete(sound) }

// ── the quiet under it ──
/** Its own switch. Until somebody touches it, it goes with the sound. */
export const ambienceOn = (): boolean => { const v = kept(AIR); return v === null ? soundOn() : v === '1' }
export const setAmbienceOn = (on: boolean): void => { keep(AIR, on); tend() }
let want: { place: string; dark: boolean } | null = null, laid: { key: string; off: () => void } | null = null, waiting = false
/** What is heard here: a biome, or `stadium`, `den`, `fire`, `forge`, `town`; null for nothing. It fades from one to the next, and starts only once the screen has been touched. */
export function ambience(place: string | null, dark = false): void { want = place ? { place, dark } : null; tend() }
function tend(): void {
  if (typeof document === 'undefined') return
  const key = want && ambienceOn() && !document.hidden ? `${want.place}${want.dark ? ' at night' : ''}` : ''
  if ((laid?.key ?? '') === key) return
  if (key && !navigator.userActivation?.hasBeenActive && !ctx) {
    if (waiting) return
    waiting = true
    const go = (): void => { waiting = false; for (const e of ['pointerup', 'keydown'] as const) removeEventListener(e, go, true); tend() }
    for (const e of ['pointerup', 'keydown'] as const) addEventListener(e, go, true)
    return
  }
  laid?.off(); laid = null
  const c = key ? audio() : null
  if (!c || !desk || !want) return
  try {
    const g = c.createGain(), wet = c.createGain(), t = c.currentTime
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 1.8); wet.gain.value = 0.4; g.connect(desk.out); wet.connect(desk.wet)
    const stop = lay({ c, out: g, wet, t }, want.place, want.dark)
    laid = { key, off: () => { const n = c.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0.0001, n, 0.35); window.setTimeout(() => { stop(); g.disconnect(); wet.disconnect() }, 1600) } }
  } catch { /* no audio here: carry on silently */ }
}
// a hidden page is a silent one
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { tend(); if (!ctx) return; if (document.hidden) window.setTimeout(() => { if (document.hidden) void ctx?.suspend().catch(() => undefined) }, 1200); else void ctx.resume().catch(() => undefined) })
