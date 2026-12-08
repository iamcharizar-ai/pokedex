// A hatch is owed an opening until the player has opened it here: Life OS saying so in a toast does not count.
//   node --test tools/hatch.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { HATCH_OWED_DAYS, owedHatches } from '../src/lib/hatch.ts'

const hatch = (day, form) => ({ kind: 'hatch', day, uid: `${form}.${day}`, form, egg: 'rare-egg' })

test('a hatch not opened on this device is owed, whoever told it', () => {
  const tangela = hatch('2026-12-04', 'tangela')
  assert.deepEqual(owedHatches([tangela], new Set(), '2026-12-08'), [tangela])
})

test('an opened hatch is not owed again', () => {
  const tangela = hatch('2026-12-04', 'tangela')
  assert.deepEqual(owedHatches([tangela], new Set([tangela.uid]), '2026-12-08'), [])
})

test('an old hatch nobody opened is history, not news', () => {
  const old = hatch('2026-11-23', 'rhyhorn')
  assert.equal(HATCH_OWED_DAYS, 7)
  assert.deepEqual(owedHatches([old], new Set(), '2026-12-08'), [])
  assert.deepEqual(owedHatches([old], new Set(), '2026-11-30'), [old], 'seven days on it is still owed')
})
