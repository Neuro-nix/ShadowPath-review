import test from 'node:test'
import assert from 'node:assert/strict'
import { startCave, reduce, remaining, type Game } from '../src/tide/game.ts'
import { validRegion, type RegionAction } from '../src/tide/region.ts'
import type { ForestAction } from '../src/tide/forest.ts'

type Cmd<T> = T extends RegionAction ? Omit<T, 'type' | 'rev'> : never
function act(g: Game, a: Cmd<RegionAction>) {
  return reduce(g, { ...a, type: 'region', rev: g.region?.rev ?? 0 })
}
const forest = (g: Game, d: ForestAction['do']) => reduce(g, { type:'forest', rev:g.forest?.rev ?? 0, do:d, roll:.5 })
function unlocked() {
  const g = startCave(new Date(2026, 11, 16, 12).getTime())
  Object.assign(g.prologue!, { scene: 'world', legs:true, walked:600, found:['stream'], position:'exit' })
  Object.assign(g.steps, { spent:600, bank:4000 })
  const home = (['start','stump','follow','track','approach','listen','rise','map'] as const).reduce(forest, g)
  assert.ok(home.forest?.open)
  assert.equal(home.forest?.clasp, undefined)
  return home
}
function bank(g: Game, n: number) { return { ...g, steps:{...g.steps, bank:n} } }
function win(g: Game) {
  assert.ok(g.region?.battle)
  for (let i=0; i<40 && g.region?.battle?.result==='ongoing'; i++) g=act(g,{do:'turn',move:'auto'})
  assert.equal(g.region?.battle?.result, 'win')
  assert.ok(validRegion(JSON.parse(JSON.stringify(g.region))))
  return act(g,{do:'resolve'})
}
for (const order of [['backwater','terrace'],['terrace','backwater']] as const) test('Regional path '+order.join(' before '), () => {
  let g=unlocked()
  assert.equal(act(g,{do:'enter',id:'watch'}),g)
  for (const id of order) {
    g=act(bank(g,3000),{do:'enter',id})
    g=win(act(g,{do:'advance'}))
    g=act(g,{do:'advance'})
    assert.equal(g.steps.bank,0)
    g=act(g,{do:'home'})
  }
  assert.equal(g.region?.companion,true)
  assert.equal(g.evolution.shards.free,0)
  g=act(bank(g,4000),{do:'enter',id:'watch'})
  g=act(act(g,{do:'advance'}),{do:'advance'})
  const lossStart=g
  for(let i=0;i<24&&g.region?.battle?.result==='ongoing';i++)g=act(g,{do:'turn',move:'cover'})
  if(g.region?.battle?.result==='win') assert.equal(g.evolution.shards.free,0)
  g=win(lossStart)
  assert.equal(g.evolution.shards.free,1)
  assert.equal(g.forest?.clasp,undefined)
  assert.equal(act(g,{do:'exit'}),g)
  assert.equal(act(g,{do:'resolve'}),g)
  g=act(g,{do:'evolve'})
  assert.equal(g.evolution.stage,'shadowborn')
  assert.equal(g.evolution.shards.free,0)
  g=act(g,{do:'exit'})
  assert.equal(g.region?.outside,true)
  assert.equal(g.steps.spent,14600)
  g=act(bank(g,4000),{do:'enter',id:'watch'})
  g=act(act(g,{do:'advance'}),{do:'advance'})
  assert.equal(g.region?.battle,undefined)
  assert.equal(g.evolution.shards.found,1)
})
test('Region resumes with shared step credit from an older save', () => {
  let g=act(unlocked(),{do:'enter',id:'backwater'})
  g=act(g,{do:'advance'})
  assert.equal(remaining(g),1400)
  g=reduce(g,{type:'walk',amount:450})
  assert.equal(remaining(g),950)
  g=JSON.parse(JSON.stringify(g))
  assert.ok(validRegion(g.region!))
  g=reduce(g,{type:'walk',amount:950})
  assert.equal(remaining(g),0)
  assert.equal(g.region?.battle?.id,'backwater')
  assert.equal(g.steps.bank,0)
})
function atWatch() {
  let g=unlocked()
  g=act(g,{do:'tactic',tactic:'guarded'})
  assert.equal(g.region?.tactic,'guarded')
  for(const id of ['backwater','terrace'] as const){
    g=act(bank(g,3000),{do:'enter',id})
    g=act(g,{do:'advance'})
    assert.equal(g.region?.battle?.tactic,'guarded')
    g=act(act(win(g),{do:'advance'}),{do:'home'})
  }
  g=act(bank(g,4000),{do:'enter',id:'watch'})
  g=act(act(g,{do:'advance'}),{do:'advance'})
  assert.equal(g.region?.battle?.id,'watchman')
  return g
}
test('Prepared tactic reaches battle and loss preserves clues without granting the shard', () => {
  let g=atWatch()
  const steps={...g.steps}
  // No preparation, take every flash, waste each opening behind the rubble.
  for(let i=0;i<16&&g.region?.battle?.result==='ongoing';i++)
    g=act(g,{do:'turn',move:i%3===2?'cover':'attack'})
  assert.equal(g.region?.battle?.result,'loss')
  g=act(g,{do:'resolve'})
  assert.deepEqual(g.steps,steps)
  assert.equal(g.region?.trip,undefined)
  assert.ok(g.region?.trail&&g.region?.overlook)
  assert.equal(g.evolution.shards.found,0)
})
test('Prepared counter survives reload, saves steps and wins before manual evolution', () => {
  let g=atWatch()
  const steps={...g.steps}
  const ready=JSON.parse(JSON.stringify(act(g,{do:'turn',move:'cover'})))
  assert.ok(validRegion(ready.region))
  const safe=act(ready,{do:'turn',move:'cover'})
  assert.equal(safe.region?.battle?.heroHp,20)
  g=act(ready,{do:'turn',move:'attack'})
  assert.equal(g.region?.battle?.heroHp,16)
  assert.equal(g.region?.battle?.enemyHp,17)
  assert.equal(act(g,{do:'turn',move:'attack'}).region?.battle?.enemyHp,6)
  // The old loss sequence is now a valid offensive strategy.
  for(let i=2;i<16&&g.region?.battle?.result==='ongoing';i++)
    g=act(g,{do:'turn',move:i%3===1?'attack':'cover'})
  assert.equal(g.region?.battle?.result,'win')
  assert.equal(g.evolution.shards.free,0)
  g=act(g,{do:'resolve'})
  assert.deepEqual(g.steps,steps)
  assert.equal(g.evolution.shards.free,1)
  assert.equal(act(g,{do:'resolve'}),g)
  assert.equal(act(g,{do:'evolve'}).evolution.shards.free,0)
})
