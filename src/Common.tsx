// The few small things the world of the journey and the screens from before it both use. Kept apart so that opening one does not fetch the other.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ITEMS } from '../core/economy.ts'
import type { Game, Mon } from '../core/fold.ts'
import { LEAGUES } from '../core/gyms.ts'
import { FREE_PLACE, sceneItem } from '../core/places.ts'
import { SPECIES } from '../core/species.ts'
import { badgeWon } from './lib/art.ts'

export const TAG_NAME: Record<string, string> = { code: 'Code', fitness: 'Gym', guitar: 'Guitar', arbor: 'Arbor', sleep: 'Sleep', routine: 'Routine', balanced: 'Balance', health: 'Health tracker' }

export const plural = (n: number, one: string, many = one + 's') => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`

/** Badges won so far, across every league. */
export const badgesWon = (game: Game): number =>
  LEAGUES.reduce((n, l, i) => n + l.gyms.filter((_, s) => badgeWon(game.league, i, s)).length, 0)

export type Tone = '' | 'blue' | 'green' | 'gold' | 'dark' | 'red' | 'purple'
/** A section of a tab: a heading on the page (a coloured mark, the title, a note on the right) and its content under it.
    No frame: the content stands on the page, and only the things you press look like objects. */
export function Win({ title, aside, tone = '', fold, children }: { title: string; aside?: ReactNode; tone?: Tone; fold?: boolean; children: ReactNode }) {
  // `fold`: shut until tapped, for a store that grows (the Bag, My Pokemon) so the tab around it stays short
  if (fold) {
    return (
      <details className="sec drawer" data-tone={tone || 'dark'}>
        <summary className="sec-h"><i className="sec-mark" aria-hidden /><h2>{title}</h2>{aside !== undefined && <span className="sec-aside">{aside}</span>}<i className="chev" aria-hidden /></summary>
        <div className="sec-b">{children}</div>
      </details>
    )
  }
  return (
    <section className="sec" data-tone={tone || 'dark'}>
      <header className="sec-h"><i className="sec-mark" aria-hidden /><h2>{title}</h2>{aside !== undefined && <span className="sec-aside">{aside}</span>}</header>
      <div className="sec-b">{children}</div>
    </section>
  )
}

export const regionOf = (id: string): number => SPECIES[SPECIES[id].b ?? '']?.g ?? SPECIES[id].g ?? 0

/** A gym badge: the sprite itself, nothing behind it. One that is not won yet is its dark outline; a region with no sprite yet is an empty numbered place. */
export function GymBadge({ art, on, title, n, size = 48 }: { art: string | null; on: boolean; title: string; n: number; size?: number }) {
  return art
    ? <img src={art} alt={title} title={title} width={size} height={size} className={`gymbadge pix ${on ? '' : 'off'}`} draggable={false} />
    : <span className={`badgeslot ${on ? 'on' : ''}`} title={title} style={{ width: size, height: size }}>{n}</span>
}

/** A number that counts to its new value instead of jumping. */
export function Count({ value }: { value: number }) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    const start = from.current, t0 = performance.now()
    if (start === value || matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(value); from.current = value; return }
    let raf = 0
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 600)
      const v = Math.round(start + (value - start) * (1 - Math.pow(1 - k, 3)))
      setShown(v)
      if (k < 1) raf = requestAnimationFrame(step)
      else from.current = value
    }
    raf = requestAnimationFrame(step)
    // a hidden tab draws no frames: land on the number anyway
    const land = setTimeout(() => { setShown(value); from.current = value }, 800)
    return () => { cancelAnimationFrame(raf); clearTimeout(land); from.current = value }
  }, [value])
  return <>{shown.toLocaleString('en-IN')}</>
}

/** A forged Mega Stone lies in the Bag as a thing of its own: `megastone:<Mega form>`, like a badge (it is not in `game.inv`). */
export const STONE = 'megastone:'

/** The rotating scene (no scene locked) lies in the Bag too, as the first of the Scenes: it is what "Let it rotate" goes back to. */
export const SCENE_DEFAULT = 'scene:default'
/** The Meadow's scene is always yours: it is not in `inv`, but it lies in the Scenes (once scenes are on) and can be locked like any other. */
export const SCENE_MEADOW = sceneItem(FREE_PLACE)

/**
 * Every Mega Stone forged so far, by Mega form, with the Pokemon each is registered to. A stone is kept for good: it is read from the
 * Pokemon that hold it (the ledger's forge events), so it is in the Bag from the moment it is forged and cannot be spent or lost.
 * Two Pokemon of one species that each forged the same stone give two of it.
 */
export function forgedStones(game: Game): Record<string, Mon[]> {
  const seen = new Set<string>()
  const out: Record<string, Mon[]> = {}
  for (const m of [game.partner, ...game.queue, ...game.graduates]) {
    if (seen.has(m.uid)) continue
    seen.add(m.uid)
    for (const f of m.megas ?? []) (out[f] ??= []).push(m)
  }
  return out
}
/** The stones in the order the Pokedex numbers them (X before Y). */
export const stoneOrder = (stones: Record<string, Mon[]>): string[] =>
  Object.keys(stones).sort((a, b) => (SPECIES[a.replace(/-mega[xy]?$/, '')]?.d ?? 9999) - (SPECIES[b.replace(/-mega[xy]?$/, '')]?.d ?? 9999) || a.localeCompare(b))

/** Version 22 (8): the three perks on the Trainer's hearts. The level road shows them coming (Road.tsx); once earned they lie in the Bag
 *  as keepsakes (Play.tsx). Their pictures are not those of anything you can hold, so one is never taken for an item. */
export const PERKS22: { name: string; icon: string; at: number; text: string }[] = [
  { name: 'Pickup', icon: 'itemfinder', at: 10, text: 'On a day with a pillar your partner may find something: coins, a berry, a ball, a Rare Candy, a stone or a fossil.' },
  { name: 'Endure', icon: 'ring-target', at: 100, text: 'One empty day in seven costs nothing.' },
  { name: 'Close bond', icon: 'oaks-letter', at: 300, text: '+10% XP every day.' },
]

/** A Trainer perk once earned lies in the Bag as a keepsake: `perk:<hearts>`, like a badge (it is not in `game.inv`: it cannot be used or spent). */
export const PERK = 'perk:'
export const keepsakePerks = (game: Game): string[] => (game.v22 ? PERKS22.filter((p) => game.trainer.hearts >= p.at).map((p) => PERK + p.at) : [])
export const perkOf = (id: string | null) => PERKS22.find((p) => PERK + p.at === id)

/** What the Bag holds, thing by thing (badges, Mega Stones and perks too), for what is new in it. A thing on the partner counts: taking it off is not finding it. */
export function bagCounts(game: Game): Record<string, number> {
  const out: Record<string, number> = {}
  for (const id of Object.keys(game.inv)) if ((game.inv[id] ?? 0) > 0 && ITEMS[id]) out[id] = game.inv[id]
  const h = game.partner.held
  if (h && ITEMS[h]) out[h] = (out[h] ?? 0) + 1
  LEAGUES.forEach((l, li) => l.gyms.forEach((_, gi) => { if (badgeWon(game.league, li, gi)) out[`badge:${li}:${gi}`] = 1 }))
  const stones = forgedStones(game)
  for (const f of Object.keys(stones)) out[STONE + f] = stones[f].length
  for (const id of keepsakePerks(game)) out[id] = 1
  return out
}
