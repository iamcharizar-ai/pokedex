// The Today scene as a pixel diorama (src/screens/stage.ts).
//   node --test tools/stage.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILT, THEME_PLACE, biomeOf, layoutFor, lightAt, litFilter, paintBack, paintFront, rng } from '../src/screens/stage.ts'

/** A canvas stand-in that keeps every rectangle drawn. */
function recorder() {
  const rects = []
  return { rects, fillStyle: '', globalAlpha: 1, fillRect(x, y, w, h) { rects.push([x, y, w, h, this.fillStyle, this.globalAlpha]) }, clearRect() {} }
}
const state = (o = {}) => ({ lay: layoutFor(179, 195), minutes: 720, score: 90, theme: '', biome: 'meadow', seed: 'porygon', partnerTc: '#ee8130', aura: null, t: 0, ...o })

test('the place follows the wild Pokemon\'s type; Normal gives way to a second type', () => {
  assert.equal(biomeOf('Grass'), 'meadow')
  assert.equal(biomeOf('Water', 'Poison'), 'shore')
  assert.equal(biomeOf('Normal', 'Flying'), 'cliff')
  assert.equal(biomeOf('Normal'), 'meadow')
  assert.equal(biomeOf('Steel', 'Flying'), 'steel')
  assert.equal(biomeOf('Nonsense'), 'meadow')
  assert.ok(BUILT.includes('meadow'))
})

test('the pads stand on the ground, the wild one farther and smaller, both inside the stage', () => {
  for (const [w, h] of [[179, 195], [198, 127], [240, 130], [160, 100]]) {
    const l = layoutFor(w, h)
    assert.ok(l.horizon > 0 && l.horizon < h)
    for (const sp of [l.foe, l.me]) { assert.ok(sp.y > l.horizon && sp.y + sp.ry + 3 <= h, `${w}x${h}: a pad falls off the stage`); assert.ok(sp.x - sp.rx >= 0 && sp.x + sp.rx <= w) }
    assert.ok(l.foe.y < l.me.y && l.foe.rx < l.me.rx)
  }
})

test('the light on the Pokemon is bounded, and changes by the minute with no jump', () => {
  let prev = lightAt(0)
  for (let m = 1; m < 1440; m++) {
    const l = lightAt(m)
    for (const k of ['b', 's', 'warm']) { assert.ok(l[k] >= 0 && l[k] <= 1, `${k} at ${m}`); assert.ok(Math.abs(l[k] - prev[k]) < 0.05, `${k} jumps at ${m}`) }
    prev = l
  }
  assert.ok(lightAt(720).b > lightAt(1380).b, 'noon is brighter than midnight')
  assert.ok(lightAt(1380, 0).b > lightAt(1380, 1).b, 'gloom dims')
  assert.match(litFilter(lightAt(720)), /^brightness\([\d.]+\) saturate\([\d.]+\) sepia\([\d.]+\)$/)
})

test('every pixel of the place is a whole pixel inside the stage, at every hour, in every weather and scene', () => {
  for (const minutes of [0, 300, 400, 510, 720, 1110, 1170, 1290, 1380]) for (const score of [null, 95, 82, 65, 45, 20]) for (const theme of ['', 'theme-beach', 'theme-cave', 'theme-night']) for (const aura of [null, 'gmax']) for (const t of [0, 37]) {
    const s = state({ minutes, score, theme, aura, t })
    for (const paint of [paintBack, paintFront]) {
      const g = recorder()
      paint(g, s)
      for (const [x, y, w, h] of g.rects) {
        assert.ok([x, y, w, h].every(Number.isInteger), `${paint.name} drew a fraction at ${minutes} (${x},${y},${w},${h})`)
        assert.ok(w > 0 && h > 0 && x < s.lay.w + 20 && y < s.lay.h && x + w > -40 && y + h > -2, `${paint.name} drew off the stage: ${x},${y},${w},${h}`)
      }
    }
  }
})

test('the same Pokemon gets the same place every time; another gets another', () => {
  const draw = (seed) => { const g = recorder(); paintBack(g, state({ seed })); return JSON.stringify(g.rects) }
  assert.equal(draw('porygon'), draw('porygon'))
  assert.notEqual(draw('porygon'), draw('skarmory'))
  const a = rng('x'), b = rng('x')
  for (let i = 0; i < 5; i++) assert.equal(a(), b())
})

test('the partner\'s type tints its own pad, not the wild one\'s', () => {
  const pads = (tc) => { const g = recorder(); paintBack(g, state({ partnerTc: tc })); return g.rects.map((r) => r[4]) }
  const fire = new Set(pads('#ee8130')), water = new Set(pads('#6390f0'))
  assert.notDeepEqual([...fire].sort(), [...water].sort())
})

