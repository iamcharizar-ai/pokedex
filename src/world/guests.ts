// Finding somebody for the picnic among everyone you have: by a name, a kind or a type, in the order you ask for. Pure.
import { nameOf, type Game, type Mon } from '../../core/fold.ts'
import { SPECIES } from '../../core/species.ts'
import { heartsOf } from './care.ts'
export type Sort = 'near' | 'new' | 'shy'
export const SORTS: [Sort, string][] = [['near', 'Closest'], ['new', 'Newest'], ['shy', 'Least known']]
export function search(all: readonly Mon[], words: string, sort: Sort, g: Pick<Game, 'partner'>): Mon[] {
  const q = words.trim().toLowerCase(), out = q ? all.filter((m) => [m.nick ?? '', nameOf(m.form), SPECIES[m.form]?.t ?? '', SPECIES[m.form]?.t2 ?? ''].some((x) => x.toLowerCase().includes(q))) : [...all]
  // the partner stands first unless something else was asked for
  if (sort === 'near') return out.sort((a, b) => Number(b.uid === g.partner.uid) - Number(a.uid === g.partner.uid) || heartsOf(b) - heartsOf(a) || (a.uid < b.uid ? -1 : 1))
  if (sort === 'new') return out.sort((a, b) => (a.from < b.from ? 1 : a.from > b.from ? -1 : a.uid < b.uid ? -1 : 1))
  return out.sort((a, b) => heartsOf(a) - heartsOf(b) || (a.uid < b.uid ? -1 : 1))
}
