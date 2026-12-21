import test from 'node:test'
import assert from 'node:assert/strict'
import { chargeOf, technique, chosen, weeklyMoves } from './techniques.ts'
import { foldGame } from './fold.ts'
import { addDays, type HabitFact, type DayFacts } from './facts.ts'

const day = '2026-12-21'
const task = (tag:HabitFact['tag'],frac=1):HabitFact => ({id:tag,tag,frac,done:frac>=1,pillar:true,worth:100})
const facts = (...moves:string[]):DayFacts => ({
  day,habits:[task('code'),task('guitar',0)],
  uses:moves.map(to=>({day,what:'technique',item:'',uid:'',to}))
})
const fold = (...moves:string[])=>foldGame([facts(...moves)],{instant:true})

test('a discipline charges once, partial practice counts, sleep stays independent',()=>{
  assert.equal(chargeOf({day,habits:[task('code'),task('code'),task('arbor',.2),task('guitar',.3),task('fitness',.4),task('sleep')]}),3)
  assert.equal(chargeOf({day,habits:[task('fitness')],marks:{workouts:1} as DayFacts['marks']}),1)
})
test('first valid action wins even when two devices replay a choice',()=>{
  assert.deepEqual(fold('invalid','focus','rush','focus'),fold('focus'))
  assert.deepEqual(fold('invalid'),fold())
  assert.equal(chosen({...facts('focus'),day:'2026-01-01'}),undefined)
})
test('each move changes the intended daily result',()=>{
  const base=fold()
  assert.equal(base.moveCharge,1)
  assert.equal(fold('focus').moveCharge,1)
  assert.equal(fold('focus').today.xp,base.today.xp+25)
  assert.equal(fold('pursuit').wild?.hp,Math.max(0,base.wild!.hp-6))
  assert.equal(fold('rush').league.hp,base.league.hp-60)
  assert.equal(fold('rush').today.xp,base.today.xp)
})
test('chain bonus caps at 50 percent and resets for a gap or repeat',()=>{
  const first={day,technique:technique(day,2,'focus')}
  const second={day:'2026-12-22',technique:technique('2026-12-22',2,'rush',first)}
  assert.equal(second.technique.amount,150)
  const third={day:'2026-12-23',technique:technique('2026-12-23',2,'pursuit',second)}
  assert.equal(third.technique.amount,18)
  assert.equal(technique('2026-12-24',2,'focus',third).amount,75)
  assert.equal(technique('2026-12-24',2,'pursuit',third).chain,1)
  assert.equal(technique('2026-12-25',2,'focus',third).chain,1)
})
test('the three moves pay one regular shard per week even with repeats, then reset on Monday',()=>{
  const run = (moves:string[])=>moves.map((move,i)=>{
    const date=addDays(day,i)
    return {...facts(move),day:date,uses:facts(move).uses!.map(u=>({...u,day:date}))}
  })
  const days = run(['pursuit','rush','focus','rush','pursuit','focus','focus','rush'])
  const withReward=foldGame(days,{instant:true})
  const noReward=foldGame(run(days.map(()=> 'focus')),{instant:true})
  const {shard} = weeklyMoves([],day)
  assert.equal(withReward.inv[shard]??0,(noReward.inv[shard]??0)+1)
  assert.deepEqual([...weeklyMoves(withReward.days,days[7].day).moves],['rush'])
  days[1].habits=[]; days[3].habits=[]
  assert.equal(foldGame(days,{instant:true}).inv[shard]??0,noReward.inv[shard]??0)
})

test('a correction removes the bonus and chain while keeping the daily selection',()=>{
  const f=facts('focus','rush')
  f.habits=[task('code',0)]
  const corrected=foldGame([f]).today
  assert.equal(corrected.technique?.amount,0)
  assert.equal(technique('2026-12-22',1,'rush',corrected).chain,1)
  f.habits.push(task('arbor',.3),task('guitar'))
  assert.equal(foldGame([f]).today.technique?.amount,50)
})

