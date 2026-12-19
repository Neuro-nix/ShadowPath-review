import type { Game } from './game.ts'
import { empty, type Pouch } from './lands.ts'
import { mapPoint } from './forestMap.ts'

// Studio supplies names and positions. Progress and events stay in the game.
function place(id: string, at: number) {
  const point = mapPoint(id)
  if (!point) throw new Error(`Нет точки маршрута ${id}`)
  return { ...point, at }
}

export const path = [
  place('rp_entry', 0),
  place('rp_fork', 400),
  place('rp_stump', 1000),
  place('rp_brook', 1500),
  place('rp_camp', 2300),
  place('rp_tracks', 3000),
  place('rp_glade', 4000),
]
export const thicket = place('rp_thicket', path[2].at)
export const forkChoices = [
  { node: path[2], action: 'stump', icon: 'wood' },
  { node: thicket, action: 'thicket', icon: 'ore' },
] as const
const stops = [path[1], path[3], path[4], path[6]]
export function nextStop(distance: number) {
  return stops.find((p) => p.at > distance) ?? path[6]
}
export const total = path[6].at
export const beddingWood = 2
const actions = {
  map: ['start', 'home'],
  walking: ['retreat'],
  fork: ['stump', 'thicket', 'retreat'],
  brook: ['follow', 'retreat'],
  camp: ['track', 'retreat'],
  travelers: ['approach', 'shadow'],
  death: ['listen'],
  rebirth: ['rise'],
  home: ['map', 'makeBed'],
  report: ['map'],
} as const
type Stage = keyof typeof actions
export type ForestAction = { type: 'forest'; rev: number; do: (typeof actions)[Stage][number]; roll?: number }
export type Forest = {
  stage: Stage
  rev: number
  distance: number
  branch?: 'stump' | 'thicket'
  rich: boolean
  loot: Pouch
  choice?: 'approach' | 'shadow'
  open: boolean
  bedMade?: true
  clasp?: true
  known: number
  explored: number
}
export const freshForest = (): Forest => ({
  stage: 'map',
  rev: 0,
  distance: 0,
  rich: false,
  loot: empty(),
  open: false,
  known: 0,
  explored: 0,
})
export function validForest(f: Forest) {
  return (
    !!f &&
    Object.hasOwn(actions, f.stage) &&
    [f.rev, f.distance, f.known, f.explored, f.loot?.gold, f.loot?.wood, f.loot?.ore].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) &&
    f.distance <= total &&
    f.known <= total &&
    typeof f.open === 'boolean' &&
    typeof f.rich === 'boolean' &&
    (!f.choice || ['approach', 'shadow'].includes(f.choice)) &&
    (!f.open || !!f.choice) &&
    (f.bedMade === undefined || (f.bedMade === true && f.open)) &&
    (f.clasp === undefined || (f.clasp === true && f.open)) &&
    (f.stage !== 'walking' || f.distance < total)
  )
}
export function untilStop(f: Forest) {
  if (f.stage !== 'walking') return 0
  return nextStop(f.distance).at - f.distance
}
function settle(g: Game, f: Forest) {
  for (const k of ['wood', 'ore', 'gold'] as const) g.inventory[k] += f.loot[k]
}
// The receipt remains visible until dismissal. Only entry into a terminal scene deposits loot.
export function advanceForest(g: Game, f: Forest) {
  const spend = Math.min(g.steps.bank, untilStop(f))
  if (!spend) return
  const before = f.distance
  f.distance += spend
  g.steps.spent += spend
  g.steps.bank -= spend
  f.known = Math.max(f.distance, f.known)
  if (before < path[1].at && f.distance === path[1].at) {
    f.loot.wood++
    f.stage = 'fork'
  }
  if (before < path[2].at && f.distance >= path[2].at) {
    if (f.branch === 'stump') {
      f.loot.wood += 3
      f.explored |= 1
    } else {
      f.explored |= 2
      if (f.rich) f.loot.ore += 3
      else f.loot.wood--
    }
  }
  if (f.distance === path[3].at) {
    f.loot.ore++
    f.stage = 'brook'
  }
  if (f.distance === path[4].at) {
    f.loot.gold += 5
    f.stage = 'camp'
  }
  if (f.distance === total) {
    if (f.open) {
      settle(g, f)
      f.clasp = true
      f.stage = 'report'
    } else f.stage = 'travelers'
  }
  f.rev++
}
export function actForest(g: Game, a: ForestAction) {
  const f = g.forest ?? freshForest()
  if (
    g.prologue?.scene !== 'world' ||
    a.rev !== f.rev ||
    !(actions[f.stage] as readonly string[]).includes(a.do)
  )
    return false
  g.forest = f
  switch (a.do) {
    case 'start':
      Object.assign(f, { stage: 'walking', distance: 0, loot: empty(), branch: undefined, rich: false })
      break
    case 'stump':
    case 'thicket':
      if (a.do === 'thicket' && !(typeof a.roll === 'number' && a.roll >= 0 && a.roll < 1)) return false
      f.branch = a.do
      f.rich = (a.roll ?? 1) < 0.75
      f.stage = 'walking'
      break
    case 'follow':
    case 'track':
      f.stage = 'walking'
      break
    case 'approach':
    case 'shadow':
      f.choice = a.do
      f.stage = 'death'
      break
    case 'listen':
      f.stage = 'rebirth'
      break
    case 'rise':
      settle(g, f)
      f.open = true
      f.stage = 'home'
      break
    case 'retreat':
      settle(g, f)
      f.stage = 'report'
      break
    case 'makeBed':
      if (!f.open || f.bedMade || g.inventory.wood < beddingWood) return false
      g.inventory.wood -= beddingWood
      f.bedMade = true
      break
    case 'map':
      f.stage = 'map'
      break
    case 'home':
      if (!f.open) return false
      f.stage = 'home'
      break
  }
  f.rev++
  advanceForest(g, f)
  return true
}