test('every place is drawn in whole pixels inside the stage, by day and by night, in every weather', () => {
  for (const biome of BUILT) for (const minutes of [0, 420, 720, 1170, 1380]) for (const score of [null, 95, 45, 20]) for (const aura of [null, 'gmax']) for (const t of [0, 37]) for (const lay of [layoutFor(179, 195), layoutFor(198, 127)]) {
    const s = state({ biome, minutes, score, aura, t, lay })
    for (const paint of [paintBack, paintFront]) {
      const g = recorder()
      paint(g, s)
      for (const [x, y, w, h, c, a] of g.rects) {
        assert.ok([x, y, w, h].every(Number.isInteger), `${biome} ${paint.name} drew a fraction at ${minutes}: ${x},${y},${w},${h}`)
        assert.ok(w > 0 && h > 0 && y < lay.h + 4 && y + h > -12 && x < lay.w + 30 && x + w > -50, `${biome} ${paint.name} drew far off the stage: ${x},${y},${w},${h}`)
        assert.ok(typeof c === 'string' && c.length > 3 && a >= 0 && a <= 1, `${biome}: a bad colour or alpha`)
      }
    }
  }
})

test('each place looks like itself: two places never draw the same picture', () => {
  const pic = (biome) => { const g = recorder(); paintBack(g, state({ biome })); return JSON.stringify(g.rects) }
  const seen = new Map()
  // the cave is a scene you buy (its look comes with the theme), not a type's place
  for (const b of BUILT.filter((b) => b !== 'cave')) { const p = pic(b); assert.ok(!seen.has(p), `${b} draws the same as ${seen.get(p)}`); seen.set(p, b) }
})

test('a bought scene is its own place whoever the wild Pokemon is, and follows the clock; the ordinary scene takes the foe\'s', () => {
  const pics = (o) => { const g = recorder(); paintBack(g, state(o)); const b = JSON.stringify(g.rects); const f = recorder(); paintFront(f, state(o)); return b + JSON.stringify(f.rects) }
  const shore = pics({ biome: 'shore', theme: '' , minutes: 720 })
  for (const biome of ['meadow', 'volcano', 'snow', 'steel', 'ruins']) assert.equal(pics({ biome, theme: 'theme-beach', minutes: 720 }), shore, `a Beach over a ${biome} is still the shore`)
  assert.equal(THEME_PLACE['theme-beach'], 'shore')
  // the starry night is a meadow, whoever the foe is
  const meadow = pics({ biome: 'meadow', theme: '', minutes: 1380 })
  for (const biome of ['volcano', 'snow', 'shore']) assert.equal(pics({ biome, theme: 'theme-night', minutes: 1380 }), meadow, `a starry night over a ${biome} is still the meadow`)
  // ... and both follow the hour: dawn, noon and midnight are three different pictures
  for (const theme of ['theme-beach', 'theme-night']) {
    const at = (minutes) => pics({ biome: 'meadow', theme, minutes })
    assert.ok(new Set([at(330), at(720), at(0)]).size === 3, `${theme} does not change with the hour`)
  }
  // the cave has no sky: the hour does not change it
  assert.equal(pics({ theme: 'theme-cave', minutes: 0 }), pics({ theme: 'theme-cave', minutes: 720 }))
})

// Cap work per frame so an overflowing seeded random number fails fast.
test('journey scenes stay within a finite drawing budget at phone sizes', async () => {
  const { meadow } = await import('../src/world/Meadow.ts')
  const { stadium, lineupHall } = await import('../src/world/Stadium.ts')
  const { stormDen, stormBattle } = await import('../src/world/Rift.ts')
  const { gate } = await import('../src/world/Pass.ts')
  const { paintGarden, paintNursery } = await import('../src/world/homes.ts')
  const { paintIsle, HALL_AT } = await import('../src/world/isle.ts')
  const halls = Object.fromEntries(Object.keys(HALL_AT).map((key,i)=>[key,{best:i,open:i!==1,trophy:i%2?'silver':'gold',waiting:i===3}]))
  const { lakeside } = await import('../src/world/Lakeside.ts')
  let calls = 0
  const g = {
    fillRect(...args) {
      if (++calls > 50000) throw new Error('drawing budget exceeded')
      assert.ok(args.every(x=>Number.isFinite(x)&&Math.abs(x)<2048))
    },
    drawImage(){calls++}
  }
  const prev=globalThis.document
  try {
    globalThis.document={createElement:()=>({getContext:()=>g})}
    for(const draw of [meadow(),stadium('Water'),lakeside,lineupHall('Dark'),stormDen,stormBattle,
      (g,v,t)=>gate(g,v.w,v.h,t), (g,v,t)=>paintIsle(g,t,v.dark,halls),
      (g,v,t)=>paintGarden(g,v.w,v.h,t,v.dark,true,false), (g,v,t)=>paintNursery(g,v.w,v.h,t,v.dark)]){
      for(const [w,h] of [[160,130],[195,385],[260,420]]) for(const dark of [0,1]){
        const v={w,h,dark,k:2,lay:{horizon:Math.round(h*.35),me:{x:45,y:h*.86,rx:40,ry:11},foe:{x:120,y:h*.45,rx:32,ry:9}}}
        for(const t of [0,1,10000]){
          calls=0
          draw(g,v,t)
          assert.ok(calls>10)
        }
      }
    }
  }finally{if(prev===undefined)delete globalThis.document;else globalThis.document=prev}
})
