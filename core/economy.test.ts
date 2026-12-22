import test from 'node:test'
import assert from 'node:assert/strict'
import { manyOf } from './economy.ts'

test('so many of an item, said the way a person says it', () => {
  for (const [n, id, says] of [[1, 'oran-berry', '1 Oran Berry'], [3, 'oran-berry', '3 Oran Berries'], [2, 'quick-ball', '2 Quick Balls'], [2, 'leftovers', '2 × Leftovers']] as const) assert.equal(manyOf(n, id), says)
})
