// What waits to be collected, and taking it: shared by the old sheet (Claim.tsx) and the cloth at the camp (world/Collect.tsx), so both write the same rows.
import { useRef, useState } from 'react'
import { itemName, type Option } from '../../core/economy.ts'
import { CLAIM_AUTO } from '../../core/rules.ts'
import type { Held } from '../../core/fold.ts'
import { cheer, flyReward, type Pocket } from './fly.ts'
import { play } from './sfx.ts'
import { useItem } from './store.ts'

export interface Part { pocket: Pocket; n: number; item?: string }
export const partsOf = (h: Held | Option): Part[] => [
  ...(h.coins > 0 ? [{ pocket: 'coins' as const, n: h.coins }] : []),
  ...(h.gems > 0 ? [{ pocket: 'gems' as const, n: h.gems }] : []),
  ...h.items.map(([item, n]) => ({ pocket: 'bag' as const, n, item })),
]
/** 1,234 · 12.3k: a count short enough for a slot's corner. */
export const short = (n: number): string => (n < 1000 ? String(n) : n < 10000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : `${Math.floor(n / 1000)}k`)
export const daysLeft = (h: Held, today: string): number => Math.max(0, CLAIM_AUTO - Math.round((Date.parse(today + 'T12:00:00Z') - Date.parse(h.day + 'T12:00:00Z')) / 86400000))
/** Identical rewards (same title, same pay) lie together. */
export function heapsOf(plain: readonly Held[]): Held[][] {
  const out = new Map<string, Held[]>()
  for (const h of plain) { const sig = `${h.title}|${JSON.stringify(partsOf(h))}`; out.set(sig, [...(out.get(sig) ?? []), h]) }
  return [...out.values()]
}
export const sumOf = (plain: readonly Held[]): { coins: number; gems: number; items: number } => plain.flatMap(partsOf).reduce((t, q) => { t[q.pocket === 'bag' ? 'items' : q.pocket] += q.n; return t }, { coins: 0, gems: 0, items: 0 })

const word = (p: Part): string => (p.item ? `+${p.n} ${itemName(p.item)}` : `+${p.n}`)
/** Taking things: `ref` for the picture each lies as, so that what is taken leaves from there; `said` is for whoever listens instead of looking. */
export function useClaims() {
  const refs = useRef(new Map<string, HTMLElement>()), [said, setSaid] = useState('')
  return {
    said,
    ref: (all: readonly Held[]) => (el: HTMLElement | null) => { for (const h of all) { if (el) refs.current.set(h.key, el); else refs.current.delete(h.key) } },
    /** One side of a choice: its pay flies from the button pressed. */
    choose: (h: Held, i: 0 | 1, el: HTMLElement) => {
      cheer(el)
      partsOf(h.choice![i]).forEach((p, j) => flyReward(el, word(p), p.pocket, j * 90))
      play('collect'); setSaid(`Chose ${h.choice![i].name}`); useItem(String(i), '', 'claim', h.key)
    },
    claim: (list: readonly Held[]) => {
      // they leave as soon as the game updates, so read where they are first
      list.forEach((h, i) => { const el = refs.current.get(h.key), parts = partsOf(h); if (el) parts.forEach((p, j) => flyReward(el, word(p), p.pocket, (i * parts.length + j) * 90)) })
      // each pops once, in step with its sound, and a chain climbs: each a step higher than the last
      ;[...new Set(list.map((h) => refs.current.get(h.key)))].forEach((el, i) => { if (el) cheer(el, i * 110) })
      list.forEach((_, i) => window.setTimeout(() => play('collect', i * 2), i * 110))
      setSaid(`Collected ${list.map((h) => h.title).join(', ')}`)
      for (const h of list) useItem('', '', 'claim', h.key)
    },
  }
}
