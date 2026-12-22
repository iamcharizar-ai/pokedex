// The garden, the egg and the hatch: how they stand for what was logged.   node --test tools/homes.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { gardenStage } from '../src/world/plants.ts'
import { STAGE_WORD } from '../src/world/homes.ts'
test('water today ripens the garden; a dry day only waits, and nothing ever dies', () => {
  assert.equal(gardenStage([], true), 5); assert.equal(gardenStage([false, false], true), 5)
  assert.equal(gardenStage([], false), 1); assert.equal(gardenStage(Array(30).fill(false), false), 1)
  let last = 0; for (let n = 0; n <= 6; n++) { const s = gardenStage([...Array(6 - n).fill(false), ...Array(n).fill(true)], false); assert.ok(s >= last && s < 5); last = s }
  assert.equal(STAGE_WORD.length, 6)
})
