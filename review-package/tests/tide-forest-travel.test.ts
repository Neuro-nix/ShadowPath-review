import test from 'node:test'
import assert from 'node:assert/strict'
import { freshForest, path, thicket, total } from '../src/tide/forest.ts'
import { along, trajectory } from '../src/tide/forestMap.ts'
import { forestTravel, forestTravelFrame, forestTravelTiming, trailPreview } from '../src/tide/forestTrail.ts'

test('from the fork, both journeys follow their Studio curves and pause at the selected find', () => {
  const fork = { ...freshForest(), stage: 'fork' as const, rev: 4, distance: path[1].at }
  for (const [branch, find] of [['stump', path[2]], ['thicket', thicket]] as const) {
    const brook = { ...fork, branch, stage: 'brook' as const, rev: 6, distance: path[3].at, loot: { wood: 4, ore: 1, gold: 0 } }
    const travel = forestTravel(fork, brook)!
    const fraction = (find.at - fork.distance) / travel.delta
    const time = forestTravelTiming(travel, fraction * travel.duration + 200)
    assert.equal(time.finding, true)
    const atFind = forestTravelFrame(travel, time.progress)
    assert.equal(atFind.distance, find.at)
    assert.deepEqual(trailPreview(atFind).hero, along(trajectory(find.id, path[3].id), 0))
    const onCurve = forestTravelFrame(travel, fraction / 2)
    const t = (onCurve.distance - path[1].at) / (find.at - path[1].at)
    assert.deepEqual(trailPreview(onCurve).hero, along(trajectory(path[1].id, find.id), t))
    assert.equal(forestTravelFrame(travel, 0.999).stage, 'walking')
    assert.deepEqual(forestTravelFrame(travel, 1), brook)
  }
})

test('partial moves keep the saved branch and only finish at the recorded position', () => {
  const from = { ...freshForest(), stage: 'walking' as const, branch: 'thicket' as const, distance: 725, rev: 3 }
  const to = { ...from, distance: 960, rev: 4 }
  const travel = forestTravel(from, to)!
  const frame = forestTravelFrame(travel, 0.5)
  assert.equal(frame.distance, 842)
  assert.equal(frame.branch, 'thicket')
  assert.equal(forestTravelTiming(travel, travel.duration).done, true)
  assert.equal(forestTravel(from, { ...from }), undefined)
  assert.equal(forestTravel(to, { ...from, rev: 5 }), undefined)
})

test('entry frames start without the fork reward; on arrival the story replaces the trail', () => {
  const fork = { ...freshForest(), stage: 'fork' as const, rev: 2, distance: path[1].at, loot: { wood: 1, ore: 0, gold: 0 } }
  const entry = forestTravel(undefined, fork)!
  assert.equal(forestTravelFrame(entry, 0.5).loot.wood, 0)
  assert.equal(forestTravelFrame(entry, 1).loot.wood, 1)
  const camp = { ...fork, stage: 'camp' as const, rev: 10, distance: path[4].at }
  const story = { ...camp, stage: 'travelers' as const, rev: 11, distance: total }
  const travel = forestTravel(camp, story)!
  assert.equal(forestTravelFrame(travel, 0.99).stage, 'walking')
  assert.equal(forestTravelFrame(travel, 1).stage, 'travelers')
})
