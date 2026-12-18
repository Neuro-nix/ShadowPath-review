import test from 'node:test'
import assert from 'node:assert/strict'
import { path, thicket } from '../src/tide/forest.ts'
import { along, mapPoint, mapSteps, trajectory } from '../src/tide/forestMap.ts'

const legs = (third: (typeof path)[number]) => {
  const nodes = [...path]
  nodes[2] = third
  return nodes.slice(1).map((n, i) => [nodes[i], n] as const)
}

test('drawn forest map has every trail place', () => {
  for (const n of [...path, thicket]) assert.ok(mapPoint(n.name), n.name)
})

test('drawn map step costs match the game trail on both branches', () => {
  for (const third of [path[2], thicket]) {
    let sum = 0
    for (const [a, b] of legs(third)) {
      sum += mapSteps(a.name, b.name) ?? NaN
      assert.equal(sum, b.at, `${a.name} → ${b.name}`)
    }
  }
})

test('walk follows the drawn path from one place to the next', () => {
  for (const third of [path[2], thicket])
    for (const [a, b] of legs(third)) {
      const way = trajectory(a.name, b.name)
      assert.ok(way.length >= 2, `${a.name} → ${b.name}`)
      const s = along(way, 0),
        e = along(way, 1),
        pa = mapPoint(a.name)!,
        pb = mapPoint(b.name)!
      assert.ok(Math.hypot(s.x - pa.x, s.y - pa.y) < 1 && Math.hypot(e.x - pb.x, e.y - pb.y) < 1)
    }
})
