// A reward that leaves the chip it was claimed from and is pulled into the place
// it is kept: pushed out a little, away from the target, then drawn in fast like
// a magnet, and the target pulses when it lands. Plain DOM + Web Animations.
// (Same motion as Life OS's habit rows, so both apps feel the same.)

const reduced = (): boolean => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

export type Pocket = 'coins' | 'gems' | 'bag'
/** The one on top, when a screen lies over another that has it too. */
const targetOf = (p: Pocket): Element | null => [...document.querySelectorAll(`[data-reward-target="${p}"]`)].at(-1) ?? null

const SPARKS = ['#ffe27a', '#ffffff', '#ff9ac8', '#7fe3ff']

/** The pop where a reward is taken: a flash, a ring and sparks thrown out (screens/lively.css). Read before the reward's
 *  slot leaves the page; it stands on its own, so nothing that closes takes it along. */
export function cheer(from: Element, delay = 0): void {
  if (reduced()) return
  const r = from.getBoundingClientRect()
  const at = document.createElement('div')
  at.className = 'cheer'
  at.setAttribute('aria-hidden', 'true')
  at.style.left = `${r.left + r.width / 2}px`
  at.style.top = `${r.top + r.height / 2}px`
  at.style.setProperty('--w', `${delay}ms`)
  for (const name of ['cheer-flash', 'cheer-ring']) at.appendChild(Object.assign(document.createElement('i'), { className: name }))
  for (let i = 0; i < 12; i++) {
    const s = Object.assign(document.createElement('i'), { className: 'cheer-spark' })
    s.style.setProperty('--a', `${i * 30 + (i % 2) * 11}deg`)
    s.style.setProperty('--d', String(46 + ((i * 29) % 34)))
    s.style.setProperty('--c', SPARKS[i % SPARKS.length])
    at.appendChild(s)
  }
  document.body.appendChild(at)
  // counted from the first frame it can be drawn in: claiming recomputes the game before then, which on a long ledger takes
  // longer than the pop lasts (it was gone before it was seen)
  requestAnimationFrame(() => window.setTimeout(() => at.remove(), 900 + delay))
}

export function flyReward(from: Element, label: string, pocket: Pocket, delay = 0): void {
  const target = targetOf(pocket)
  if (!target || reduced()) return
  const a = from.getBoundingClientRect()
  const b = target.getBoundingClientRect()
  const sx = a.left + a.width / 2
  const sy = a.top + a.height / 2
  const tx = b.left + b.width / 2
  const ty = b.top + b.height / 2
  const len = Math.hypot(tx - sx, ty - sy) || 1
  const px = sx - ((tx - sx) / len) * 26
  const py = sy - ((ty - sy) / len) * 26
  const el = document.createElement('div')
  el.className = 'fly-reward'
  el.textContent = label
  el.setAttribute('aria-hidden', 'true')
  document.body.appendChild(el)
  const at = (x: number, y: number, s: number, o = 1): Keyframe => ({ transform: `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s})`, opacity: o })
  const anim = el.animate(
    [
      { ...at(sx, sy, 0.6, 0), offset: 0 },
      { ...at(px, py, 1.25), offset: 0.3, easing: 'cubic-bezier(.7,0,.95,.5)' },
      { ...at(tx, ty, 0.55), offset: 0.92 },
      { ...at(tx, ty, 0.3, 0), offset: 1 },
    ],
    { duration: 760, delay, fill: 'both', easing: 'cubic-bezier(.2,.8,.3,1)' },
  )
  anim.onfinish = () => {
    el.remove()
    target.classList.remove('reward-pulse')
    void (target as HTMLElement).offsetWidth
    target.classList.add('reward-pulse')
    window.setTimeout(() => target.classList.remove('reward-pulse'), 400)
  }
  anim.oncancel = () => el.remove()
}
