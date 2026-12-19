// Geometry of the forest map drawn in Shadow Path Studio. Pure functions only, so tests can run them.
import { forestMap } from './forestMap.data.ts'

export type Pt = { x: number; y: number }
type Point = (typeof forestMap.points)[number]

export const mapSize = forestMap.size

/** The game uses stable Studio IDs. Names remain supported for map inspection. */
export function mapPoint(key: string): Point | undefined {
  return forestMap.points.find((p) => p.id === key) ?? forestMap.points.find((p) => p.name === key)
}

/** Walk trajectory between two trail nodes, following the drawn path. Straight line if not linked. */
export function trajectory(from: string, to: string): Pt[] {
  const a = mapPoint(from),
    b = mapPoint(to)
  if (!a || !b) return []
  const link = forestMap.links.find((l) => (l.from === a.id && l.to === b.id) || (l.from === b.id && l.to === a.id))
  if (!link) return [a, b]
  const pts = link.trajectory.map(([x, y]) => ({ x, y }))
  return link.from === a.id ? pts : pts.reverse()
}

/** Point at fraction t (0..1) of the length of a polyline. */
export function along(pts: Pt[], t: number): Pt {
  if (pts.length === 0) return { x: 0, y: 0 }
  if (pts.length === 1 || t <= 0) return pts[0]
  const seg = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y))
  let left = Math.min(1, t) * seg.reduce((s, l) => s + l, 0)
  for (let i = 0; i < seg.length; i++) {
    if (left <= seg[i] || i === seg.length - 1) {
      const k = seg[i] ? Math.min(1, left / seg[i]) : 0
      return {
        x: pts[i].x + (pts[i + 1].x - pts[i].x) * k,
        y: pts[i].y + (pts[i + 1].y - pts[i].y) * k,
      }
    }
    left -= seg[i]
  }
  return pts[pts.length - 1]
}

/** Part of a polyline from fraction t to its end. */
export function rest(pts: Pt[], t: number): Pt[] {
  if (pts.length < 2) return pts
  const seg = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y))
  const total = seg.reduce((s, l) => s + l, 0)
  let acc = 0
  const out = [along(pts, t)]
  for (let i = 0; i < seg.length; i++) {
    acc += seg[i]
    if (acc > t * total) out.push(pts[i + 1])
  }
  return out
}

/** Steps between two trail nodes on the drawn map (undefined if they are not linked there). */
export function mapSteps(from: string, to: string): number | undefined {
  const a = mapPoint(from),
    b = mapPoint(to)
  return forestMap.links.find((l) => (l.from === a?.id && l.to === b?.id) || (l.from === b?.id && l.to === a?.id))
    ?.steps
}
