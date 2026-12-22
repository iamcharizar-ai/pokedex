// Evolution's timing.   node --test tools/dexbook.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
// Evolve.tsx holds JSX, which node cannot load, so its table of times is read out of it and worked through here
const src = fs.readFileSync(path.join(import.meta.dirname, '../src/world/Evolve.tsx'), 'utf8')
const [, w, tr, op, sh] = src.match(/const WHITE = ([\d.]+), TRADE = ([\d.]+), OPEN = ([\d.]+), SHOWN = ([\d.]+)/).map(Number)
test('the outline never changes over more than four times a second, and the new one is what is left', () => {
  const [, gap0, least, by] = src.match(/gap = ([\d.]+); while[^}]*Math\.max\(([\d.]+), gap \* ([\d.]+)\)/).map(Number)
  const at = []; let t = tr, gap = gap0; while (t < op - 0.3) { at.push(t); t += gap; gap = Math.max(least, gap * by) }
  assert.ok(at.length >= 6)
  at.slice(1).forEach((x, i) => assert.ok(x - at[i] >= 0.2499, `${x - at[i]}`))
  assert.ok(w < tr && op < sh)
})
