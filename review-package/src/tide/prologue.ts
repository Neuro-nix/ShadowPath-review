import type { Game } from './game.ts'

export const trail = [
  { name: 'Солнечная поляна', cost: 100, x: 46, y: 66 },
  { name: 'Старое дерево', cost: 200, x: 72, y: 46 },
  { name: 'Скальный уступ', cost: 300, x: 43, y: 23 },
]
export const trailLength = trail.reduce((sum, point) => sum + point.cost, 0)
export const branches = ['stream', 'grotto'] as const
export type Branch = (typeof branches)[number]
export type Scene =
  | 'wake'
  | 'move'
  | 'fork'
  | Branch
  | 'reflection'
  | 'mushroom'
  | 'hall'
  | 'dodge'
  | 'catch'
  | 'won'
  | 'legs'
  | 'surface'
  | 'path'
  | 'summit'
  | 'world'
export type Prologue = {
  scene: Scene
  found: Branch[]
  position: 'stone' | Branch | 'exit'
  legs: boolean
  hint: boolean
  walked: number
}
export type StoryAction = {
  type: 'story'
  from: Scene
  choice: 'next' | Branch | 'left' | 'right' | 'shield' | 'snare' | 'evolve' | 'explore' | 'back'
}
export function newPrologue(): Prologue {
  return { scene: 'wake', found: [], position: 'stone', legs: false, hint: false, walked: 0 }
}

export function validPrologue(p: Prologue) {
  return (
    p &&
    Object.hasOwn(successors, p.scene) &&
    Array.isArray(p.found) &&
    p.found.every((b) => branches.includes(b)) &&
    ['stone', 'stream', 'grotto', 'exit'].includes(p.position) &&
    typeof p.legs === 'boolean' &&
    Number.isInteger(p.walked) &&
    p.walked >= 0 &&
    p.walked <= trailLength &&
    (p.scene !== 'path' || p.walked < trailLength)
  )
}

export function advanceTrail(p: Prologue, steps: Game['steps']) {
  if (p.scene !== 'path') return
  const distance = Math.min(steps.bank, trailLength - p.walked)
  steps.spent += distance
  steps.bank -= distance
  p.walked += distance
  if (p.walked === trailLength) p.scene = 'summit'
}

// Each action identifies the frame the player saw. A stale tap cannot advance the next scene.
const successors: Record<Scene, Partial<Record<StoryAction['choice'], Scene>>> = {
  wake: { next: 'move' },
  move: { next: 'fork' },
  fork: { stream: 'stream', grotto: 'grotto', next: 'hall', back: 'surface' },
  stream: { next: 'reflection' },
  grotto: { next: 'mushroom' },
  reflection: { next: 'fork' },
  mushroom: { next: 'fork' },
  hall: { next: 'dodge' },
  dodge: { left: 'dodge', right: 'catch' },
  catch: { shield: 'catch', snare: 'won' },
  won: { evolve: 'legs' },
  legs: { next: 'surface' },
  surface: { next: 'path', explore: 'fork' },
  path: { back: 'surface' },
  summit: { next: 'world' },
  world: { explore: 'fork' },
}

export function playScene(p: Prologue, action: StoryAction): Prologue {
  if (action.from !== p.scene) return p
  const { choice } = action
  let scene = successors[p.scene][choice]
  if (!scene) return p
  if (p.scene === 'fork') {
    if (choice === 'next' && (!p.found.length || p.legs)) return p
    if (choice === 'back') {
      if (!p.legs) return p
      if (p.walked === trailLength) scene = 'world'
    }
    if ((choice === 'stream' || choice === 'grotto') && p.found.includes(choice)) return p
  }
  if (p.scene === 'path' && p.walked > 0) return p
  const next = { ...p, scene, hint: scene === p.scene }
  if (scene === 'stream' || scene === 'grotto') next.position = scene
  if (p.scene === 'stream' || p.scene === 'grotto') next.found = [...p.found, p.scene]
  if (scene === 'legs') next.legs = true
  if (scene === 'surface' || choice === 'explore') next.position = 'exit'
  return next
}
