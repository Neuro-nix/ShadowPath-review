import test from 'node:test'
import assert from 'node:assert/strict'
import {
  initial,
  reduce,
  dateKey,
  hour,
  missionLeft,
  savedTime,
  bankLimit,
  dailyLimit,
  deepOpen,
  remaining,
  level,
  power,
  type Game,
  type Action,
} from '../src/tide/game.ts'
import { attack, board, startFight, extend } from '../src/tide/battle.ts'

const now = new Date(2026, 4, 15, 9).getTime()
const fresh = () => initial(now)
const walk = (amount: number): Action => ({ type: 'walk', amount })
const skip = (hours: number): Action => ({ type: 'skip', hours })
const send = (state: Game, ...actions: Action[]) => actions.reduce(reduce, state)
const home = () => send(fresh(), walk(1200), { type: 'ring' }, { type: 'settle' })
const forest: Action = { type: 'leave', area: 'edge', roll: 92 }
const safe: Action = { type: 'choose', branch: 0 }
const risky: Action = { type: 'choose', branch: 1 }
const fight: Action = { type: 'fight' }
const hit = (...path: number[]): Action => ({ type: 'attack', path, shield: false })
const victory = (g: Game) => send(g, hit(22, 17, 16, 11, 6), hit(6, 1, 2, 3, 4), hit(4, 3, 2, 1, 6, 11))

