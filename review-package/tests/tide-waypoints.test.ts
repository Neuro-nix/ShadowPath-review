import test from 'node:test'
import assert from 'node:assert/strict'
import { forkChoices, freshForest, path, thicket, untilStop } from '../src/tide/forest.ts'
import { landmark, trailCamera, trailPreview } from '../src/tide/forestTrail.ts'
import { mapPoint, mapSize, trajectory, type Pt } from '../src/tide/forestMap.ts'

const xy = ({ x, y }: Pt) => ({ x, y })

test('Studio IDs resolve the same geometry without depending on the labels', () => {
  for (const node of [...path, thicket]) {
    assert.equal(mapPoint(node.id)?.name, node.name)
  }
  for (const { node } of forkChoices) {
    assert.deepEqual(trajectory(node.id, path[3].id), trajectory(node.name, path[3].name))
    assert.notDeepEqual(xy(node), landmark(node))
  }
})

test('both previews pass the find and stop at exactly the end of automatic spending', () => {
  const distance = path[1].at
  const { hero, stop, routes } = trailPreview({ stage: 'fork', distance })
  assert.deepEqual(xy(hero), xy(path[1]))
  assert.equal(routes.length, 2)
  assert.equal(stop.at - distance, untilStop({ ...freshForest(), distance, stage: 'walking' }))
  for (const [i, { legs }] of routes.entries()) {
    assert.deepEqual(legs[0][0], xy(hero))
    assert.deepEqual(legs[0].at(-1), xy(forkChoices[i].node))
    assert.deepEqual(legs[1][0], xy(forkChoices[i].node))
    assert.deepEqual(legs[1].at(-1), xy(stop))
  }
})

test('a resumed walk previews only the selected path, starting at the saved position', () => {
  for (const { action, node } of forkChoices) {
    for (const distance of [650, node.at, 1360, 2300, 3000, 3900]) {
      const { hero, routes, stop } = trailPreview({ stage: 'walking', distance, branch: action })
      assert.equal(routes.length, 1)
      const { legs } = routes[0]
      assert.deepEqual(legs[0][0], hero)
      assert.deepEqual(legs.at(-1)?.at(-1), xy(stop))
      assert.equal(stop.at - distance, untilStop({ ...freshForest(), distance, stage: 'walking' }))
      if (distance === node.at) assert.deepEqual(hero, xy(node))
    }
  }
})

test('the fork fits in portrait with room for both resource icons and labels', () => {
  const [left, right] = forkChoices.map(({ node }) => landmark(node))
  const hero = path[1]
  for (const [w, h, top] of [[320, 340, 58], [390, 570, 63], [430, 640, 110]]) {
    const { tx, ty, width } = trailCamera({ w, h, top }, [hero, left, right, path[3]])
    const k = width / mapSize.width
    for (const p of [left, right]) {
      assert.ok(tx + p.x * k >= 50 && tx + p.x * k <= w - 50)
      assert.ok(ty + p.y * k > top + 40 && ty + p.y * k < h - 50)
    }
    assert.ok(ty + hero.y * k < h - 30)
  }
})
