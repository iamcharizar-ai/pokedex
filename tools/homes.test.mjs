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
test('a break cannot undo growth when watered days roll off the weekly display', () => {
  for (const history of [[true], [true, false, true], [true, true, true]]) {
    const later = [...history, ...Array(30).fill(false)]
    assert.equal(gardenStage(later, false), gardenStage(history, false))
    assert.ok(gardenStage(later, false) < 5, 'a past log does not grant a harvest today')
    assert.equal(gardenStage(later, true), 5)
  }
})
test('anybody can be found for the picnic, however many there are', async () => {
  const { search } = await import('../src/world/guests.ts')
  const all = Array.from({ length: 300 }, (_, i) => ({ uid: `u${String(i).padStart(3, '0')}`, form: ['pidgey', 'gastly', 'onix'][i % 3], from: `2026-1${i % 3}-01`, together: i, ...(i === 287 ? { nick: 'Biscuit' } : {}) })), g = { partner: all[5] }
  assert.deepEqual(search(all, 'bisc', 'near', g).map((m) => m.uid), ['u287']); assert.equal(search(all, 'ghost', 'near', g).length, 100); assert.equal(search(all, '', 'near', g)[0].uid, 'u005'); assert.equal(search(all, '', 'shy', g)[0].uid, 'u000'); assert.equal(search(all, 'nobody', 'new', g).length, 0)
  for (const s of ['near', 'new', 'shy']) assert.equal(search(all, '', s, g).length, 300)
})
