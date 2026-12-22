// Small news that does not deserve a window: a level, a Pokemon that got away.
// They slide in at the top for a few seconds and go. Said once per device (the
// first run says nothing: history is not news), and never blocking.
import { mine as own } from './lib/mine.ts'
import { itemName } from '../core/economy.ts'
import { useEffect, useRef, useState } from 'react'
import { motionConfig } from './lib/fx.ts'
import { levelUp, toast } from './lib/motion.js'
import { play } from './lib/sfx.ts'
import { ItemIcon } from './Item.tsx'
import { useBusy } from './screens/overlay.ts'
import { onNote } from './lib/toast.ts'
import { newsKey } from '../core/events.ts'
import { markTold } from './lib/store.ts'
import { nameOf, type Game, type Moment } from '../core/fold.ts'

const KEY = 'pokedex.toasted.v1'
const SHOWN_MS = 4200
/** How long news waits for a window that opens at the same moment to ask for the screen first. */
const SETTLE_MS = 400

const keyOf = (m: Moment): string => `${m.day}|${m.kind}|${m.kind === 'boss' ? m.what : 'level' in m ? m.level : ''}|${'form' in m ? m.form : ''}`
/** Levels that get a banner: every fifth, except where an evolution or graduation already has its own moment (25, 30, 50). */
export const bigLevel = (level: number): boolean => level % 5 === 0 && ![25, 30, 50].includes(level)

const textOf = (m: Moment): { title: string; line: string; big?: boolean } | null =>
  m.kind === 'level' ? { title: `Level ${m.level}`, line: `${nameOf(m.form)} grew.`, ...(bigLevel(m.level) ? { big: true } : {}) }
    : m.kind === 'flee' ? { title: 'It got away', line: `The wild ${nameOf(m.form)} left.` }
      : m.kind === 'boss' && m.what === 'left' ? { title: 'The boss left', line: `${nameOf(m.form)} is gone. Another comes on Monday.` }
      : m.kind === 'pickup' ? { title: 'Pickup!', line: `${nameOf(m.form)} found ${/^[AEIOU]/i.test(itemName(m.item)) ? 'an' : 'a'} ${itemName(m.item)}.` }
      : m.kind === 'endure' ? { title: m.how === 'endure' ? 'Endured!' : 'Held on', line: `The empty day cost nothing (${m.how === 'endure' ? 'your bond' : m.how === 'sash' ? 'the Focus Sash' : 'the Guard Spec'}).` }
      : m.kind === 'fossil' ? { title: 'Back to life', line: `The Lab revived ${nameOf(m.form)}. It is in My Pokemon.`, big: true }
      : null

function load(): Set<string> | null {
  try {
    const raw = localStorage.getItem(own(KEY))
    return raw ? new Set(JSON.parse(raw) as string[]) : null
  } catch {
    return null
  }
}

/** `urgent`: a note answering what you just did (lib/toast.ts), shown at once, over a sheet too. */
type Item = { key: string; title: string; line: string; big?: boolean; bad?: boolean; urgent?: boolean }

/** Without a game (the ?kit page) it shows notes only. */
export function Toasts({ game, today = '', toldKeys = new Set<string>(), wait = false }: { game?: Game; today?: string; toldKeys?: Set<string>; /** something is being read that is not in the line for the screen: the morning report */ wait?: boolean }) {
  const [rail, setRail] = useState<Item[]>([])
  // news that arrives while a window is open waits for it to close, then plays: never on top of it
  const [held, setHeld] = useState<Item[]>([])
  const busy = useBusy() || wait
  const seen = useRef<Set<string> | null | undefined>(undefined)
  useEffect(() => {
    if (!game) return
    if (seen.current === undefined) seen.current = load()
    const mine = game.moments.filter((m) => m.day === today && textOf(m))
    const known = seen.current
    // one Life OS has already told is not told again here, and what is told here is recorded for it (core/events.ts)
    const fresh = known ? mine.filter((m) => !known.has(keyOf(m)) && !toldKeys.has(newsKey(m))) : []
    const all = new Set([...(known ?? []), ...mine.map(keyOf)])
    seen.current = all
    try { localStorage.setItem(own(KEY), JSON.stringify([...all].filter((k) => k.startsWith(today)))) } catch { /* the worst case is a repeated toast */ }
    if (!fresh.length) return
    markTold(fresh.map(newsKey))
    setHeld((h) => [...h, ...fresh.map((m) => ({ key: keyOf(m), ...textOf(m)! }))])
  }, [game?.moments.length, today])
  useEffect(() => {
    if (busy || !held.length) return
    // a moment's grace: on opening the app the news window asks for the screen in the same breath, and goes first
    const wait = window.setTimeout(() => {
      const added = held
      setHeld([])
      setRail((r) => [...r, ...added])
      // not cleared on re-run: each toast leaves on its own clock
      window.setTimeout(() => setRail((r) => r.filter((x) => !added.some((a) => a.key === x.key))), SHOWN_MS)
    }, SETTLE_MS)
    return () => window.clearTimeout(wait)
  }, [busy, held])
  // notes (lib/toast.ts): at once, and a newer one replaces the last
  const n = useRef(0)
  useEffect(() => onNote(({ text, bad }) => {
    const item: Item = { key: `note${n.current++}`, title: '', line: text, bad, urgent: true }
    setRail((r) => [...r.filter((x) => !x.urgent), item])
    window.setTimeout(() => setRail((r) => r.filter((x) => x.key !== item.key)), SHOWN_MS)
  }), [])
  const shown = busy ? rail.filter((t) => t.urgent) : rail
  if (!shown.length) return null
  return (
    <div className="toast-rail" role="status" aria-live="polite">
      {shown.map((t) => t.big ? <Banner key={t.key} title={t.title} line={t.line} /> : <div key={t.key} className={`toast ${t.bad ? 'bad' : ''}`} ref={(el) => { if (el && !el.dataset.on && !motionConfig.reduced) { el.dataset.on = '1'; void toast(el, { hold: SHOWN_MS - 1000 }) } }}>{t.title && <b>{t.title}</b>} {t.line}</div>)}
    </div>
  )
}

/** A level worth a banner: the title drops in with a squash, the star pops 0.1 → 1.48 → 0.7 → 1.09, the word follows. */
function Banner({ title, line }: { title: string; line: string }) {
  const t = useRef<HTMLElement>(null), i = useRef<HTMLSpanElement>(null), b = useRef<HTMLElement>(null)
  useEffect(() => {
    play('level')
    if (!motionConfig.reduced) void levelUp({ title: t.current, icon: i.current, button: b.current })
  }, [])
  return (
    <div className="levelbanner">
      <span ref={i} className="lb-star"><ItemIcon id="star-piece" size={48} /></span>
      <span className="lb-txt"><b ref={t} className="k-type">{title}</b><small>{line}</small></span>
      <b ref={b} className="lb-ok k-type">Nice</b>
    </div>
  )
}
