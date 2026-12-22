// Sprites: every picture the game can ask for exists, and one that does not never shows as a broken box.
//   node --test tools/sprites.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { PNG } from 'pngjs'
import { posePath } from '../src/world/poses.ts'
import { SPECIES } from '../core/species.ts'
import { spritePath } from '../core/fold.ts'
import { RETRY_AFTER_MS, SPRITE_PLACEHOLDER, fallbacksFor, recover } from '../src/lib/sprite-fallback.ts'

const ROOT = path.resolve(import.meta.dirname, '../sprites')
const has = (p) => fs.existsSync(path.join(ROOT, p.replace(/^\/sprites\//, '')))


test('both palettes have a rear pixel pose and only Gen 5 cycles can override it', () => {
  const dir = path.resolve(import.meta.dirname, '../public/battle-art')
  const index = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'))
  for (const form of Object.keys(SPECIES)) for (const suffix of ['', '-shiny']) {
    const key = form + suffix
    const [l,t,r,b,mode] = index[key]
    assert.ok(r > l && b > t && fs.existsSync(path.join(dir,key+'.png')), key)
    assert.ok(mode === 0 || mode === 2, 'legacy rendered model: '+key)
    if (mode) assert.ok(fs.existsSync(path.join(ROOT,'back-ani',key+'.gif')), key)
  }
})

test('Mega Charizard cycles have 16 distinct transparent pixel frames with grounded feet', () => {
  for (const [form,back] of [['charizard-megax',true],['charizard-megay',true],['charizard-megay',false]]) {
    for (const shiny of [true,false]) {
      const file = posePath(form,back,shiny)
      const image = PNG.sync.read(fs.readFileSync(path.join(import.meta.dirname,'../public',file)))
      assert.deepEqual([image.width,image.height],[16*96,96])
      const frames = new Set(), feet = new Set()
      for (let i=0; i<16; i++) {
        const bytes=Buffer.concat(Array.from({length:96},(_,y)=>{
          const start=(y*image.width+i*96)*4
          return image.data.subarray(start,start+96*4)
        }))
        for(let j=3;j<bytes.length;j+=4) assert.ok(bytes[j]===0 || bytes[j]===255, 'no antialiasing')
        frames.add(bytes.toString('base64'))
        feet.add(bytes.subarray(84*96*4).toString('base64'))
      }
      assert.equal(frames.size,16,file)
      assert.equal(feet.size,1,file)
    }
  }
  assert.equal(posePath('charizard-megax', false, false), null, 'X already has a supplied front cycle')
})

test('every Mega and Gigantamax view resolves to a supplied cycle or a moving atlas in both palettes', () => {
  const dir = path.resolve(import.meta.dirname,'../public')
  const index = JSON.parse(fs.readFileSync(path.join(dir,'battle-art/index.json'),'utf8'))
  const forms = Object.keys(SPECIES).filter(id=>/-(mega|gmax)/.test(id))
  for (const form of forms) for (const back of [true,false]) for (const shiny of [true,false]) {
    const key = form+(shiny?'-shiny':'')
    const front = spritePath(form,shiny)
    const native = back ? index[key][4]===2 : front.endsWith('.gif') && has(front)
    const file = posePath(form,back,shiny)
    assert.equal(!!file,!native,key)
    if (!file) continue
    const image = PNG.sync.read(fs.readFileSync(path.join(dir,file)))
    assert.deepEqual([image.width,image.height],[1536,96])
    const cells=new Set()
    for(let i=0;i<16;i++){
      const frame=Buffer.concat(Array.from({length:96},(_,y)=>{
        const off=4*(image.width*y+i*96)
        return image.data.subarray(off,off+384)
      }))
      assert.ok(frame.some((n,j)=>j%4===3&&n>0),file)
      cells.add(frame.toString('base64'))
    }
    assert.ok(cells.size>=3,file)
  }
})

test('every species has its picture in the sprites project (a boss can be any of them)', () => {
  const missing = Object.keys(SPECIES).filter((id) => !has(spritePath(id)))
  assert.deepEqual(missing, [])
})

test('the shiny pictures that do not exist are few, and each falls back to a picture that does', () => {
  const missing = Object.keys(SPECIES).filter((id) => !has(spritePath(id, true)))
  assert.ok(missing.length <= 10, `${missing.length} shiny sprites missing: ${missing.join(', ')}`)
  for (const id of missing) assert.ok(fallbacksFor(spritePath(id, true)).some(has), `${id} has nothing to fall back to`)
})

test('a failed sprite tries the ordinary picture, then the still, then a silhouette, once each', () => {
  assert.deepEqual(fallbacksFor('/sprites/ani-shiny/steelix.gif'), ['/sprites/ani/steelix.gif', '/sprites/static/steelix.png', '/sprites/static-shiny/steelix.png'])
  assert.deepEqual(fallbacksFor('/sprites/ani/steelix.gif'), ['/sprites/static/steelix.png'])
  assert.deepEqual(fallbacksFor('https://x.app/sprites/static/steelix.png'), ['https://x.app/sprites/ani/steelix.gif'])
  assert.deepEqual(fallbacksFor('/sprites/items/poke-ball.png'), [])
  const img = { src: '/sprites/ani/steelix.gif', style: {} }
  let state
  const seen = []
  for (let i = 0; i < 5; i++) { state = recover(img, state); if (!state) break; seen.push(img.src) }
  assert.deepEqual(seen, ['/sprites/static/steelix.png', SPRITE_PLACEHOLDER])
  assert.equal(recover(img, state), null, 'the silhouette is the end of it: no loop')
})

test('an item or type picture that fails is hidden, not left broken', () => {
  const img = { src: '/sprites/items/poke-ball.png', style: {} }
  assert.equal(recover(img, undefined), null)
  assert.equal(img.style.visibility, 'hidden')
})

test('an element given a new picture after a failure starts again from it', () => {
  const img = { src: '/sprites/ani/onix.gif', style: {} }
  let state = recover(img, undefined)
  img.src = '/sprites/ani/dratini.gif' // the page now shows another Pokemon
  state = recover(img, state)
  assert.equal(img.src, '/sprites/static/dratini.png')
})

test('a stand-in is temporary: the real picture is asked for again, later each time, then left alone', () => {
  assert.ok(RETRY_AFTER_MS.length >= 3)
  assert.ok(RETRY_AFTER_MS.every((ms, i) => i === 0 || ms > RETRY_AFTER_MS[i - 1]))
  assert.ok(RETRY_AFTER_MS[0] <= 30_000, 'the first retry comes quickly: a deploy replacing the host takes seconds')
})
