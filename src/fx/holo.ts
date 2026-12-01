// The live finish on a card: the card lab's shader, drawn behind the sprite.
//
// One WebGL canvas, never shown, draws each card in turn and copies it into that
// card's own 2D canvas. A browser allows only a handful of WebGL contexts, and a
// party alone is six cards.
//
// What it will not do, to spare the phone:
//   - animate more than MAX_LIVE cards (the rest keep one still frame)
//   - draw faster than 30 a second unless a card is being touched
//   - draw a card that is off screen, in a hidden tab, or behind an open sheet
//   - move at all under "reduced motion": one still frame
// With no WebGL, or when the context is lost, the card canvases stay clear and
// the card's own CSS gradient shows through, which is the look it had before.
import type { Finish } from './finish.ts'

export interface HoloSpec {
  finish: Finish
  /** the card you opened: glare under the finger, drifting on its own when untouched */
  hero?: boolean
  /** drawn on a coarse pixel grid, to match the sprites */
  pixel?: boolean
}

const MAX_LIVE = 8
const IDLE_MS = 1000 / 30
const SWEEP_MS = 750
/** CSS pixels to one drawn pixel in the pixel look. */
const PIXEL = 3
const STILL_AT = 2.4

const VERT = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }'
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes, uMouse;
uniform float uUnit, uTime, uHover, uSweep, uPixel;
uniform float uFlow, uStreak, uSpark, uRim;
uniform vec3 c1, c2, c3, c4, rimA, rimB;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p){ return 0.55 * noise(p) + 0.3 * noise(p * 2.03) + 0.15 * noise(p * 4.01); }

