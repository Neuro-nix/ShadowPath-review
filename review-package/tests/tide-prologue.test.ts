import test from 'node:test'
import assert from 'node:assert/strict'
import { reduce, startCave, remaining, type Action, type Game } from '../src/tide/game.ts'
import { validPrologue, type StoryAction } from '../src/tide/prologue.ts'

const fresh = () => startCave(new Date(2026, 11, 16, 12).getTime())
const tap = (g: Game, choice: StoryAction['choice'] = 'next'): StoryAction => ({
  type: 'story',
  from: g.prologue!.scene,
  choice,
})
const play = (g: Game, ...choices: StoryAction['choice'][]) =>
  choices.reduce((s, c) => reduce(s, tap(s, c)), g)
const read = (g: Game, total: number): Action => ({ type: 'read', total, date: g.steps.day })
const reload = (g: Game): Game => {
  const restored = JSON.parse(JSON.stringify(g))
  assert.equal(validPrologue(restored.prologue), true)
  return reduce(restored, { type: 'clock', now: g.clock.now + 30000 })
}
const fork = (g = fresh()) => play(g, 'next', 'next')
const fight = (g: Game) => play(fork(g), 'grotto', 'next', 'next', 'next', 'next')
const outside = (g = fresh()) => play(fight(g), 'right', 'snare', 'evolve', 'next')

test('At zero steps either passage works. The hall needs a discovery, not a balance', () => {
  for (const branch of ['stream', 'grotto'] as const) {
    const start = fork()
    assert.equal(play(start, 'next', 'back'), start)
    const discover = play(start, branch)
    const action = tap(discover)
    const found = reduce(discover, action)
    assert.deepEqual(reduce(reload(found), action).prologue?.found, [branch])
    const beforeFight = play(found, 'next', branch, 'next')
    assert.equal(beforeFight.prologue?.scene, 'hall')
    assert.equal(beforeFight.steps.spent, 0)
    assert.deepEqual(beforeFight.evolution, start.evolution)
  }
})
test('Both branches persist, the tutorial teaches without penalties and evolution is manual', () => {
  const both = play(fork(), 'stream', 'next', 'next', 'grotto', 'next', 'next')
  const miss = play(reload(both), 'next', 'next', 'left')
  assert.equal(miss.prologue?.hint, true)
  const dodge = play(miss, 'right', 'shield')
  assert.equal(dodge.prologue?.scene, 'catch')
  const won = reload(play(dodge, 'snare'))
  assert.deepEqual(won.prologue?.found, ['stream', 'grotto'])
  assert.equal(won.prologue?.legs, false)
  assert.equal(play(won, 'next'), won)
  const action = tap(won, 'evolve')
  const legs = reload(reduce(won, action))
  assert.equal(legs.prologue?.legs, true)
  assert.equal(legs.prologue?.scene, 'legs')
  assert.equal(reduce(legs, action), legs)
  assert.deepEqual(legs.evolution, both.evolution)
  assert.deepEqual(legs.steps, both.steps)
})
test('5400 saved steps cannot skip anything. The selected trail costs exactly 600 once', () => {
  const start = fresh()
  const sample = read(start, 5400)
  const cave = reduce(start, sample)
  const surface = outside(cave)
  assert.equal(surface.steps.bank, 5400)
  assert.equal(surface.steps.spent, 0)
  assert.equal(surface.prologue?.scene, 'surface')
  const enter = tap(surface)
  const summit = reduce(surface, enter)
  assert.equal(surface.prologue?.walked, 0)
  assert.equal(summit.prologue?.scene, 'summit')
  const world = reload(play(reduce(reduce(summit, enter), sample), 'next'))
  assert.equal(world.prologue?.scene, 'world')
  const again = play(world, 'explore', 'stream', 'next', 'next', 'back')
  assert.equal(again.prologue?.scene, 'world')
  assert.equal(again.steps.bank, 4800)
  assert.equal(again.steps.spent, 600)
})
test('Can visit a missed branch with zero steps, then resume the exact route another day', () => {
  const empty = play(outside(), 'next')
  assert.equal(remaining(empty), 600)
  const back = play(empty, 'back', 'explore', 'stream', 'next', 'next', 'back', 'next')
  assert.equal(back.prologue?.legs, true)
  assert.deepEqual(back.prologue?.found, ['grotto', 'stream'])
  const first = reload(reduce(back, read(back, 150)))
  assert.equal(remaining(first), 450)
  assert.equal(play(first, 'back'), first)
  const tomorrow = reduce(first, { type: 'skip', hours: 24 })
  const end = reduce(tomorrow, read(tomorrow, 500))
  assert.equal(end.steps.bank, 50)
  assert.equal(end.steps.spent, 600)
  assert.equal(end.prologue?.scene, 'summit')
})
test('Daily and bank caps still apply. Legacy actions cannot unlock the home or a companion', () => {
  let g = fresh()
  for (let i = 0; i < 3; i++) {
    g = reduce(g, read(g, 12000))
    assert.equal(g.steps.credited, 8000)
    g = reduce(g, { type: 'skip', hours: 24 })
  }
  assert.equal(g.steps.bank, 20000)
  assert.equal(g.steps.total, 36000)
  const world = play(outside(g), 'next', 'next')
  assert.equal(world.steps.bank, 19400)
  assert.equal(reduce(world, { type: 'send', job: 'scout' }), world)
  assert.equal(reduce(world, { type: 'upgrade' }), world)
  assert.equal(reduce(world, { type: 'leave', area: 'edge', roll: 0 }), world)
})
