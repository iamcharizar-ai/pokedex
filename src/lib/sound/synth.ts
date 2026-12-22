// The instruments. Everything the game sounds like is made here from oscillators and noise, no files. Each voice takes a desk: a context (live, or one that
// renders without a speaker, which is how the levels are checked), somewhere to plug into, and the time it all starts.
export interface Desk { c: BaseAudioContext; /** dry, and into the room */ out: AudioNode; wet: AudioNode; t: number }
export const hz = (n: number): number => 440 * 2 ** ((n - 69) / 12)

const hissOf = new WeakMap<BaseAudioContext, AudioBuffer>()
/** Two seconds of noise, made once. */
export function hiss(c: BaseAudioContext): AudioBuffer {
  let b = hissOf.get(c)
  if (!b) { b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = b.getChannelData(0); let s = 20761; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1 } hissOf.set(c, b) }
  return b
}
/** The last thing before the speaker: a short room, a limiter, and a curve nothing can go over. */
export function master(c: BaseAudioContext, into: AudioNode, level = 0.8): { out: GainNode; wet: GainNode } {
  const out = c.createGain(), wet = c.createGain(), room = c.createConvolver(), limit = c.createDynamicsCompressor(), curve = c.createWaveShaper(), end = c.createGain()
  const n = Math.floor(c.sampleRate * 1.1), ir = c.createBuffer(2, n, c.sampleRate); let s = 911
  for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let low = 0; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; low += ((s / 2147483647) * 2 - 1 - low) * 0.42; d[i] = low * (1 - i / n) ** 3.4 } }
  room.buffer = ir; wet.gain.value = 0.5
  limit.threshold.value = -13; limit.knee.value = 8; limit.ratio.value = 14; limit.attack.value = 0.002; limit.release.value = 0.14
  const v = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = (i / 512 - 1) * 1.4; v[i] = Math.tanh(x) * 0.92 } curve.curve = v
  end.gain.value = level
  out.connect(limit); wet.connect(room).connect(limit); limit.connect(curve).connect(end).connect(into)
  return { out, wet }
}

interface Env { at?: number; len: number; vol: number; /** seconds to come in, and to stay full */ atk?: number; hold?: number; /** share sent into the room */ wet?: number }
interface Tone extends Env { f: number; to?: number; type?: OscillatorType; /** a second one, this many cents away */ fat?: number; /** wobble: depth in cents, times a second */ vib?: [number, number]; cut?: number; cutTo?: number; q?: number }
interface Noise extends Env { f: number; to?: number; q?: number; kind?: BiquadFilterType }

