import test from 'node:test'
import assert from 'node:assert/strict'
import { createCombat, combatTurn, intent, autoChoice, validCombat } from '../src/tide/regionCombat.ts'

test('battle snapshots serialize, manual attack/cover and opponent patterns are distinct', () => {
  const b = createCombat('backwater')
  assert.ok(validCombat(JSON.parse(JSON.stringify(b))))
  assert.equal(intent(b).title,'Прыжок из воды')
  const attack = combatTurn(b,'attack')
  assert.equal(attack.heroHp, 15)
  assert.equal(attack.enemyHp, 7)
  const cover = combatTurn(b,'cover')
  assert.equal(cover.heroHp, 20)
  assert.equal(cover.enemyHp, 12)
  assert.equal(cover.shield,3)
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

