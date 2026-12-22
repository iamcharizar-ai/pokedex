// What Arbor and Woodshed's own evidence adds up to (their core/deeds.ts), for the journal and the shelf. Worked out when it is looked at; nothing is stored,
// and nothing here pays: the work was paid for as work.
import type { FactsInput } from '../../core/facts.ts'
import { deedsOf as arborDeeds, type Deed } from '../linked/arbor-deeds.ts'
import { ARBOR_GOALS, ARBOR_SKILLS } from '../linked/arbor-skills.ts'
import { COLLECTIONS, ITEMS, STAGES } from '../linked/woodshed/course.ts'
import { deedsOf as shedDeeds } from '../linked/woodshed/deeds.ts'
export type { Deed }
/** The ones worth a line in the journal, oldest first. */
export const deedsFrom = (i: Pick<FactsInput, 'arbor' | 'shed'> | null): Deed[] => (!i ? [] : [...(i.arbor ? arborDeeds(ARBOR_SKILLS, ARBOR_GOALS, i.arbor as never) : []), ...(i.shed ? shedDeeds(ITEMS, STAGES, COLLECTIONS, i.shed as never) : [])].filter((d) => d.size >= 2).sort((a, b) => (a.day < b.day ? -1 : 1)))
