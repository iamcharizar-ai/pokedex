// The camp and the party at every phone size: nothing you came to see stands behind something else.   node --test tools/layout.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { boxOf, campLayout, GROW, meets, partyLayout, PLATE, spriteScale } from '../src/world/layout.ts'

const sizes = []
for (let w = 320; w <= 430; w += 5) for (const screen of [568, 600, 640, 667, 700, 740, 780, 812, 844, 896, 932]) sizes.push([w, screen - 78, screen])
/** a box round something `r` wide standing on (x, y), `t` tall, with `b` of label under it */
const spot = (p, r, t, b = 0) => ({ l: p.x - r, r: p.x + r, t: p.y - t, b: p.y + b })

test('camp: the wild one, its name, the partner, its words and the egg are clear of each other on every phone', () => {
  for (const [w, h, screen] of sizes) {
    const c = campLayout(w, h), at = `${w}x${screen}`
    const partner = boxOf(c.partner), wild = boxOf(c.wild), egg = spot(c.egg, 30, 48, 24)
    // the bubble hangs over the partner's head, wherever that is: every height it can be at
    // and it must be read with the egg in sight: the partner is at least a third of its size tall, so the words end above that
    assert.ok(egg.t + 48 > c.partner.y - c.partner.size / 3, `words over the egg at ${at}`)
    const words = { l: c.bubble.l, r: c.bubble.l + c.bubble.w, t: 0, b: h }
    assert.ok(!meets(partner, wild), `partner on the wild one at ${at}`)
    assert.ok(!meets(partner, c.tag), `partner on its name at ${at}`)
    assert.ok(!meets(partner, egg), `partner on the egg at ${at}: ${JSON.stringify([partner, egg])}`)
    assert.ok(!meets(words, wild) && !meets(words, c.tag), `words over the wild one at ${at}`)
    assert.ok(c.bubble.w >= 150, `words squeezed to ${c.bubble.w} at ${at}`)
    for (const b of [partner, wild, egg, c.tag]) assert.ok(b.l >= 0 && b.r <= w, `off the side at ${at}: ${JSON.stringify(b)}`)
    assert.ok(partner.b <= c.deck && c.tag.t >= 100, `under the buttons or the sign at ${at}`)
    assert.ok(c.wild.y / h > c.horizon && c.partner.y / h > c.horizon, `standing on the sky at ${at}`)
    assert.ok(c.partner.size >= 90, `the partner is ${c.partner.size} at ${at}`)
    assert.ok(!meets(spot(c.post, 26, 52, 26), wild), `the sign on the wild one at ${at}`)
    // the others rest where there is room, and nowhere else
    if (h >= 740) assert.equal(c.mates.length, 2, `room for both at ${at}`)
    for (const m of c.mates.map(boxOf)) { assert.ok(m.l >= 0 && m.r <= w, `a teammate off the side at ${at}`); for (const [what, b] of [['partner', partner], ['wild one', wild], ['egg', egg], ['sign', spot(c.post, 26, 52, 30)]]) assert.ok(!meets(m, b), `a teammate on the ${what} at ${at}: ${JSON.stringify([m, b])}`) }
  }
})

test('party: no head reaches the names of the row behind, and no two of a row touch', () => {
  for (let w = 320; w <= 520; w += 5) {
    const { stands, h, horizon } = partyLayout(w), b = stands.map(boxOf)
    const plate = (i) => ({ l: stands[i].x - 46, r: stands[i].x + 46, t: stands[i].y, b: stands[i].y + PLATE })
    for (const back of [3, 4, 5]) for (const front of [0, 1, 2]) {
      assert.ok(!meets(b[front], plate(back)), `${front} on the name of ${back} at ${w}`)
      assert.ok(!meets(b[front], b[back]), `${front} on ${back} at ${w}`)
    }
    for (const row of [[3, 4], [4, 5], [1, 0], [0, 2]]) assert.ok(b[row[0]].r <= b[row[1]].l + 3, `${row} touch at ${w}`)
    for (const x of b) assert.ok(x.l >= 0 && x.r <= w && x.t >= 50 && x.b <= h, `out of the scene at ${w}`)
    assert.ok(stands.every((s) => s.y / h > horizon))
  }
})

test('a sprite is drawn in whole real pixels, near the size asked for and never past it by more than a fifth', () => {
  for (const dpr of [1, 1.5, 2, 2.625, 3, 3.5]) for (let own = 20; own <= 160; own += 7) for (const size of [48, 74, 92, 132, 172, 208]) {
    const k = spriteScale(own, size, dpr)
    assert.ok(Math.abs(k * dpr - Math.round(k * dpr)) < 1e-6)
    if (k * dpr > 1.01) assert.ok(own * k <= size * GROW + 1e-6, `${own} at ${size}`)
    if (dpr >= 2 && own * 5 >= size && size >= own / dpr) assert.ok(own * k >= size * 0.6, `${own} at ${size} x${dpr} came out ${own * k}`)
  }
})
