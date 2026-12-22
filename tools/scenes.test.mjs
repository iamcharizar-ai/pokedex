// Every painted place at phone sizes: it draws, within a budget a phone can keep, on whole and finite numbers, and no two are the same picture.
import test from 'node:test'
import assert from 'node:assert/strict'
import { PLACE_IDS } from '../core/trips.ts'

const g = { calls: 0, hash: 0, globalAlpha: 1, fillStyle: '', fillRect(...a) { g.calls++; for (const n of a) { if (!Number.isFinite(n) || Math.abs(n) > 4096) throw new Error(`drawn at ${a}`); g.hash = (g.hash * 31 + n) % 2147483647 } assert.match(String(g.fillStyle), /^(#[0-9a-f]{3,8}|rgba?\([\d., ]+\))$/i) }, clearRect() {}, drawImage() { g.calls++ } }
const view = (w, h, dark, warm, pads) => ({ w, h, k: 2, dark, warm, pads, lay: { w, h, horizon: Math.round(h * 0.34), foe: { x: Math.round(w * 0.72), y: Math.round(h * 0.455), rx: 36, ry: 10 }, me: { x: Math.round(w * 0.27), y: Math.round(h * 0.86), rx: 47, ry: 13 } } })

test('every place is painted, inside its budget, at any size and hour', async () => {
  const was = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => g }) }
  try {
    const { sceneryOf } = await import('../src/world/scenes/index.ts'), seen = new Map()
    for (const b of PLACE_IDS) {
      const p = sceneryOf(b)
      if (!p && process.env.PARTLY) continue; assert.ok(p, `${b} is not painted`)
      for (const [w, h] of [[160, 120], [160, 230], [195, 420], [260, 420]]) for (const [dark, warm, pads] of [[0, 0, false], [0.2, 1, true], [1, 0, true]]) {
        g.calls = 0; g.hash = 0; p(g, view(w, h, dark, warm, pads), 0)
        assert.ok(g.calls > 500 && g.calls < 90000, `${b} at ${w} by ${h}: ${g.calls} strokes to build`)
        if (w === 195 && !dark) { assert.ok(!seen.has(g.hash), `${b} is ${seen.get(g.hash)}`); seen.set(g.hash, b) }
        // the still half is kept: what is left each frame is small
        for (const t of [1, 2, 71, 9999]) { g.calls = 0; p(g, view(w, h, dark, warm, pads), t); assert.ok(g.calls < (b === 'meadow' ? 1500 : 1200), `${b}: ${g.calls} strokes a frame`) }
      }
    }
  } finally { if (was === undefined) delete globalThis.document; else globalThis.document = was }
})
