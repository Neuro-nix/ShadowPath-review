import { forkChoices, freshForest, nextStop, path, thicket, type Forest } from './forest.ts'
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

// The reducer still commits the entire paid leg at once. These frames are presentation
// only, so reloading mid-animation resumes at the correctly saved destination.
export function forestTravel(previous: Forest | undefined, destination: Forest | undefined) {
  if (!destination || !['walking', 'fork', 'brook', 'camp', 'travelers', 'report'].includes(destination.stage)) return
  const source = previous ?? { ...freshForest(), open: destination.open, stage: 'walking' as const }
  if (previous && destination.rev <= previous.rev) return
  if (destination.distance <= source.distance) return
  if (!previous && !['walking', 'fork'].includes(destination.stage)) return
  const delta = destination.distance - source.distance
  return {
    source,
    destination,
    delta,
    duration: Math.min(2600, 720 + delta * 1.1),
    findAt: source.distance < path[2].at && destination.distance >= path[2].at
      ? (path[2].at - source.distance) / delta
      : undefined,
  }
}

export type ForestTravel = NonNullable<ReturnType<typeof forestTravel>>

export function forestTravelFrame(travel: ForestTravel, progress: number): Forest {
  if (progress >= 1) return travel.destination
  const { source, destination, delta } = travel
  return {
    ...source,
    branch: destination.branch,
    stage: 'walking',
    distance: Math.min(destination.distance - 1, Math.floor(source.distance + delta * Math.max(0, progress))),
  }
}


// Pause briefly where the trail intersects a find. The reducer preserves the single
// transaction to the next stop; this beat makes the intermediate waypoint visible.
export function forestTravelTiming(travel: ForestTravel, elapsed: number) {
  const find = travel.findAt
  const pause = find === undefined ? 0 : 510
  const findTime = (find ?? 0) * travel.duration
  if (find !== undefined && elapsed >= findTime && elapsed < findTime + pause) {
    return { progress: Math.min(find, 0.999999), finding: true, done: false }
  }
  const t = Math.max(0, Math.min(1, (elapsed - (elapsed >= findTime + pause ? pause : 0)) / travel.duration))
  return { progress: t, finding: false, done: t >= 1 }
}
