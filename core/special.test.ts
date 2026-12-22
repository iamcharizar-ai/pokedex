import test from 'node:test'
import assert from 'node:assert/strict'
import { foldGame } from './fold.ts'
import { addDays,type DayFacts } from './facts.ts'
import { LEGEND_DEEDS, LEGEND_KEYS, ITEMS, legendFor } from './economy.ts'
import { maxChoices, routes, summonForm } from './special.ts'
import { SPECIES } from './species.ts'

const date='2026-12-21'
const make=(i:number):DayFacts=>({
  day:addDays(date,i),habits:(['code','guitar','routine'] as const).map(tag=>({
    id:tag,tag,pillar:tag!=='routine',worth:tag==='routine'?5:100,frac:1,done:true,
  })), uses:[],
})
const act=(d:DayFacts,what:string,to:string,uid='',item='')=>d.uses!.push({day:d.day,item,uid,what,to})
const run=(facts:DayFacts[])=>foldGame(facts,{instant:true})

test('water and food unlock one independent reward each even with repeated ledger actions',()=>{
  const d=make(0)
  const base=run([d])
  const uid=base.partner.uid
  act(d,'harvest','master-ball')
  act(d,'harvest','grepa-berry')
  act(d,'harvest','kelpsy-berry')
  act(d,'picnic','','missing')
  act(d,'picnic','',uid)
  act(d,'picnic','',uid)
  assert.deepEqual(run([d]),base)
  d.body={waterMl:250,foodLogged:1}
  const game=run([d])
  assert.equal(game.today.garden?.berry,'grepa-berry')
  assert.equal(game.inv['grepa-berry'],(base.inv['grepa-berry']??0)+1)
  assert.equal(game.partner.fed,(base.partner.fed??0)+2)
  assert.equal(game.today.xp,base.today.xp)
  d.body={waterMl:2000,foodLogged:0}
  const corrected=run([d])
  assert.deepEqual(corrected.inv,game.inv)
  assert.equal(corrected.partner.fed,base.partner.fed)
  d.body={waterMl:0,foodLogged:1}
  assert.equal(run([d]).today.garden?.berry,undefined)
  assert.equal(run([d]).today.garden?.picnic?.hearts,2)
  assert.equal(run([d,make(1)]).today.garden,undefined)
})

test('all Legend keys have a route and only matching forms can be called',()=>{
  for(const [key,entry] of Object.entries(LEGEND_KEYS)) {
    assert.ok(routes[key] || LEGEND_DEEDS[key],key)
    assert.equal(summonForm(key,17),legendFor(key,17))
    assert.equal(summonForm(key,17,'mewtwo-megax'),null)
    for(const form of entry.forms) assert.equal(summonForm(key,17,form),form)
  }
})
test('all supported Gigantamax forms have a signature, both Max choices have a real reward',()=>{
  for(const [id,s] of Object.entries(SPECIES)) {
    const moves=maxChoices(id)
    if(s.gm) assert.match(moves[0].name,/^G-Max /,id)
    for(const move of moves) assert.ok(ITEMS[move.item] && move.count>0)
  }
  assert.equal(maxChoices('charizard')[0].name,'G-Max Wildfire')
  assert.equal(maxChoices('persian')[0].name,'Max Strike')
})
test('a Max reward checks the partner, tier and choice and pays once',()=>{
  const day=make(0)
  const original=run([day])
  const uid=original.partner.uid
  act(day,'maxcast','Max Guard','other')
  act(day,'maxcast','G-Max Wildfire',uid)
  assert.deepEqual(run([day]),original)
  act(day,'maxcast','Max Flare',uid)
  act(day,'maxcast','Max Guard',uid)
  const chosen=run([day])
  assert.equal(chosen.today.maxPrize?.name,'Max Flare')
  assert.equal(chosen.wallet.coins,original.wallet.coins+90)
  assert.equal(chosen.inv['great-ball'],(original.inv['great-ball']??0)+3)
  day.habits[2].done=false; day.habits[2].frac=0
  assert.equal(run([day]).today.maxPrize,undefined)
})
test('exhibitions require the Symbol and all moves, allow one key each week, revert on correction',()=>{
  const days=Array.from({length:11},(_,i)=>make(i))
  const move=(i:number,m:string)=>act(days[i],'technique',m)
  move(0,'focus');move(1,'rush');move(2,'pursuit')
  act(days[2],'exhibition','clear-bell')
  move(7,'focus');move(8,'rush')
  act(days[8],'exhibition','clear-bell')
  move(9,'pursuit')
  act(days[9],'exhibition','red-chain')
  act(days[9],'exhibition','clear-bell')
  act(days[10],'exhibition','clear-bell')
  const game=run(days)
  assert.deepEqual(game.days.flatMap(d=>d.frontierKey?[d.day]:[]),[days[9].day])
  assert.equal(game.inv['clear-bell'],1)
  assert.ok(!game.inv['red-chain'])
  days[8].uses=[]
  assert.ok(!run(days).inv['clear-bell'])
})
test('the exhibition prize enters Collect and a chosen call consumes it exactly once',()=>{
  const days=Array.from({length:10},(_,i)=>make(i))
  for(const [i,move] of ['focus','rush','pursuit'].entries()) act(days[i+7],'technique',move)
  act(days[9],'exhibition','clear-bell')
  const held=foldGame(days).held.find(h=>h.key.startsWith('exhibition:'))
  assert.deepEqual(held?.items,[['clear-bell',1]])
  act(days[9],'summon','lugia','','clear-bell')
  assert.equal(run(days).inv['clear-bell'],1)
  act(days[9],'summon','suicune','','clear-bell')
  const summoned=run(days)
  assert.equal(summoned.wish.chosen,'suicune')
  assert.equal(summoned.inv['clear-bell'],0)
})

