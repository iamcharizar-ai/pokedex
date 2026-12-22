// What this device remembers about a game (news already told, who went out last, a battle half way) belongs to one adventure. Its keys carry the
// adventure's id, so nothing from one is ever taken for another's; the first adventure keeps the plain keys it always had. What is about the device
// (sound, how the Dex is sorted, the outbox) is not kept here.
import { FIRST } from '../../core/adventure.ts'
let id = FIRST
export const setMine = (x: string): void => { id = x }
export const mine = (key: string): string => (id === FIRST ? key : `${key}@${id}`)