test('Daily sample is idempotent, excess goes only to statistics', () => {
  const sample: Action = { type: 'read', date: dateKey(now), total: 11000 }
  const g = send(fresh(), sample, sample)
  assert.equal(g.steps.bank, 6800)
  assert.equal(g.steps.total, 11000)
  assert.equal(g.steps.spent, 1200)
  assert.equal(g.intro, 'bell')
  assert.equal(level(g), 1)
  const later = send(g, skip(24), sample, walk(8000), skip(24), walk(8000), skip(24), walk(10000))
  assert.equal(later.steps.bank, bankLimit(later))
  assert.equal(later.steps.total, 37000)
  assert.equal(later.steps.spent, 1200)
})
test('Walking stops only at a choice. Bank applies once, even on resume', () => {
  const g = send(home(), walk(4500), forest)
  assert.equal(g.route?.stage, 'fork')
  assert.equal(g.steps.bank, 3800)
  const next = send(JSON.parse(JSON.stringify(g)), safe)
  assert.equal(next.steps.spent, 4100)
  assert.equal(next.route?.stage, 'boss')
  assert.equal(next.steps.bank, 1600)
  assert.equal(level(next), 2)
  assert.equal(dailyLimit(next), 9000)
  assert.equal(bankLimit(next), 22000)
  assert.equal(g.route?.stage, 'fork')
})
test('Retreat keeps loot even during a partial leg. Another run has a fresh entrance', () => {
  const g = send(home(), forest, walk(800), safe)
  assert.equal(remaining(g), 900)
  const back = send(g, { type: 'retreat' }, { type: 'retreat' })
  assert.equal(back.inventory.wood, 4)
  assert.equal(back.steps.spent, 2000)
  const next = send(back, { type: 'dismiss' }, forest)
  assert.equal(next.route?.stage, 'start')
  assert.equal(next.route?.variant, 1)
  assert.equal(remaining(next), 850)
})
test('Reward, free return, workshop, progression and deep forest unlock', () => {
  const g = send(home(), forest, walk(2900), safe, fight)
  const win = victory(g)
  assert.equal(win.fight, undefined)
  assert.ok(deepOpen(win))
  assert.equal(win.evolution.shards.free, 2)
  assert.equal(win.route, undefined)
  const upgraded = send(win, { type: 'dismiss' }, { type: 'evolve' }, { type: 'upgrade' })
  assert.equal(power(upgraded), power(win) + 40)
  assert.equal(upgraded.forge, 1)
})
test('Companion gets only new steps, capped at four hours. Claiming twice is safe', () => {
  const g = send(home(), walk(2000), { type: 'send', job: 'wood' }, forest, safe)
  assert.equal(g.mission?.steps, 0)
  const next = send(g, skip(24), { type: 'collect' })
  assert.equal(next.inventory.wood, 12)
  const day = send(home(), skip(24), { type: 'send', job: 'wood' }, walk(14500))
  assert.equal(day.steps.bank, 8000)
  assert.equal(missionLeft(day), 4 * hour)
  assert.equal(savedTime(day.mission!), 4 * hour)
  assert.equal(send(day, { type: 'collect' }).inventory.wood, 0)
  assert.equal(send(day, skip(4), { type: 'collect' }, { type: 'collect' }).inventory.wood, 12)
})
test('Danger applies only to destination. Illegal paths, rocks and repeats never give damage', () => {
  const f = startFight('boss', 12)
  assert.deepEqual(board(f).danger, [10, 11, 12, 13, 14])
  assert.equal(attack(f, [22, 17, 16, 11, 6, 7], false, 0).hearts, 3)
  assert.equal(attack(f, [22, 17, 16, 11, 6, 7], false, 0).hp, 9)
  assert.equal(attack(f, [22, 17, 12], false, 0).hearts, 2)
  assert.ok(attack(f, [22, 17, 12], true, 0).shieldUsed)
  assert.deepEqual(extend([22, 17], 22), [22])
  for (const path of [
    [22, 18],
    [22, 17, 18],
    [22, 17, 22],
    [22, 17, 16, 11, 6, 7, 8],
    [21, 16],
  ]) {
    assert.equal(attack(f, path, true, 10), f)
  }
})
test('One rescue only. Unspent steps carry over, unsuccessful rescue keeps earlier finds', () => {
  const g = send(home(), forest, walk(3000), risky, fight)
  assert.equal(g.fight?.kind, 'rescue')
  const win = victory(g)
  assert.equal(win.route?.stage, 'last')
  assert.equal(remaining(win), 300)
  const failed = send(g, hit(22, 17, 12), hit(12, 13), hit(13, 8), fight)
  assert.equal(failed.fight, undefined)
  assert.equal(failed.route, undefined)
  assert.equal(failed.inventory.wood, 4)
  assert.equal(failed.steps.bank, 900)
})
test('No repeat farming of first-time shards or orders. All three body stages are reachable', () => {
  const start = send(home(), { type: 'evolve' }, forest, walk(3000), safe, fight)
  const first = victory(start)
  assert.equal(first.contractDay, first.steps.day)
  assert.equal(first.evolution.shards.free, 1)
  const repeat = send(first, { type: 'dismiss' }, forest, walk(3500), safe, fight)
  const again = winAny(repeat)
  assert.equal(again.evolution.shards.free, 1)
  assert.equal(again.summary?.detail.includes('Заказ'), false)
  const harbor = send(
    again,
    { type: 'dismiss' },
    skip(24),
    { type: 'leave', area: 'harbor', roll: 0 },
    walk(4000),
    safe,
    fight,
  )
  const last = send(winAny(harbor), { type: 'evolve' })
  assert.equal(last.evolution.stage, 'ghoul')
  assert.equal(last.evolution.shards.free, 0)
})
test('Scouting + two different trails open the thicket without a boss', () => {
  const back: Action[] = [{ type: 'retreat' }, { type: 'dismiss' }]
  const g = send(home(), { type: 'send', job: 'scout' }, forest, walk(1700), safe, ...back, skip(8), {
    type: 'collect',
  })
  assert.equal(g.clues.length, 2)
  const next = send(g, forest, walk(1850), safe, ...back)
  assert.equal(next.clues.length, 2)
  const third = send(next, { ...forest, roll: 0 }, walk(2100), risky, ...back)
  assert.equal(deepOpen(third), true)
  assert.equal(third.clears.length, 0)
})
test('Chart unlocks direct entry, no clear credit or double charge', () => {
  const g = home()
  const deep: Action = { type: 'leave', area: 'deep', roll: 1 }
  assert.equal(send(g, deep).route, undefined)
  g.inventory.gold = 100
  const bought = send(g, { type: 'buy' }, { type: 'buy' }, deep)
  assert.equal(bought.route?.area, 'deep')
  assert.equal(bought.inventory.gold, 5)
  assert.deepEqual(bought.clears, [])
  assert.equal(bought.evolution.shards.found, 1)
  const duel = send(bought, walk(5000), safe, fight)
  assert.equal(board(duel.fight!).danger.length, 9)
  assert.equal(winAny(duel).clears[0], 'deep')
})
test('Defeated boss can be retried without another step', () => {
  const g = send(home(), forest, walk(2900), safe, fight)
  const lost = send(g, hit(22, 17, 12), hit(12, 13), hit(13, 8))
  assert.equal(lost.fight?.hearts, 0)
  const retry = send(lost, fight)
  assert.equal(retry.fight?.hearts, 3)
  assert.deepEqual(g.steps, retry.steps)
  assert.ok(victory(retry).clears.includes('edge'))
})
test('Mission timing survives midnight and bank overflow does not accelerate it', () => {
  const full = send(home(), skip(24), walk(8000), skip(24), walk(8000), skip(24), walk(4000))
  const extra = send(full, skip(24), { type: 'send', job: 'ore' }, walk(6000))
  assert.equal(extra.steps.bank, 20000)
  assert.equal(missionLeft(extra), 8 * hour)
  const evening = send(home(), skip(13), { type: 'send', job: 'wood' }, walk(2000), skip(3), walk(2000))
  assert.equal(missionLeft(evening), 3 * hour)
})
test('A blocked shield protects a single turn. Board always has a reachable target', () => {
  const first = attack(startFight('boss', 12), [22, 17, 12], true, 0)
  const next = attack(first, [12, 13], true, 0)
  assert.equal(next.hearts, 2)
  for (let n = 0; n < 80; n++) {
    const f = { ...first, turn: n + 2, visit: n, position: [2, 10, 19, 24][n % 4] }
    const { gems } = board(f)
    assert.equal(new Set(gems).size, 5)
    assert.ok(gems.some((i) => extend([f.position], i).length === 2))
  }
})
function winAny(g: Game) {
  for (let turn = 0; g.fight && turn < 30; turn++) {
    const { danger, gems } = board(g.fight)
    let best: number[] = []
    let score = -100
    function visit(p: number[]) {
      const value = p.filter((n) => gems.includes(n)).length - (danger.includes(p[p.length - 1]) ? 10 : 0)
      if (p.length > 1 && value > score) {
        score = value
        best = p
      }
      if (p.length === 6) return
      for (let n = 0; n < 25; n++) {
        const next = extend(p, n)
        if (next.length > p.length) visit(next)
      }
    }
    visit([g.fight.position])
    g = send(g, hit(...best))
  }
  assert.equal(g.summary?.title, 'Победа')
  return g
}
