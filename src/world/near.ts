// The camp's side of far.ts: each screen by its name, fetched together the first time any is wanted, or a moment after the camp is drawn.
import { lazy, type ComponentType } from 'react'
import { orNewer } from '../lib/later.ts'

type Far = typeof import('./far.ts')
const far = orNewer(() => import('./far.ts'))
const one = <K extends keyof Far>(k: K): Far[K] => lazy(async () => ({ default: (await far())[k] as ComponentType<unknown> })) as unknown as Far[K]
export const Battle = one('Battle'), Arena = one('Arena'), MonProfile = one('MonProfile'), HatchShow = one('HatchShow'), Raid = one('Raid'), Room = one('Room'), Town = one('Town'), Trail = one('Trail')
export const fetchFar = (): void => { void far().catch(() => { /* asked for again when it is opened */ }) }
