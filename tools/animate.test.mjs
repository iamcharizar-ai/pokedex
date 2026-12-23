// Every Pokemon moves, from the front and from behind, and what is drawn here is really there to be shipped.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { SPECIES } from '../core/species.ts'
import { spritePath } from '../core/fold.ts'
import { posePath } from '../src/world/poses.ts'
const rigs = fs.readdirSync('tools/animate/rigs').map((f) => f.slice(0, -5)), frames = (f) => { const b = fs.readFileSync(f); let n = 0; for (let i = 0; i < b.length - 8; i++) if (b[i] === 0x21 && b[i + 1] === 0xf9 && b[i + 2] === 4) n++; return n }
test('every form has a moving picture from the front, in both colours', () => {
  const still = Object.keys(SPECIES).flatMap((id) => [false, true].map((s) => '.' + spritePath(id, s))).filter((f) => !f.endsWith('.gif') || !fs.existsSync(f))
  assert.deepEqual(still, [])
})
test('every form has a moving picture from behind', () => {
  const t = JSON.parse(fs.readFileSync('public/battle-art/index.json', 'utf8')), bad = []
  for (const id of Object.keys(SPECIES)) for (const s of ['', '-shiny']) { const v = t[id + s]; if (!v) { bad.push(id + s + ' none'); continue } if (posePath(id, true, Boolean(s))) continue; if (v[4] !== 2 || !fs.existsSync(`sprites/back-ani/${id}${s}.gif`)) bad.push(id + s) }
  assert.deepEqual(bad, [])
})
test('each rig is sound: whole beats, joints and eyes on the sprite, and a loop of more than a few pictures', () => {
  for (const id of rigs) {
    assert.ok(SPECIES[id], id); const r = JSON.parse(fs.readFileSync(`tools/animate/rigs/${id}.json`, 'utf8')), on = ([x, y]) => x >= -14 && y >= -14 && x < 110 && y < 110
    for (const p of r.parts ?? []) { assert.ok(Number.isInteger(p.beat ?? 2), `${id} ${p.n}: a beat that is not whole would jump where the loop closes`); assert.ok(on(p.at) && p.poly.length > 2 && p.poly.every(on), `${id} ${p.n}`) }
    for (const [a, b, c, d] of r.eyes ?? []) assert.ok(a <= c && b <= d && c - a < 30 && d - b < 30, `${id} eyes`)
    assert.ok(frames(`sprites/ani/${id}.gif`) > 12, id)
  }
})
