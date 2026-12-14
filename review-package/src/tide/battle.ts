import type { Area } from './lands.ts'

// The run owns the cursor between turns. A gesture only becomes a turn on release.
export type Fight = {
  area?: Area
  visit?: number
  kind: 'boss' | 'rescue'
  hp: number
  max: number
  hearts: number
  position: number
  turn: number
  shieldUsed: boolean
  last: { damage: number; protected: boolean; hit: boolean } | null
}

export const rocks = [0, 9, 18, 20]
export const maxMoves = 5
export const firstBoard = [3, 6, 16, 17, 19]
export const startFight = (kind: Fight['kind'], hp: number, area: Area = 'edge', visit = 0): Fight => ({
  area,
  visit,
  kind,
  hp,
  max: hp,
  hearts: 3,
  position: 22,
  turn: 1,
  shieldUsed: false,
  last: null,
})
export const adjacent = (from: number, to: number) =>
  Math.abs((from % 5) - (to % 5)) + Math.abs(Math.floor(from / 5) - Math.floor(to / 5)) === 1

export function extend(path: number[], i: number) {
  if (!Number.isInteger(i) || i < 0 || i >= 25 || rocks.includes(i)) return path
  if (path[path.length - 2] === i) return path.slice(0, -1)
  if (path.length > maxMoves || path.includes(i) || !adjacent(path[path.length - 1], i)) return path
  return [...path, i]
}

export function board(f: Fight) {
  const cycle = f.turn + (f.visit ?? 0)
  const vertical = f.area === 'harbor' ? false : cycle % 2 === 0
  const lane = 1 + (cycle % 3)
  const danger = Array.from({ length: 5 }, (_, n) => (vertical ? lane + n * 5 : lane * 5 + n))
  if (f.area === 'deep' && f.kind === 'boss') {
    for (let j = 0; j < 5; j++) {
      const cross = vertical ? 5 * (4 - lane) + j : 4 - lane + 5 * j
      if (!danger.includes(cross)) danger.push(cross)
    }
  }
  if (f.turn === 1) return { danger, gems: firstBoard }
  const available = Array.from({ length: 25 }, (_, n) => n).filter(
    (n) => n !== f.position && !rocks.includes(n),
  )
  const gems = available.filter((n) => adjacent(f.position, n)).slice(0, 1)
  for (let j = 0; gems.length < 5; j++) {
    const n = available[(cycle * 7 + j * 9) % available.length]
    if (!gems.includes(n)) gems.push(n)
  }
  return { danger, gems }
}

export function attack(f: Fight, path: number[], shield: boolean, bonus: number): Fight {
  if (f.hearts <= 0 || path.length < 2 || path[0] !== f.position || path.length > maxMoves + 1) return f
  if (path.some((n, i) => i > 0 && extend(path.slice(0, i), n).length !== i + 1)) return f
  const position = path[path.length - 1]
  const { gems, danger } = board(f)
  const count = gems.filter((g) => path.includes(g)).length
  const damage = Math.min(f.hp, count ? count + bonus : 0)
  const targeted = danger.includes(position) && damage < f.hp
  const blocked = targeted && shield && !f.shieldUsed
  const hit = targeted && !blocked
  return {
    ...f,
    position,
    hp: f.hp - damage,
    turn: f.turn + 1,
    shieldUsed: f.shieldUsed || blocked,
    hearts: f.hearts - Number(hit),
    last: { damage, protected: blocked, hit },
  }
}
