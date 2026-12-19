import { forkChoices, nextStop, path, thicket, type Forest } from './forest.ts'
import { along, mapSize, rest, trajectory, type Pt } from './forestMap.ts'

// Preview exactly the part that will run automatically, including intermediate finds.
export function trailPreview(f: Pick<Forest, 'branch' | 'distance' | 'stage'>) {
  const nodes = [...path]
  if (f.branch === 'thicket') nodes[2] = thicket
  const stop = nextStop(f.distance)
  const i = nodes.findIndex((p) => p.at > f.distance)
  const index = i < 0 ? nodes.length - 1 : Math.max(1, i)
  const next = nodes[index]
  const prev = nodes[index - 1]
  const t = (f.distance - prev.at) / (next.at - prev.at)
  const way = trajectory(prev.id, next.id)
  const hero = along(way, t)
  const routes = f.stage === 'fork'
    ? forkChoices.map(({ node, icon }) => ({
        tone: icon,
        legs: [trajectory(prev.id, node.id), trajectory(node.id, stop.id)],
      }))
    : [{
        tone: f.branch === 'thicket' && f.distance < path[3].at ? 'ore' : 'wood',
        legs: [rest(way, t), ...(next === stop ? [] : [trajectory(next.id, stop.id)])],
      }]
  return { hero, next, stop, routes }
}

// In r21 the artwork sits next to the route. Moving a highlight must not reroute the walker.
export function landmark(node: (typeof path)[number]): Pt {
  if (node === path[2]) return { x: node.x - 64, y: node.y - 62 }
  if (node === thicket) return { x: node.x + 134, y: node.y - 162 }
  return node
}

export function trailCamera(view: { w: number; h: number; top: number }, focus: Pt[]) {
  const { w, h, top } = view
  const left = Math.min(...focus.map((p) => p.x))
  const right = Math.max(...focus.map((p) => p.x))
  const high = Math.min(...focus.map((p) => p.y))
  const low = Math.max(...focus.map((p) => p.y))
  const bottom = h - Math.min(100, h * 0.19)
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
  const k = Math.max(w / mapSize.width, h / mapSize.height, Math.min(
    w / 1300, (w - 118) / Math.max(1, right - left), (bottom - top - 46) / Math.max(1, low - high),
  ))
  const width = mapSize.width * k
  const height = mapSize.height * k
  const tx = clamp((w - (left + right) * k) / 2, w - width, 0)
  // A destination near the top of the export needs room for the header and its label.
  const first = top + (low - high < 340 ? 76 : 50)
  const y = (first + bottom - (high + low) * k) / 2
  const ty = Math.max(first - high * k, clamp(y, h - height, 0))
  return { width, height, tx, ty }
}
