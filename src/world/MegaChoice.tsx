// Mega Evolution in a fight, as you see it: the stone to press, what it would change while you make up your mind, and the change itself.
import { type RefObject } from 'react'
import { asMega, canMega, MEGA_TURNS, type Battle as Fight } from '../../core/battle.ts'
import { nameOf } from '../../core/fold.ts'
import { MegaStone, megaStoneName } from '../Ball.tsx'
import { still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { typeColor } from '../screens/types.ts'
import { TypeSign } from './bits.tsx'
import { wait } from './fight.ts'

const STAT = ['Attack', 'Defence', 'Speed'] as const
/** Does anyone here still have a stone to use? Then the button stands there, even when it is not this one's. */
export const someMega = (b: Fight): boolean => !b.megaUsed && b.team.some((f) => f.hp > 0 && f.megas?.length)

export function MegaButton({ b, armed, busy, onArm }: { b: Fight; armed: number | null; busy: boolean; onArm: (which: number | null) => void }) {
  const f = b.team[b.ti], can = canMega(b), form = f.megas?.[armed ?? 0]
  return <button type="button" className={`act a-mega ${armed !== null ? 'on' : ''}`} disabled={busy || !can} aria-pressed={armed !== null} onClick={() => { onArm(armed === null ? 0 : null); play('click') }}>{form ? <MegaStone mega={form} size={24} /> : <span className="a-mega-no" aria-hidden />}Mega{can && <em>{f.lit ? 'all fight' : `${MEGA_TURNS} turns`}</em>}</button>
}

/** What would change, in the only numbers that matter here: its types, and each strength as a bar that grows or shrinks. */
export function MegaSay({ b, armed, onArm }: { b: Fight; armed: number; onArm: (which: number) => void }) {
  const f = b.team[b.ti], x = asMega(b, armed).team[b.ti], was = [f.atk, f.def, f.spe], is = [x.atk, x.def, x.spe], top = Math.max(...was, ...is), clean = f.status || f.steps.some((s) => s < 0)
  return (
    <div className="mega-say" role="group" aria-label={`${nameOf(x.form)}: what changes`}>
      <img src={still(x.form, x.shiny)} alt="" width={72} height={72} className="pix" />
      <div>
        <b>{nameOf(x.form)}<span>{x.types.map((t) => <TypeSign key={t} t={t} small />)}</span></b>
        <ul>{STAT.map((s, i) => { const d = is[i] - was[i]; return <li key={s} className={d > 0 ? 'up' : d < 0 ? 'down' : ''}><span>{s}</span><i><u style={{ width: `${(is[i] / top) * 100}%` }} /><s style={{ left: `${(was[i] / top) * 100}%` }} /></i><em>{d > 0 ? `+${d}` : d < 0 ? d : 'same'}</em></li> })}</ul>
        <small>Moves first this turn{clean ? ', and shakes off what ails it' : ''}.</small>
      </div>
      {(f.megas?.length ?? 0) > 1 && <div className="mega-which">{f.megas!.map((m, i) => <button key={m} type="button" aria-pressed={i === armed} onClick={() => { onArm(i); play('tap') }} aria-label={megaStoneName(m)}><MegaStone mega={m} size={32} /></button>)}</div>}
    </div>
  )
}

/** The double spiral crosses in front, then opens to reveal the new pose.
 * Draw at battle resolution, one square at a time. No opaque shell. */
function rays(g: CanvasRenderingContext2D, x: number, y: number, radius: number, ms: number, colours: string[]) {
  const square = (x: number, y: number, c: string, w = 1, h = w) => {
    g.fillStyle = c
    g.fillRect(Math.round(x), Math.round(y), w, h)
  }
  const star = (x: number, y: number, n: number, c: string) => {
    square(x - n, y, c, n * 2 + 1, 1)
    square(x, y - n - 1, c, 1, n * 2 + 3)
    square(x - 1, y - 1, '#fff', 3)
  }
  g.clearRect(0, 0, g.canvas.width, g.canvas.height)
  const p = Math.min(1, ms / 1000)
  for (let strand = 0; strand < 2; strand++) {
    const c = colours[strand]
    const head = ms / 940
    for (let i = 0; i < 160; i++) {
      const u = head - (160 - i) / 235
      if (u < 0 || u > 1.12) continue
      const phase = u * 7.5 + strand * Math.PI
      const rx = radius * (1.1 - 0.55 * u)
      const dx = x + Math.cos(phase) * rx
      const dy = y + radius * (0.86 - u * 2.06 + 0.15 * Math.sin(phase))
      const thick = Math.round(1 + i / 45)
      g.globalAlpha = Math.min(1, i / 60) * (Math.sin(phase) < 0 ? 0.32 : 1)
      square(dx, dy, c, 2, thick)
      if (i > 40) square(dx, dy, '#faffff', 2, i > 100 ? 2 : 1)
      if (i === 159) star(dx, dy, 3, c)
    }
  }
  g.globalAlpha = 1
  // Sparks rise from the battler's footprint and fan out on the reveal.
  for (let i = 0; i < 24; i++) {
    const angle = i * 2.39996
    const f = (p + (i * 0.37) % 1) % 1
    const c = colours[i % 2]
    if (ms < 1000) {
      const dx = x + Math.sin(angle + p * 3) * radius * (0.98 - f * 0.38)
      const dy = y + radius * (0.94 - f * 2.18)
      if (i % 5 === 0) star(dx, dy, 2, c)
      else square(dx, dy, c, 2, 3)
    } else {
      const q = (ms - 1000) / (620 + (i % 5) * 102)
      if (q > 1) continue
      const len = radius * (0.45 + Math.sqrt(q) * 1.08)
      const dx = x + Math.cos(angle) * len, dy = y + Math.sin(angle) * len
      g.globalAlpha = Math.min(1, (1 - q) * 2)
      for (let j = 0; j < (1 - q) * 15; j++) {
        square(dx - Math.cos(angle) * j, dy - Math.sin(angle) * j, j < 3 ? '#ffffff' : c, 2)
      }
      if (i % 3 === 0) star(dx, dy, 3, c)
    }
  }
  g.globalAlpha = 1
}

export async function megaRise(root: RefObject<HTMLElement | null>, host: HTMLElement | null, at: { x: number; y: number }, fig: Element | null, form: string, types: string[], swap: () => void): Promise<void> {
  if (!host || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    swap(); await wait(900); return
  }
  const colours = form === 'charizard-megax' ? ['#42edff', '#8271ff'] :
    form === 'charizard-megay' ? ['#ff713e', '#ffd240'] : [typeColor(types[0]), types[1] ? typeColor(types[1]) : '#ffdc69']
  const el = root.current
  const canvas = document.createElement('canvas')
  canvas.className = 'mega-ribbons'
  canvas.width = Math.ceil(host.clientWidth / 2)
  canvas.height = Math.ceil(host.clientHeight / 2)
  const g = canvas.getContext('2d')
  const radius = Math.max(36, Math.min(58, (fig?.clientWidth || 176) * 0.29))
  const start = performance.now()
  let id = 0, last = -1
  const tick = (time: number) => {
    const ms = Math.max(0, time - start)
    if (g && Math.floor(ms / 42) !== last) {
      last = Math.floor(ms / 42)
      rays(g, at.x / 2, at.y / 2, radius, ms, colours)
    }
    if (ms < 2100) id = requestAnimationFrame(tick)
  }
  const edge = ' drop-shadow(2px 0 ' + colours[0] + ') drop-shadow(-2px -2px ' + colours[1] + ')'
  let light: Animation | undefined
  try {
    host.append(canvas)
    el?.setAttribute('data-mega', '')
    play('level')
    id = requestAnimationFrame(tick)
    light = fig?.animate([
      { filter: 'brightness(1)' },
      { filter: 'brightness(1.25)' + edge, offset: 0.35 },
      { filter: 'brightness(2.5)' + edge, offset: 0.47 },
      { filter: 'brightness(1.25)' + edge, offset: 0.68 },
      { filter: 'brightness(1.08)' + edge, offset: 0.88 },
      { filter: 'brightness(1)' },
    ], { duration: 2100, easing: 'linear' })
    await wait(980)
    swap()
    if (!host.isConnected) return
    play('hit'); navigator.vibrate?.(30)
    await wait(1140)
  } finally {
    cancelAnimationFrame(id)
    light?.cancel()
    canvas.remove()
    el?.removeAttribute('data-mega')
  }
}
