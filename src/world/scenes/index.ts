// Every place, painted by hand, by its name in the rules. One that is missing is drawn by the older scene (screens/stage.ts).
import type { Biome } from '../../../core/places.ts'
import { meadow } from '../Meadow.ts'
import { canyon } from './canyon.ts'
import { cave } from './cave.ts'
import { cliff } from './cliff.ts'
import { flowers } from './flowers.ts'
import type { Painter } from './kit.ts'
import { marsh } from './marsh.ts'
import { pass } from './pass.ts'
import { plain } from './plain.ts'
import { ruins } from './ruins.ts'
import { shore } from './shore.ts'
import { snow } from './snow.ts'
import { steel } from './steel.ts'
import { volcano } from './volcano.ts'

const PAINTED: Record<Biome, Painter | undefined> = { meadow: meadow(), flowers, shore, plain, marsh, canyon, cliff, steel, ruins, cave, snow, volcano, pass }
export const sceneryOf = (b: Biome): Painter | undefined => PAINTED[b]
