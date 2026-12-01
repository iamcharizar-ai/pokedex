// The finish behind a reveal (CARD-VISUALS-PLAN.md, phase 2): it opens outward from the middle as the thing is shown, with one
// sweep of shine, and keeps moving while you look. A Pokemon also gets its rarity written on it, in the lab's slanted tags.
import { SPECIES } from '../../core/species.ts'
import { typeColor } from '../screens/types.ts'
import { revealFinish, tagsFor, type Finish, type RevealTier, type Traits } from './finish.ts'
import { HoloCanvas } from './Holo.tsx'

export interface Lit { finish: Finish | null; tags: string[] }

/** What a reveal is lit with: from the Pokemon it shows, if it shows one, else from how big the moment is. */
export function litFor(tier: RevealTier, pokemon?: { form: string; shiny?: boolean; mega?: boolean }): Lit {
  const rec = pokemon ? SPECIES[pokemon.form] : undefined
  if (!pokemon || !rec) return { finish: revealFinish(tier), tags: [] }
  // a Mega or other form carries no rarity of its own: its line's counts
  const traits: Traits = { type: rec.t, rarity: rec.r ?? SPECIES[rec.b ?? '']?.r ?? 'C', shiny: pokemon.shiny, mega: pokemon.mega }
  return { finish: revealFinish(tier, traits, typeColor(rec.t)), tags: tagsFor(traits) }
}

/** Lies behind whatever is revealed. `card`: a card-shaped panel behind the object, not the whole stage. */
export function Burst({ finish, card }: { finish: Finish; card?: boolean }) {
  return <span className={`holo-burst ${card ? 'card' : ''}`} aria-hidden><HoloCanvas spec={{ finish, hero: true }} /></span>
}

export function Tags({ tags }: { tags: string[] }) {
  if (!tags.length) return null
  return <span className="holo-tags">{tags.map((t, i) => <b key={t} className={i ? 'light' : ''}>{t}</b>)}</span>
}
