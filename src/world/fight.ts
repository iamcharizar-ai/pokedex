// How a fight looks: each thing the engine says happened (core/battle.ts Beat), as movement on the sprites. Nothing here decides anything.
import { typeColor } from '../screens/types.ts'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, calm() ? Math.min(ms, 220) : ms))
const anim = (el: Element | null | undefined, k: Keyframe[], o: KeyframeAnimationOptions): Promise<unknown> => (el && !calm() ? el.animate(k, o).finished.catch(() => undefined) : Promise.resolve())

/** Lean in and hit: yours goes up and right, theirs down and left. Heavy ones draw back first. */
export const strike = (el: Element | null | undefined, who: 0 | 1, heavy: boolean) => {
  const d = who === 0 ? 1 : -1, pull = heavy ? -16 : -6, reach = heavy ? 64 : 40
  return anim(el, [{ transform: 'none' }, { transform: `translate(${pull * d}px, ${-pull * d * 0.4}px) scale(${heavy ? 0.96 : 1})`, offset: heavy ? 0.45 : 0.25 }, { transform: `translate(${reach * d}px, ${-reach * d * 0.45}px) scale(1.05)`, offset: heavy ? 0.62 : 0.5 }, { transform: 'none' }], { duration: heavy ? 620 : 380, easing: 'cubic-bezier(0.3, 0, 0.3, 1)' })
}
export const flinch = (el: Element | null | undefined, big: boolean) => {
  void anim(el, [{ filter: 'brightness(4) saturate(0)' }, { filter: 'none' }], { duration: 150 })
  return anim(el, [0, -1, 1, -0.7, 0.5, 0].map((n) => ({ transform: `translateX(${n * (big ? 16 : 9)}px)` })), { duration: big ? 420 : 280 })
}
export const shake = (el: Element | null | undefined) => anim(el, [0, 1, -1, 0.6, -0.4, 0].map((n) => ({ transform: `translate(${n * 7}px, ${n * -4}px)` })), { duration: 340 })
export const faint = (el: Element | null | undefined) => (el && !calm() ? el.animate([{ transform: 'none', opacity: 1, clipPath: 'inset(0 0 0 0)' }, { transform: 'translateY(60%)', opacity: 0.9, clipPath: 'inset(0 0 62% 0)' }], { duration: 480, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => undefined) : Promise.resolve())
export const come = (el: Element | null | undefined) => { el?.getAnimations().forEach((a) => a.cancel()); return anim(el, [{ transform: 'scale(0)', filter: 'brightness(5)' }, { transform: 'scale(1.12)', filter: 'brightness(2)', offset: 0.7 }, { transform: 'none', filter: 'none' }], { duration: 380, easing: 'ease-out' }) }
export const glow = (el: Element | null | undefined, color: string, up = true) => anim(el, [{ filter: 'none' }, { filter: `drop-shadow(0 0 14px ${color}) brightness(1.5)`, transform: up ? 'translateY(-6px)' : 'translateY(4px) scale(1, 0.95)' }, { filter: 'none' }], { duration: 460 })

/** What a move of a type throws at the one it hits: its own shapes, its own way of moving. */
export function burst(host: HTMLElement | null, type: string, at: { x: number; y: number }, heavy: boolean): void {
  if (!host || calm()) return
  const c = typeColor(type), n = heavy ? 26 : 12
  const falls = ['Rock', 'Ground', 'Ice', 'Water'].includes(type), rises = ['Fire', 'Ghost', 'Poison', 'Psychic'].includes(type), bolt = type === 'Electric'
  const flash = document.createElement('i')
  flash.className = 'fx-flash'
  Object.assign(flash.style, { left: `${at.x}px`, top: `${at.y}px`, background: `radial-gradient(circle, #fff 0, ${c} 35%, transparent 68%)` })
  host.append(flash)
  void flash.animate([{ transform: 'translate(-50%,-50%) scale(0.2)', opacity: 1 }, { transform: `translate(-50%,-50%) scale(${heavy ? 2.1 : 1.1})`, opacity: 0 }], { duration: heavy ? 520 : 320, easing: 'ease-out' }).finished.finally(() => flash.remove())
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i')
    p.className = `fx-bit t-${type.toLowerCase()}`
    const s = (heavy ? 7 : 5) + (i % 4) * 3, a = (i / n) * Math.PI * 2 + i, r = (heavy ? 92 : 58) * (0.55 + ((i * 7) % 10) / 18)
    const dx = bolt ? ((i % 5) - 2) * 26 : Math.cos(a) * r, dy = falls ? r * 0.6 : rises ? -r * 1.1 : Math.sin(a) * r * 0.8
    Object.assign(p.style, { left: `${at.x + (falls || rises ? dx * 0.6 : 0)}px`, top: `${at.y - (falls ? 90 : 0)}px`, width: `${bolt ? 4 : s}px`, height: `${bolt ? 40 : s}px`, background: i % 3 ? c : '#fff' })
    host.append(p)
    void p.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${falls || rises ? dx * 0.4 : dx}px), calc(-50% + ${falls ? 90 + dy * 0.3 : dy}px)) scale(${rises ? 0.2 : 0.5}) rotate(${i * 50}deg)`, opacity: 0 }], { duration: (heavy ? 620 : 420) + (i % 4) * 50, delay: (i % 5) * 18, easing: falls ? 'ease-in' : 'ease-out', fill: 'both' }).finished.finally(() => p.remove())
  }
}
export function number(host: HTMLElement | null, text: string, at: { x: number; y: number }, cls = ''): void {
  if (!host) return
  const b = document.createElement('b')
  b.className = `fx-num ${cls}`
  b.textContent = text
  Object.assign(b.style, { left: `${at.x}px`, top: `${at.y}px` })
  host.append(b)
  void b.animate([{ transform: 'translate(-50%, 0) scale(0.4)', opacity: 0 }, { transform: 'translate(-50%, -26px) scale(1.25)', opacity: 1, offset: 0.25 }, { transform: 'translate(-50%, -34px) scale(1)', opacity: 1, offset: 0.7 }, { transform: 'translate(-50%, -62px) scale(0.9)', opacity: 0 }], { duration: 900, easing: 'ease-out' }).finished.finally(() => b.remove())
}
/** The throw: an arc, the ball opens, it is drawn in, the ball falls and rocks. Resolves when it has settled or burst. */
export async function throwBall(host: HTMLElement | null, foe: HTMLElement | null, ball: string, from: { x: number; y: number }, to: { x: number; y: number }, shakes: number, caught: boolean): Promise<void> {
  if (!host || !foe) return
  if (calm()) { await wait(200); if (caught) foe.style.opacity = '0'; return }
  const img = document.createElement('img')
  img.src = `/sprites/items/${ball}.png`; img.className = 'fx-ball pix'; img.width = 48; img.height = 48
  Object.assign(img.style, { left: `${from.x}px`, top: `${from.y}px` })
  host.append(img)
  const dx = to.x - from.x, dy = to.y - from.y, T = 'translate(-50%,-50%)'
  await img.animate(Array.from({ length: 9 }, (_, i) => { const k = i / 8; return { transform: `${T} translate(${dx * k}px, ${dy * k - Math.sin(k * Math.PI) * 130}px) rotate(${k * 900}deg)` } }), { duration: 520, easing: 'linear', fill: 'forwards' }).finished
  const pull = foe.animate([{ transform: 'none', filter: 'none', opacity: 1 }, { filter: 'brightness(6) saturate(0)', transform: 'scale(0.8)', opacity: 1, offset: 0.4 }, { filter: 'brightness(6) sepia(1) hue-rotate(-50deg) saturate(8)', transform: 'scale(0.02)', opacity: 0 }], { duration: 420, easing: 'ease-in', fill: 'forwards' })
  await pull.finished
  const base = `${T} translate(${dx}px, ${dy}px)`, floor = `${T} translate(${dx}px, ${dy + 62}px)`
  await img.animate([{ transform: base }, { transform: floor, offset: 0.55, easing: 'ease-out' }, { transform: `${T} translate(${dx}px, ${dy + 44}px)`, offset: 0.78, easing: 'ease-in' }, { transform: floor }], { duration: 460, easing: 'ease-in', fill: 'forwards' }).finished
  for (let i = 0; i < Math.max(1, shakes); i++) {
    await wait(260)
    navigator.vibrate?.(12)
    await img.animate([0, -24, 18, 0].map((d) => ({ transform: `${floor} rotate(${d}deg)` })), { duration: 380, easing: 'ease-in-out' }).finished
  }
  await wait(240)
  if (caught) {
    img.animate([{ filter: 'none' }, { filter: 'brightness(0.55)' }], { duration: 200, fill: 'forwards' })
    for (let i = 0; i < 3; i++) { const s = document.createElement('i'); s.className = 'fx-star'; s.textContent = '★'; Object.assign(s.style, { left: `${to.x}px`, top: `${to.y + 40}px` }); host.append(s); void s.animate([{ transform: 'translate(-50%,-50%) scale(0)', opacity: 1 }, { transform: `translate(calc(-50% + ${(i - 1) * 56}px), calc(-50% - ${66 - Math.abs(i - 1) * 16}px)) scale(1.3)`, opacity: 1, offset: 0.6 }, { transform: `translate(calc(-50% + ${(i - 1) * 66}px), -20px) scale(0.8)`, opacity: 0 }], { duration: 760, easing: 'ease-out' }).finished.finally(() => s.remove()) }
    await wait(640)
  } else {
    pull.cancel()
    void come(foe)
    await img.animate([{ opacity: 1 }, { transform: `${floor} scale(1.8)`, opacity: 0 }], { duration: 220, fill: 'forwards' }).finished
    img.remove()
    await wait(200)
  }
}
