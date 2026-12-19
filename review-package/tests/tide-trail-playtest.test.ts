import assert from 'node:assert/strict'
import test from 'node:test'
import { reduce, startCave } from '../src/tide/game.ts'
import { validForest } from '../src/tide/forest.ts'
import { startTrailPlaytest } from '../src/tide/trailPlaytest.ts'

test('Trail playtest starts in playable forest before stump, while normal start remains in cave', () => {
  const now = Date.now()
  const forest = startTrailPlaytest(now)
  assert.equal(startCave(now).prologue?.scene, 'wake')
  assert.equal(forest.prologue?.scene, 'world')
  assert.equal(forest.steps.spent, 1000)
  assert.equal(forest.steps.bank, 7000)
  assert.ok(forest.forest && validForest(forest.forest))
  const stump = reduce(forest, { type: 'forest', rev: forest.forest.rev, do: 'stump', roll: .5 })
  assert.ok(stump.steps.spent > forest.steps.spent)
})