/** Down a volume curve and out: dry, and into the room when it asks for that. */
function shaped(d: Desk, src: AudioNode, o: Env): [t: number, end: number] {
  const { c } = d, t = d.t + (o.at ?? 0), g = c.createGain(), atk = o.atk ?? 0.004, full = t + atk + (o.hold ?? 0), end = Math.max(full + 0.01, t + o.len)
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol, t + atk); if (o.hold) g.gain.setValueAtTime(o.vol, full); g.gain.exponentialRampToValueAtTime(0.0001, end)
  src.connect(g).connect(d.out)
  if (o.wet) { const w = c.createGain(); w.gain.value = o.wet; g.connect(w).connect(d.wet) }
  return [t, end]
}
export function tone(d: Desk, o: Tone): void {
  const { c } = d, mix = c.createGain(), t = d.t + (o.at ?? 0), end = t + Math.max(o.len, (o.atk ?? 0.004) + (o.hold ?? 0) + 0.01)
  let head: AudioNode = mix
  if (o.cut) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = o.q ?? 0.8; f.frequency.setValueAtTime(o.cut, t); if (o.cutTo) f.frequency.exponentialRampToValueAtTime(o.cutTo, end); mix.connect(f); head = f }
  shaped(d, head, o)
  for (const cents of o.fat ? [-o.fat / 2, o.fat / 2] : [0]) {
    const s = c.createOscillator(); s.type = o.type ?? 'sine'; s.detune.value = cents
    s.frequency.setValueAtTime(o.f, t); if (o.to && o.to !== o.f) s.frequency.exponentialRampToValueAtTime(o.to, end)
    if (o.vib) { const l = c.createOscillator(), a = c.createGain(); l.frequency.value = o.vib[1]; a.gain.value = o.vib[0]; l.connect(a).connect(s.detune); l.start(t); l.stop(end + 0.03) }
    s.connect(mix); s.start(t); s.stop(end + 0.03)
  }
}
export function noise(d: Desk, o: Noise): void {
  const { c } = d, s = c.createBufferSource(), f = c.createBiquadFilter(), t = d.t + (o.at ?? 0), end = t + Math.max(o.len, (o.atk ?? 0.004) + (o.hold ?? 0) + 0.01)
  s.buffer = hiss(c); s.loop = true; f.type = o.kind ?? 'bandpass'; f.Q.value = o.q ?? 0.9
  f.frequency.setValueAtTime(o.f, t); if (o.to && o.to !== o.f) f.frequency.exponentialRampToValueAtTime(o.to, end)
  s.connect(f); shaped(d, f, o); s.start(t, (o.f * 0.013 + (o.at ?? 0) * 3) % 1.6); s.stop(end + 0.03)
}
/** A struck thing: one tone bending another. A whole `ratio` is a bell, a crooked one is metal. */
export function bell(d: Desk, o: Env & { f: number; to?: number; ratio?: number; depth?: number }): void {
  const { c } = d, s = c.createOscillator(), m = c.createOscillator(), a = c.createGain(), t = d.t + (o.at ?? 0), end = t + o.len, r = o.ratio ?? 2
  s.frequency.setValueAtTime(o.f, t); m.frequency.setValueAtTime(o.f * r, t); if (o.to) { s.frequency.exponentialRampToValueAtTime(o.to, end); m.frequency.exponentialRampToValueAtTime(o.to * r, end) }
  a.gain.setValueAtTime(o.f * (o.depth ?? 1.6), t); a.gain.exponentialRampToValueAtTime(1, t + o.len * 0.7)
  m.connect(a).connect(s.frequency); shaped(d, s, o); for (const x of [s, m]) { x.start(t); x.stop(end + 0.03) }
}
/** A thump: a drum, a foot, a boulder. */
export const thump = (d: Desk, f: number, len: number, vol: number, at = 0, wet = 0): void => { tone(d, { f, to: Math.max(24, f * 0.3), len, vol, at, wet }); noise(d, { f: f * 9, to: f * 3, len: Math.min(0.06, len * 0.4), vol: vol * 0.5, at, kind: 'lowpass' }) }
/** A run of notes on one instrument: [semitones, beat, length in beats]. */
export const tune = (d: Desk, root: number, beat: number, notes: readonly (readonly [n: number, at: number, len: number])[], voice: (d: Desk, f: number, at: number, len: number) => void): void => { for (const [n, at, len] of notes) voice(d, hz(root + n), at * beat, len * beat) }

export const lead = (vol: number, type: OscillatorType = 'square') => (d: Desk, f: number, at: number, len: number): void => { tone(d, { f, at, len: len + 0.1, vol, type, fat: 7, atk: 0.012, hold: len * 0.55, cut: Math.min(9000, f * 7), cutTo: Math.min(6000, f * 3), vib: [7, 5.6], wet: 0.34 }) }
export const brass = (vol: number) => (d: Desk, f: number, at: number, len: number): void => { tone(d, { f, at, len: len + 0.12, vol, type: 'sawtooth', fat: 12, atk: 0.03, hold: len * 0.6, cut: f * 2, cutTo: Math.min(7000, f * 5), wet: 0.4 }) }
export const chime = (vol: number, tail = 0.9) => (d: Desk, f: number, at: number): void => { bell(d, { f, at, len: tail, vol, ratio: 3, depth: 0.7, wet: 0.5 }) }
export const pad = (vol: number) => (d: Desk, f: number, at: number, len: number): void => { tone(d, { f, at, len: len + 0.5, vol, type: 'sawtooth', fat: 15, atk: Math.min(0.5, len * 0.4), hold: len * 0.5, cut: f * 2.4, cutTo: f * 4, wet: 0.5 }) }
