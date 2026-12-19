import test from 'node:test'
import assert from 'node:assert/strict'
import { createCombat, combatTurn, intent, autoChoice, validCombat, skillReady } from '../src/tide/regionCombat.ts'

test('battle snapshots serialize, manual attack/cover and opponent patterns are distinct', () => {
  const b = createCombat('backwater')
  assert.ok(validCombat(JSON.parse(JSON.stringify(b))))
  assert.equal(intent(b).title,'Сжимается перед рывком')
  const attack = combatTurn(b,'attack')
  assert.equal(attack.heroHp, 13)
  assert.equal(attack.enemyHp, 17)
  const cover = combatTurn(b,'cover')
  assert.equal(cover.heroHp, 20)
  assert.equal(cover.enemyHp, 22)
  assert.equal(cover.shield,0)
  assert.equal(b.round,0)
  assert.notEqual(intent(createCombat('terrace')).title,intent(b).title)
})
test('watchman raises sword, can be covered, then becomes vulnerable', () => {
  let b=createCombat('watchman')
  assert.equal(intent(b).kind,'windup')
  b=combatTurn(b,'attack')
  assert.equal(intent(b).damage,10)
  const risk=combatTurn(b,'attack')
  assert.equal(risk.heroHp,10)
  const cover=combatTurn(b,'cover')
  assert.equal(cover.heroHp,20)
  assert.equal(intent(cover).kind,'recover')
  assert.equal(cover.enemyHp-combatTurn(cover,'attack').enemyHp,10)
})
test('Kremen autonomously shields and contributes damage',()=>{
  let b=createCombat('watchman',true)
  b=combatTurn(b,'attack')
  assert.equal(b.enemyHp,23)
  const next=combatTurn(b,'attack')
  assert.equal(next.heroHp,13)
  assert.ok(next.log.some(s=>s.includes('Кремень ставит щит')))
})
test('spectator balanced autobattle completes each encounter; reckless attacks can lose',()=>{
  for(const id of ['backwater','terrace','watchman'] as const){
    let b=createCombat(id)
    for(let j=0;j<40 && b.result==='ongoing';j++) b=combatTurn(b,'auto')
    assert.equal(b.result,'win',id)
    assert.equal(combatTurn(b,'attack'),b)
    assert.ok(validCombat(b))
  }
  let b=createCombat('watchman')
  for(let j=0;j<40 && b.result==='ongoing';j++) b=combatTurn(b,'attack')
  assert.equal(b.result,'loss')
  assert.equal(combatTurn(b,'cover'),b)
  assert.ok(validCombat(b))
})
test('preparation tactic influences auto choices and snapshots reject invalid values',()=>{
  const cautious=combatTurn(createCombat('terrace',false,'guarded'),'cover')
  const balanced=combatTurn(createCombat('terrace'),'cover')
  assert.equal(autoChoice(cautious),'cover')
  assert.equal(autoChoice(balanced),'attack')
  assert.equal(validCombat({...balanced,heroHp:99}),false)
})


test('river lunge can be interrupted; mud favors piercing; exposed side favors strike', () => {
  const b = createCombat('backwater')
  const pinned = combatTurn(b, 'snare')
  assert.equal(pinned.last?.stopped, true)
  assert.equal(pinned.heroHp, 20)
  assert.equal(pinned.enemyHp, 19)
  assert.equal(skillReady(pinned, 'snare'), false)
  assert.equal(combatTurn(pinned, 'snare'), pinned)
  const split = combatTurn(pinned, 'pierce')
  assert.equal(split.enemyHp, 13)
  assert.equal(combatTurn(pinned, 'attack').enemyHp, 18)
  assert.equal(combatTurn(split, 'attack').enemyHp, 3)
  assert.equal(combatTurn(split, 'pierce').enemyHp, 9)
  assert.ok(validCombat(JSON.parse(JSON.stringify(split))))
})
test('river preparation removes one skill and older saves still validate', () => {
  const b = createCombat('backwater', false, 'balanced', 'pierce')
  assert.equal(combatTurn(b, 'pierce'), b)
  const hurt = combatTurn(b, 'attack')
  assert.equal(combatTurn(hurt, 'mend').heroHp, 18)
  const old = { ...createCombat('backwater'), enemyMax: 12, enemyHp: 12 }
  assert.ok(validCombat(old))
  assert.ok(validCombat(combatTurn(old, 'auto')))
  for (const reserve of ['snare','pierce','mend'] as const) {
    let b = createCombat('backwater', false, 'balanced', reserve)
    for (let j=0;j<20 && b.result === 'ongoing';j++) b = combatTurn(b, 'auto')
    assert.equal(b.result, 'win', reserve)
  }
})
