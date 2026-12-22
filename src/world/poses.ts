import { cycles } from './cycles.ts'

/** The generated manifest covers only poses missing from the Gen 5 cycles. */
const keyOf = (form: string, back: boolean, shiny: boolean) => form + (back ? '-back' : '') + (shiny ? '-shiny' : '')
export function posePath(form: string, back: boolean, shiny: boolean): string | null {
  const key = keyOf(form, back, shiny)
  return Object.hasOwn(cycles, key) ? '/poses/' + key + '.png' : null
}
export const cycleMs = (form: string, back: boolean, shiny: boolean): number => cycles[keyOf(form, back, shiny)]
