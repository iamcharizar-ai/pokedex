// Who you are, wherever you are drawn. The pictures stand with their feet on the last of eighty rows, in public/trainers/you/.
import type { Game } from '../../core/fold.ts'
import { YOU } from '../../core/room.ts'

export const youOf = (g: Pick<Game, 'room'>): string => g.room?.you ?? YOU
export const youPath = (id: string): string => `/trainers/you/${id}.png`
/** The picture to stand for you: use this wherever a trainer is you. */
export const youArt = (g: Pick<Game, 'room'>): string => youPath(youOf(g))
const NAMES: Record<string, string> = { hero: 'The warlord', heroine: 'The warlord', red: 'Red', 'red-gen7': 'Red, grown up' }
/** What each is called: the name before the dash. */
export const youName = (id: string): string => NAMES[id] ?? NAMES[id.split('-')[0]] ?? id.split('-')[0].replace(/^./, (c) => c.toUpperCase())
/** The middle of each face, in the picture's own pixels. */
const FACE: Record<string, [number, number]> = {
  red: [41, 20], leaf: [40, 34], ethan: [38, 25], lyra: [39, 27], brendan: [42, 22], may: [39, 25], lucas: [44, 26], dawn: [41, 28], nate: [40, 23], rosa: [40, 26], calem: [40, 16],
  serena: [39, 21], victor: [42, 20], gloria: [44, 17], hilbert: [41, 21], hilda: [39, 22], elio: [40, 25], selene: [41, 26], 'florian-s': [41, 26], 'juliana-s': [39, 26], 'ethan-pokeathlon': [25, 31], 'lyra-pokeathlon': [40, 28],
  'victor-dojo': [42, 20], 'gloria-dojo': [41, 15], 'lucas-contest': [43, 25], 'dawn-contest': [38, 25], 'victor-tundra': [41, 23], 'gloria-tundra': [40, 24], urbain: [42, 21], taunie: [42, 23], 'florian-festival': [45, 25], 'juliana-festival': [42, 25], 'victor-league': [41, 23],
  'gloria-league': [40, 24], 'red-gen7': [39, 16], kris: [37, 28], 'hero-conquest': [44, 20], 'heroine-conquest': [36, 21], 'nate-pokestar': [41, 19], 'rosa-pokestar2': [40, 24], rei: [46, 16], akari: [40, 17], chase: [43, 27], elaine: [29, 33],
}
export const faceOf = (id: string): [number, number] => FACE[id] ?? FACE.red
/** Where to put the picture, `size` pixels wide, so its face is in the middle of a round `box` across. */
export const faceAt = (id: string, size: number, box: number): { left: number; top: number } => { const [x, y] = FACE[id] ?? FACE.red, k = size / 80; return { left: Math.round(box / 2 - x * k), top: Math.round(box / 2 - (y - 1) * k) } }
