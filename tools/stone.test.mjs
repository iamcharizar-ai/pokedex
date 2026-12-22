// The three facets of a Mega Stone.   node --test tools/stone.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { ART, centreOf, drawnOrb, facetAt, facetPixels, inside, SIDE, stonePixels } from '../src/world/forge/stone.ts'

const art = drawnOrb('#ff8844', '#4466cc'), want = ['#ff0000', '#00ff00', '#0000ff']
const size = (f) => facetPixels(art, f).length, all = [0, 1, 2].reduce((n, f) => n + size(f), 0)

test('three facets, about equal, and every pixel of the stone in exactly one', () => {
  let n = 0
  for (let y = 0; y < ART; y++) for (let x = 0; x < ART; x++) if (inside(art, x, y)) { n++; assert.ok([0, 1, 2].includes(facetAt(x, y))) }
  assert.equal(all, n)
  for (const f of [0, 1, 2]) assert.ok(size(f) > n * 0.27 && size(f) < n * 0.4, `facet ${f}: ${size(f)} of ${n}`)
})
test('they lie as the altar’s wells do: top, bottom right, bottom left', () => {
  const [t, r, l] = [0, 1, 2].map((f) => centreOf(art, f))
  assert.ok(t[1] < 5 && r[0] > 8 && r[1] > 8 && l[0] < 6 && l[1] > 8, JSON.stringify([t, r, l]))
})
test('each facet set shows more of the finished stone; all three show all of it, and forged it is exactly the picture', () => {
  const shows = (set, whole) => { const px = stonePixels(art, { set, want, whole }); return px.filter(({ c }) => art.some((a) => a[3] > 60 && a[0] === c[0] && a[1] === c[1] && a[2] === c[2])).length }
  const steps = [[null, null, null], ['#ff0000', null, null], ['#ff0000', '#00ff00', null], ['#ff0000', '#00ff00', '#0000ff']].map((s) => shows(s))
  assert.equal(steps[0], 0)
  for (let i = 1; i < 4; i++) assert.ok(steps[i] > steps[i - 1] + all * 0.15, steps.join(' '))
  assert.equal(shows([null, null, null], true), all)
  for (const set of [[null, null, null], ['#ff0000', null, '#0000ff']]) for (const p of stonePixels(art, { set, want })) assert.ok(p.x >= 0 && p.y >= 0 && p.x < SIDE && p.y < SIDE)
})
