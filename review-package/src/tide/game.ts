import { actRegion, regionRemaining, travelRegion, type Region, type RegionAction } from './region.ts'
import { advanceForest, actForest, untilStop, type Forest, type ForestAction } from './forest.ts'
import {
  advanceTrail,
  newPrologue,
  playScene,
  trailLength,
  type Prologue,
  type StoryAction,
} from './prologue.ts'
import {
  advanceHeroEvolution,
  createInitialHeroEvolution,
  grantEvolutionShardSource,
  type HeroEvolutionState,
} from '../game/evolution.ts'
import { attack, startFight, type Fight } from './battle.ts'
import { areas, jobs, empty, type Area, type Job, type Pouch, type Site } from './lands.ts'

export const hour = 3600000
export const mapPrice = 95
export const jobsDuration = 8 * hour
type Route = {
  area: Area
  stage: 'start' | 'fork' | 'branch' | 'last' | 'boss' | 'rescue'
  advanced: number
  variant: 0 | 1
  branch: 0 | 1
  chance?: number
  dangerRoll: number
  log: string[]
  loot: Pouch
  walked: number
}
type Mission = { job: Job; started: number; steps: number }
type Summary = { title: string; detail: string; loot: Pouch; walked: number; log: string[] }
export type Clock = { now: number; offset: number }
export type Game = {
  version: 1
  clock: Clock
  intro: 'ruins' | 'bell' | 'ferry' | 'home' | 'cave'
  prologue?: Prologue
  forest?: Forest
  region?: Region
  steps: { day: string; raw: number; credited: number; bank: number; total: number; spent: number }
  inventory: Pouch
  evolution: HeroEvolutionState
  route?: Route
  fight?: Fight
  mission?: Mission
  summary?: Summary
  clears: Area[]
  clues: string[]
  visits: Record<Area, number>
  forge: number
  contractDay: string
  playDays: string[]
  lastTrip?: Summary
}
export type Action =
  | ForestAction
  | RegionAction
  | StoryAction
  | { type: 'clock'; now: number }
  | { type: 'skip'; hours: number }
  | { type: 'walk'; amount: number }
  | { type: 'read'; date: string; total: number }
  | { type: 'ring' | 'settle' | 'retreat' | 'buy' | 'upgrade' | 'evolve' | 'fight' | 'dismiss' | 'collect' }
  | { type: 'send'; job: Job }
  | { type: 'leave'; area: Area; roll: number }
  | { type: 'choose'; branch: 0 | 1 }
  | { type: 'attack'; path: number[]; shield: boolean }

