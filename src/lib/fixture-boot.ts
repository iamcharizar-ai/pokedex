// Loaded before anything else (it is the first import in main.tsx).
//
// When the page is opened with ?fixture=<name>, this keeps the fixture apart
// from the real game on this device: everything the app remembers locally
// (which news it has told, the device id, the sound setting) is read and
// written under a `fx.<name>.` prefix instead of its real key. So looking at a
// fixture never marks real news as told, and closing it leaves no trace.
//
// The ledger itself is switched off in lib/store.ts, so nothing is fetched or sent.
import { fixture, freshFixture, type Fixture } from './fixtures.ts'
import type { LedgerEvent } from '../linked/arbor-model.ts'

const params = typeof location === 'undefined' ? new URLSearchParams() : new URLSearchParams(location.search)
/** The fixture this page was opened with, or null for the real game. */
/** What has been done on ?fixture=fresh, day after day: a fixture's own memory, cleared with it. */
const PLAYED = 'fx.fresh.played'
// read here before the prefix below is in place, and written after it: the same key both times
const session = (): Storage | null => { try { return typeof sessionStorage === 'undefined' ? null : sessionStorage } catch { return null } }
const played = (): LedgerEvent[] => { try { const v = JSON.parse(session()?.getItem(PLAYED) ?? '[]'); return Array.isArray(v) ? v : [] } catch { return [] } }
if (params.get('fixture') === 'fresh' && params.has('again')) { session()?.removeItem(PLAYED); for (const k of typeof localStorage === 'undefined' ? [] : Object.keys(localStorage)) if (k.startsWith('fx.fresh.')) localStorage.removeItem(k) }
export const keepPlayed = (e: LedgerEvent): void => { if (FIXTURE?.name === 'fresh') try { const s = session(), had = JSON.parse(s?.getItem('played') ?? '[]') as LedgerEvent[]; s?.setItem('played', JSON.stringify([...had, e])) } catch { /* gone on the next load */ } }
export const FIXTURE: Fixture | null = params.get('fixture') === 'fresh' ? freshFixture(Number(params.get('day') ?? 1), params.get('starter') ?? 'charmander', played()) : fixture(params.get('fixture'), params.get('band'), params.get('shelve'), params.get('cardio'), params.get('journey'))

/** What the app keeps per device about what it has already told. */
const TOLD = ['pokedex.seen.v1', 'pokedex.toasted.v1', 'pokedex.opened.v1', 'pokedex.hatched.v1', 'pokedex.hatchopened.v1']

if (FIXTURE && typeof Storage !== 'undefined') {
  const prefix = `fx.${FIXTURE.name}.`
  const { getItem, setItem, removeItem } = Storage.prototype
  Storage.prototype.getItem = function (key: string) { return getItem.call(this, prefix + key) }
  Storage.prototype.setItem = function (key: string, value: string) { setItem.call(this, prefix + key, value) }
  Storage.prototype.removeItem = function (key: string) { removeItem.call(this, prefix + key) }
  // Without &news a fixture opens quietly, like a first run (which tells nothing: history is not news),
  // so a screen can be looked at or photographed with no window over it.
  // With &news everything recent is told again on every load: the record is emptied, not removed,
  // because a missing record is what the app takes for a first run.
  if (FIXTURE.name !== 'fresh') for (const key of TOLD) { if (params.has('news')) localStorage.setItem(key, '[]'); else localStorage.removeItem(key) }
}
