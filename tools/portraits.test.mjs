// Every leader, and everyone met on the road, has a face.   node --test tools/portraits.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { LEAGUES, lineup } from '../core/gyms.ts'
import { ARENA_IDS, brainOf } from '../core/arena.ts'
import { leadsOf, PLACE_IDS } from '../core/trips.ts'
import { leaderArt } from '../src/lib/art.ts'
const root = path.resolve(import.meta.dirname, '..'), file = (p) => path.join(root, p.startsWith('/sprites/') ? p.slice(1) : `public${p}`)
test('every leader of every league has a portrait of their own', () => {
  const road = new Set(fs.readdirSync(path.join(root, 'public/trainers')).filter((f) => f.endsWith('.png') && !['cissy', 'danny', 'rudy', 'luana', 'drake'].includes(f.replace('.png', ''))).map((f) => createHash('md5').update(fs.readFileSync(path.join(root, 'public/trainers', f))).digest('hex')))
  for (const l of LEAGUES) for (const t of lineup(l)) {
    const p = file(leaderArt(t))
    assert.ok(fs.existsSync(p) && fs.statSync(p).size > 200, `${l.name}: ${t.name} (${p})`)
    assert.ok(!road.has(createHash('md5').update(fs.readFileSync(p)).digest('hex')), `${t.name} wears the face of someone from the road`)
  }
})
test('trainers on the road and the Frontier Brains have one too', () => {
  const seen = new Set()
  for (const b of PLACE_IDS) for (let n = 0; n < 60; n++) { const t = leadsOf(b, n, { regions: 9, badges: 0, own: () => false, best: 20 })[2].trainer; if (t) seen.add(t.art) }
  for (const a of seen) assert.ok(fs.existsSync(file(`/trainers/${a}.png`)), a)
  for (const id of ARENA_IDS) assert.ok(fs.existsSync(file(`/battle-art/brain-${brainOf(id).toLowerCase()}.png`)), id)
})