void main(){
  /* card pixels, y down. The card sits in the bottom left of the shared canvas. */
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 size = uRes;
  vec2 uv = px / size;
  float aspect = size.x / size.y;
  vec2 st = vec2(uv.x * aspect, uv.y) * 1.5;

  /* rounded rectangle distance: negative inside */
  float radius = 8.0 * uUnit;
  vec2 d = abs(px - size * 0.5) - (size * 0.5 - radius);
  float sd = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - radius;

  float t = uTime;
  vec2 warp = vec2(fbm(st * 1.3 + vec2(t * 0.22, -t * 0.13)),
                   fbm(st * 1.5 + vec2(-t * 0.17, t * 0.15) + 5.2));

  /* 1. flowing colour */
  float side = (uv.x + uv.y) * 0.5 + (warp.x - 0.5) * 1.5;
  vec3 col = mix(c1, c2, smoothstep(0.15, 0.85, side));
  float blobA = fbm(st * 1.1 + warp * 1.8 + vec2(t * 0.1, 0.0));
  col = mix(col, c3, smoothstep(0.48, 0.78, blobA) * 0.9);
  col = mix(col, c4, smoothstep(0.55, 0.82, warp.y) * 0.65);
  /* darker toward the edges, so the sprite in the middle stands out */
  col *= 1.0 - 0.38 * smoothstep(0.3, 0.75, length((uv - vec2(0.5, 0.45)) * vec2(1.0, 0.85)));

  /* 2. diagonal light bands */
  float wave = sin((st.x * 0.75 + st.y * 0.55) * 5.0 - t * 1.6 + warp.x * 3.0);
  float add = pow(max(wave, 0.0), 6.0) * 0.17 * uStreak;

  /* 3. sparkles */
  vec2 grid = st * 3.4, cell = floor(grid);
  vec2 at = fract(grid) - 0.2 - 0.6 * vec2(hash(cell), hash(cell + 3.7));
  float twinkle = pow(max(sin(t * (1.2 + hash(cell + 9.1) * 1.6) + hash(cell + 1.3) * 6.2831), 0.0), 8.0);
  float star = exp(-dot(at, at) * 500.0)
             + 0.6 * exp(-abs(at.x) * 45.0 - abs(at.y) * 10.0)
             + 0.6 * exp(-abs(at.y) * 45.0 - abs(at.x) * 10.0);
  add += star * twinkle * step(0.45, hash(cell + 17.0)) * uSpark;

  /* 4. one sweep of shine */
  if (uSweep >= 0.0) {
    float band = uv.x + (uv.y - 0.5) * 0.3 - mix(-0.45, 1.45, uSweep);
    add += (exp(-band * band * 110.0) * 0.6 + exp(-band * band * 14.0) * 0.18) * sin(uSweep * 3.14159);
  }

  /* 5. glare under the finger, and a thin glint that slides with it */
  float dist = length(px - uMouse) / (size.x * 0.62);
  float spot = exp(-dist * dist * 3.2) * uHover;
  float slant = uv.x - (uv.y - 0.5) * 0.3 - (uMouse.x / size.x * 1.3 - 0.15);
  add += spot * 0.38 + exp(-slant * slant * 90.0) * uHover * 0.13;

  float alpha = uFlow;
  vec3 rgb = col * alpha;
  float light = clamp(add, 0.0, 1.0);
  rgb = rgb + light * (1.0 - rgb);               /* screen blend */
  alpha = alpha + light * (1.0 - alpha);

  /* 6. the edge, its colour circling the card */
  vec2 fromMid = (uv - 0.5) * vec2(aspect, 1.0);
  float ang = atan(fromMid.y, fromMid.x);
  vec3 rim = mix(rimA, rimB, 0.5 + 0.5 * sin(ang * 2.0 + t * 1.4));
  float edge = clamp(exp(-abs(sd + 2.6 * uUnit) / (1.8 * uUnit)) * (0.9 + spot), 0.0, 1.0) * uRim;
  rgb = mix(rgb, rim, edge);
  alpha = max(alpha, edge);

  if (uPixel > 0.5 && alpha > 0.0) rgb = floor(rgb / alpha * 11.0 + 0.5) / 11.0 * alpha;
  gl_FragColor = vec4(min(rgb, vec3(alpha)), alpha);   /* premultiplied */
}`

interface Card {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  spec: HoloSpec
  seen: boolean
  drawn: boolean
  last: number
  /** its own beat, so a row of cards does not move in step */
  offset: number
  hot: boolean
  hover: number
  mouse: { x: number; y: number }
  target: { x: number; y: number }
  sweepAt: number
}

const cards = new Map<HTMLCanvasElement, Card>()
let gl: WebGLRenderingContext | null = null
let source: HTMLCanvasElement | null = null
let uniforms: Record<string, WebGLUniformLocation | null> = {}
let ready = false
let failed = false
let frame = 0
let later = 0
let before = 0
let watch: IntersectionObserver | null = null
let sizes: ResizeObserver | null = null
const meter = { live: 0, fps: 0, ms: 0 }

const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches
const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]

function build(): void {
  const g = gl!
  const program = g.createProgram()!
  for (const [type, code] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) {
    const s = g.createShader(type)!
    g.shaderSource(s, code); g.compileShader(s)
    if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s) ?? 'shader')
    g.attachShader(program, s)
  }
  g.linkProgram(program)
  if (!g.getProgramParameter(program, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(program) ?? 'link')
  g.useProgram(program)
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer())
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW)
  const a = g.getAttribLocation(program, 'a')
  g.enableVertexAttribArray(a)
  g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0)
  uniforms = {}
  for (const n of ['uRes', 'uMouse', 'uUnit', 'uTime', 'uHover', 'uSweep', 'uPixel', 'uFlow', 'uStreak', 'uSpark', 'uRim', 'c1', 'c2', 'c3', 'c4', 'rimA', 'rimB']) uniforms[n] = g.getUniformLocation(program, n)
  ready = true
}

/** The shared context, made the first time a card asks. False when this device cannot. */
function start(): boolean {
  if (failed) return false
  if (gl) return true
  try {
    source = document.createElement('canvas')
    gl = source.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false })
    if (!gl) throw new Error('WebGL is not available')
    build()
    source.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      ready = false
      for (const c of cards.values()) { c.ctx.clearRect(0, 0, c.canvas.width, c.canvas.height); c.drawn = false }
    })
    source.addEventListener('webglcontextrestored', () => { try { build(); wake() } catch { failed = true } })
  } catch (err) {
    console.warn('The card finish could not start; the plain card is shown instead', err)
    failed = true
    gl = null
    return false
  }
  watch = new IntersectionObserver((list) => {
    for (const e of list) { const c = cards.get(e.target as HTMLCanvasElement); if (c) c.seen = e.isIntersecting }
    wake()
  })
  sizes = new ResizeObserver((list) => {
    for (const e of list) { const c = cards.get(e.target as HTMLCanvasElement); if (c) fit(c) }
    wake()
  })
  document.addEventListener('visibilitychange', wake)
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => { for (const c of cards.values()) c.drawn = false; wake() })
  return true
}

/** Match the card's canvas to the room it has. clientWidth ignores a tilt, so the size holds while the card leans. */
function fit(c: Card): void {
  const per = c.spec.pixel ? 1 / PIXEL : Math.min(window.devicePixelRatio || 1, 2)
  const w = Math.round(c.canvas.clientWidth * per), h = Math.round(c.canvas.clientHeight * per)
  if (w === c.canvas.width && h === c.canvas.height) return
  c.canvas.width = w; c.canvas.height = h
  c.drawn = false
}

function draw(c: Card, now: number, still: boolean): void {
  const w = c.canvas.width, h = c.canvas.height
  if (!ready || !w || !h) return
  const g = gl!, src = source!, u = uniforms, s = c.spec, f = s.finish
  if (src.width < w) src.width = w
  if (src.height < h) src.height = h
  g.viewport(0, 0, w, h)
  const time = (still ? STILL_AT : now / 1000) + c.offset
  const sweep = !still && c.sweepAt >= 0 && now - c.sweepAt < SWEEP_MS ? Math.max(0, now - c.sweepAt) / SWEEP_MS : -1
  g.uniform2f(u.uRes, w, h)
  g.uniform2f(u.uMouse, c.mouse.x * w, c.mouse.y * h)
  g.uniform1f(u.uUnit, c.canvas.width / Math.max(1, c.canvas.clientWidth))
  g.uniform1f(u.uTime, time)
  g.uniform1f(u.uHover, still ? 0 : c.hover)
  g.uniform1f(u.uSweep, sweep)
  g.uniform1f(u.uPixel, s.pixel ? 1 : 0)
  g.uniform1f(u.uFlow, f.flow)
  g.uniform1f(u.uStreak, f.streak)
  g.uniform1f(u.uSpark, f.spark)
  g.uniform1f(u.uRim, f.rim)
  f.colours.forEach((hex, i) => g.uniform3fv(u[`c${i + 1}`], rgb(hex)))
  g.uniform3fv(u.rimA, rgb(f.edge[0]))
  g.uniform3fv(u.rimB, rgb(f.edge[1]))
  g.drawArrays(g.TRIANGLES, 0, 3)
  c.ctx.clearRect(0, 0, w, h)
  // the viewport is the bottom left of the shared canvas, which a 2D copy counts from the top
  c.ctx.drawImage(src, 0, src.height - h, w, h, 0, 0, w, h)
  c.drawn = true
}

function tick(now: number): void {
  frame = 0
  if (document.hidden || !ready) return
  const began = performance.now()
  const dt = before ? Math.min((now - before) / 1000, 0.1) : 0
  if (dt > 0) meter.fps += (1 / dt - meter.fps) * 0.05
  before = now
  const still = calm()
  // what the player opened is in front: only its own cards move
  const sheets = document.querySelectorAll('.sheet, .recap, .capsule')
  const front = sheets.length ? sheets[sheets.length - 1] : null
  const order = [...cards.values()].sort((a, b) => Number(Boolean(b.spec.hero)) - Number(Boolean(a.spec.hero)))
  let live = 0, waiting = false
  for (const c of order) {
    if (!c.seen) continue
    if (still) { if (!c.drawn) draw(c, now, true); continue }
    const behind = front !== null && !front.contains(c.canvas)
    const room = live < MAX_LIVE
    if (behind || !room) { if (!c.drawn) draw(c, now, true); if (behind) waiting = true; continue }
    live++
    const k = 1 - Math.exp(-12 * dt)
    // untouched, the hero's glare wanders on its own
    const drift = c.spec.hero && !c.hot
    const target = drift ? { x: 0.5 + 0.38 * Math.sin(now / 1700), y: 0.34 + 0.22 * Math.sin(now / 2300) } : c.target
    c.hover += ((c.hot ? 1 : drift ? 0.45 : 0) - c.hover) * k
    c.mouse.x += (target.x - c.mouse.x) * k
    c.mouse.y += (target.y - c.mouse.y) * k
    // a rare card catches the light again every few seconds
    if (c.spec.finish.spark && c.spec.finish.rim && now - c.sweepAt > 6500) c.sweepAt = now
    const busy = c.hot || (c.sweepAt >= 0 && now - c.sweepAt < SWEEP_MS)
    if (!c.drawn || busy || now - c.last >= IDLE_MS - 4) { draw(c, now, false); c.last = now }
  }
  meter.live = live
  meter.ms += (performance.now() - began - meter.ms) * 0.05
  if (live > 0) frame = requestAnimationFrame(tick)
  else {
    before = 0
    // every card is behind a sheet: look again now and then, not on every frame
    if (waiting) { window.clearTimeout(later); later = window.setTimeout(wake, 250) }
  }
}

function wake(): void {
  if (!frame && ready && cards.size > 0) frame = requestAnimationFrame(tick)
}

/** Give a card's canvas its finish. Returns how to take it away again. */
export function attach(canvas: HTMLCanvasElement, spec: HoloSpec): () => void {
  const ctx = canvas.getContext('2d')
  if (!ctx || !start()) return () => {}
  const offset = (cards.size * 1.37) % 9
  const card: Card = { canvas, ctx, spec, seen: true, drawn: false, last: 0, offset, hot: false, hover: 0, mouse: { x: 0.7, y: 0.3 }, target: { x: 0.7, y: 0.3 }, sweepAt: performance.now() + 120 + offset * 40 }
  cards.set(canvas, card)
  fit(card)
  watch!.observe(canvas)
  sizes!.observe(canvas)
  wake()
  return () => {
    cards.delete(canvas)
    watch!.unobserve(canvas)
    sizes!.unobserve(canvas)
  }
}

/** A finger or pointer on a card, as shares of its width and height; null when it leaves. */
export function point(canvas: HTMLCanvasElement, at: { x: number; y: number } | null): void {
  const c = cards.get(canvas)
  if (!c) return
  if (at && !c.hot) c.sweepAt = performance.now()
  c.hot = at !== null
  if (at) c.target = at
  wake()
}

/** For the kit page: how many cards are moving, the screen's frame rate and the script time a frame takes. */
export const holoStats = (): { live: number; fps: number; ms: number; failed: boolean } => ({ ...meter, failed })
