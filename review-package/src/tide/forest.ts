import type { Game } from './game.ts'
import { empty, type Pouch } from './lands.ts'

export const path = [
  { name: 'Вход в лес', at: 0, x: 50, y: 91 },
  { name: 'Развилка', at: 400, x: 43, y: 77 },
  { name: 'Старый пень', at: 1000, x: 21, y: 62 },
  { name: 'Лесной ручей', at: 1500, x: 52, y: 48 },
  { name: 'Старая стоянка', at: 2300, x: 32, y: 34 },
  { name: 'Следы', at: 3000, x: 61, y: 19 },
  { name: 'Поляна', at: 4000, x: 44, y: 5 },
]
export const thicket = { name: 'Заросли', at: 1000, x: 78, y: 62 }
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
    (f.stage !== 'walking' || f.distance < total)
  )
}
export function untilStop(f: Forest) {
  if (f.stage !== 'walking') return 0
  return ([1, 3, 4, 6].map((i) => path[i].at).find((n) => n > f.distance) ?? total) - f.distance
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
  if (before < 400 && f.distance === 400) {
    f.loot.wood++
    f.stage = 'fork'
  }
  if (before < 1000 && f.distance >= 1000) {
    if (f.branch === 'stump') {
      f.loot.wood += 3
      f.explored |= 1
    } else {
      f.explored |= 2
      if (f.rich) f.loot.ore += 3
      else f.loot.wood--
    }
  }
  if (f.distance === 1500) {
    f.loot.ore++
    f.stage = 'brook'
  }
  if (f.distance === 2300) {
    f.loot.gold += 5
    f.stage = 'camp'
  }
  if (f.distance === total) {
    if (f.open) {
      settle(g, f)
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