export function dateKey(time: number) {
  const d = new Date(time)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function initial(now: number): Game {
  return {
    version: 1,
    clock: { now, offset: 0 },
    intro: 'ruins',
    steps: { day: dateKey(now), raw: 0, credited: 0, bank: 0, total: 0, spent: 0 },
    inventory: empty(),
    evolution: createInitialHeroEvolution(),
    clears: [],
    clues: [],
    visits: { edge: 0, harbor: 0, deep: 0 },
    forge: 0,
    contractDay: '',
    playDays: [],
  }
}
export function startCave(now: number): Game {
  return { ...initial(now), intro: 'cave', prologue: newPrologue() }
}
export const level = (g: Game) => 1 + Math.floor(g.steps.spent / 4000)
export const power = (g: Game) =>
  90 + (level(g) - 1) * 12 + 15 * g.forge + { nothing: 0, shadowborn: 25, ghoul: 55 }[g.evolution.stage]
export const dailyLimit = (g: Game) => Math.min(20000, 8000 + (level(g) - 1) * 1000)
export const bankLimit = (g: Game) => Math.min(50000, 20000 + (level(g) - 1) * 2000)
export const deepOpen = (g: Game) =>
  g.clears.includes('edge') || g.clues.length >= 3 || g.clues.includes('map')
export const upgradeCost = (g: Game) => ({
  wood: 5 + g.forge * 5,
  ore: 2 + g.forge * 3,
  gold: 10 + g.forge * 10,
})
export const affordable = (g: Game, price: Pouch) =>
  g.inventory.wood >= price.wood && g.inventory.ore >= price.ore && g.inventory.gold >= price.gold
export const success = (g: Game, area: Area) =>
  Math.min(100, Math.max(35, Math.floor(70 + (power(g) - areas[area].power) / 2)))
export const bonus = (g: Game, area: Area) =>
  Math.min(3, Math.max(0, Math.floor((power(g) - areas[area].power) / 40)))
export function site(route: Route): Site | undefined {
  const a = areas[route.area]
  if (route.stage === 'start') return a.sites[route.variant]
  if (route.stage === 'branch') return a.fork[route.branch]
  if (route.stage === 'last') return a.last
}
export const remaining = (g: Game) =>
  g.region?.trip ? regionRemaining(g) : g.forest?.stage === 'walking'
    ? untilStop(g.forest)
    : g.prologue
      ? g.prologue.scene === 'path'
        ? trailLength - g.prologue.walked
        : 0
      : g.intro === 'ruins'
        ? 1200 - g.steps.spent
        : g.route
          ? (site(g.route)?.distance ?? 0) - g.route.advanced
          : 0
export const contract = (g: Game): Area => (Number(g.steps.day.slice(-2)) % 2 ? 'edge' : 'harbor')
export const savedTime = (m: Mission) => (Math.min(8, Math.floor(m.steps / 1000)) * hour) / 2
export const missionLeft = (g: Game) =>
  g.mission ? Math.max(0, g.mission.started + jobsDuration - savedTime(g.mission) - g.clock.now) : 0
const sum = (a: Pouch, b: Pouch) => ({ wood: a.wood + b.wood, ore: a.ore + b.ore, gold: a.gold + b.gold })
const add = <T>(arr: T[], item: T) => (arr.includes(item) ? arr : [...arr, item])
function shard(g: Game, id: string) {
  g.evolution = grantEvolutionShardSource(g.evolution, {
    id: 'tide-' + id,
    locationId: id,
    nodeId: 'tide-' + id,
    amount: 1,
    title: 'Осколок души',
  })
}
function clue(g: Game, id: string) {
  if (!deepOpen(g)) g.clues = add(g.clues, id)
}
function arrive(g: Game, r: Route, node: Site) {
  r.loot = sum(r.loot, node.loot)
  r.log.push(node.description)
  if (r.stage === 'start') r.stage = 'fork'
  else if (r.stage === 'last') r.stage = 'boss'
  else {
    if (r.area === 'edge') {
      const count = g.clues.length
      clue(g, 'path-' + r.branch)
      if (count !== g.clues.length) r.log.push('На карте появилась новая тропа в чащу.')
    }
    // The final discovery varies between visits, independently of the chosen branch.
    const discovery = (r.dangerRoll + g.visits[r.area]) % 5
    if (discovery === 1) {
      r.log.push('Огни в зарослях привели к тайнику. Внутри ещё 12 монет.')
      r.loot.gold += 12
    } else if (discovery === 2) {
      r.log.push('Моя тень указала на россыпь руды. Найдено ещё 3 куска.')
      r.loot.ore += 3
    }
    r.stage = 'last'
  }
}
function travel(g: Game) {
  if (g.region?.trip) return travelRegion(g)
  if (g.forest?.stage === 'walking') return advanceForest(g, g.forest)
  if (g.prologue) return advanceTrail(g.prologue, g.steps)
  if (g.intro === 'ruins') {
    const spent = Math.min(remaining(g), g.steps.bank)
    g.steps.spent += spent
    g.steps.bank -= spent
    if (!remaining(g)) g.intro = 'bell'
    return
  }
  const r = g.route
  if (!r) return
  // Continue through unambiguous exits, never through a fork, rescue or boss.
  while (g.steps.bank > 0) {
    const node = site(r)
    if (!node) break
    const walked = Math.min(g.steps.bank, node.distance - r.advanced)
    r.advanced += walked
    r.walked += walked
    g.steps.spent += walked
    g.steps.bank -= walked
    if (r.advanced < node.distance) break
    r.advanced = 0
    if (node.risk && r.dangerRoll >= (r.chance ?? success(g, r.area))) {
      r.stage = 'rescue'
      r.log.push('Засада. Придётся отступить или дать отпор.')
      break
    }
    arrive(g, r, node)
  }
}
function finish(g: Game, r: Route, won: boolean, failed = false) {
  const a = areas[r.area]
  const notes: string[] = []
  if (won) {
    r.loot = sum(r.loot, a.prize)
    if (!g.clears.includes(r.area)) {
      shard(g, r.area)
      notes.push('Добыт осколок души.')
      if (r.area === 'edge' && !deepOpen(g)) notes.push('Открыт путь в Глухую чащу.')
      g.clears.push(r.area)
    }
    if (g.contractDay !== g.steps.day && contract(g) === r.area) {
      g.contractDay = g.steps.day
      r.loot.gold += 25
      notes.push('Заказ дня принёс ещё 25 монет.')
    }
  }
  g.inventory = sum(g.inventory, r.loot)
  g.summary = {
    title: won ? 'Победа' : failed ? 'Удалось ускользнуть' : 'Снова дома',
    detail: won ? [a.boss + ' повержен.', ...notes].join(' ') : 'Опыт и всё найденное в пути сохранены.',
    loot: r.loot,
    walked: r.walked,
    log: r.log,
  }
  g.lastTrip = g.summary
  g.route = undefined
  g.fight = undefined
}
function credit(g: Game, total: number) {
  if (!Number.isSafeInteger(total) || total <= g.steps.raw) return
  const delta = total - g.steps.raw
  const eligible = Math.max(0, Math.min(delta, dailyLimit(g) - g.steps.credited))
  const accepted = Math.min(eligible, bankLimit(g) - g.steps.bank + remaining(g))
  g.steps.raw = total
  g.steps.total += delta
  g.steps.credited += eligible
  g.steps.bank += accepted
  if (g.mission && missionLeft(g) > 0) g.mission.steps += accepted
  if (accepted > 0) g.playDays = add(g.playDays, g.steps.day)
  travel(g)
}
function tick(g: Game, now: number) {
  g.clock.now = Math.max(now, g.clock.now)
  const day = dateKey(g.clock.now)
  if (day > g.steps.day) g.steps = { ...g.steps, day, raw: 0, credited: 0 }
}
function claim(g: Game) {
  if (!g.mission || missionLeft(g) > 0) return
  const job = g.mission.job
  if (job === 'scout') clue(g, 'mira')
  g.inventory = sum(g.inventory, jobs[job].reward)
  g.mission = undefined
}

// Keep the reducer deterministic so the same action also works in a restored webview.
export function reduce(state: Game, action: Action): Game {
  const g: Game = {
    ...state,
    region: state.region && { ...state.region, trip: state.region.trip && { ...state.region.trip } },
    forest: state.forest && { ...state.forest, loot: { ...state.forest.loot } },
    prologue: state.prologue && { ...state.prologue },
    clock: { ...state.clock },
    steps: { ...state.steps },
    inventory: { ...state.inventory },
    visits: { ...state.visits },
    mission: state.mission && { ...state.mission },
    route: state.route && { ...state.route, log: [...state.route.log] },
  }
  const r = g.route
  if (action.type === 'region') return actRegion(g, action) ? g : state
  if (g.region?.trip && (action.type === 'forest' || action.type === 'story')) return state
  if (action.type === 'forest') return actForest(g, action) ? g : state
  if (g.forest && g.forest.stage !== 'map' && action.type === 'story') return state
  if (g.prologue && !['story', 'clock', 'skip', 'walk', 'read'].includes(action.type)) return state
  switch (action.type) {
    case 'story': {
      if (!g.prologue) return state
      const next = playScene(g.prologue, action)
      if (next === g.prologue) return state
      g.prologue = next
      travel(g)
      break
    }
    case 'clock':
      tick(g, action.now + g.clock.offset)
      break
    case 'skip':
      if (action.hours <= 0 || !Number.isFinite(action.hours)) return state
      g.clock.offset += action.hours * hour
      tick(g, g.clock.now + action.hours * hour)
      break
    case 'walk':
      credit(g, g.steps.raw + action.amount)
      break
    case 'read':
      if (action.date === g.steps.day) credit(g, action.total)
      break
    case 'ring':
      if (g.intro !== 'bell') return state
      g.intro = 'ferry'
      break
    case 'settle':
      if (g.intro !== 'ferry') return state
      g.intro = 'home'
      shard(g, 'bell')
      break
    case 'leave':
      if (r || g.summary || g.intro !== 'home' || (action.area === 'deep' && !deepOpen(g))) return state
      g.route = {
        area: action.area,
        stage: 'start',
        advanced: 0,
        branch: 0,
        dangerRoll: action.roll,
        log: [],
        loot: empty(),
        walked: 0,
        variant: g.visits[action.area]++ % 2 ? 1 : 0,
      }
      travel(g)
      break
    case 'choose':
      if (r?.stage !== 'fork') return state
      r.branch = action.branch
      r.chance = success(g, r.area)
      r.stage = 'branch'
      travel(g)
      break
    case 'retreat':
      if (r) finish(g, r, false, r.stage === 'rescue')
      break
    case 'collect':
      claim(g)
      break
    case 'dismiss':
      g.summary = undefined
      break
    case 'buy':
      if (r || g.intro !== 'home' || deepOpen(g) || g.inventory.gold < mapPrice) return state
      g.inventory.gold -= mapPrice
      clue(g, 'map')
      break
    case 'evolve':
      if (!g.fight) g.evolution = advanceHeroEvolution(g.evolution)
      break
    case 'upgrade': {
      const cost = upgradeCost(g)
      if (r || g.forge >= 3 || !affordable(g, cost)) return state
      g.inventory = {
        wood: g.inventory.wood - cost.wood,
        ore: g.inventory.ore - cost.ore,
        gold: g.inventory.gold - cost.gold,
      }
      g.forge++
      break
    }
    case 'send':
      if (g.mission || g.intro !== 'home' || r) return state
      g.mission = { job: action.job, started: g.clock.now, steps: 0 }
      break
    case 'fight':
      if (!r || (r.stage !== 'boss' && r.stage !== 'rescue') || g.fight?.hearts) return state
      g.fight =
        r.stage === 'boss'
          ? startFight('boss', areas[r.area].hp, r.area, g.visits[r.area] - 1)
          : startFight('rescue', 5, r.area, g.visits[r.area] - 1)
      break
    case 'attack':
      if (!r || !g.fight) return state
      g.fight = attack(g.fight, action.path, action.shield, bonus(g, r.area))
      if (g.fight.hp <= 0) {
        if (g.fight.kind === 'boss') finish(g, r, true)
        else {
          g.fight = undefined
          r.log.push('Тень отбила атаку.')
          arrive(g, r, areas[r.area].fork[r.branch])
          travel(g)
        }
      } else if (!g.fight.hearts && g.fight.kind === 'rescue') finish(g, r, false, true)
      break
  }
  return g
}
