import type { Game } from './game.ts'
import { advanceHeroEvolution, grantEvolutionShards } from '../game/evolution.ts'
import { createCombat, combatTurn, validCombat, isRiverSkill, type CombatAction, type CombatBattle, type CombatTactic, type EncounterId, type RiverSkill } from './regionCombat.ts'

export const regionRoutes = {
  backwater: { title: 'Речная заводь', points: [
    { id: 'inlet', label: 'Устье ручья', cost: 0, detail: 'Ручей выходит к широкой реке. Из-под досок у берега доносится стук.' },
    { id: 'crossing', label: 'Старая переправа', cost: 1400, detail: 'Нечто приподнимает доску. Из-под неё выбирается маленький каменный зверёк.' },
    { id: 'trail', label: 'Сухая тропа', cost: 1600, detail: 'Кремень показывает цепочку плоских камней. Сухая тропа уходит вдоль скал.' },
  ] },
  terrace: { title: 'Каменная терраса', points: [
    { id: 'rise', label: 'Подъём', cost: 0, detail: 'Между деревьями видны ступени, высеченные в скале.' },
    { id: 'wall', label: 'Старый фундамент', cost: 1300, detail: 'Среди осыпавшихся стен сохранился след старой дороги.' },
    { id: 'overlook', label: 'Смотровой край', cost: 1700, detail: 'С высоты видны старая башня и проход в хребте. Но путь к башне снизу не различить.' },
  ] },
  watch: { title: 'Старый дозор', points: [
    { id: 'gate', label: 'Ворота дозора', cost: 0, detail: 'Тропа Кремня выводит к башне, замеченной с террасы.' },
    { id: 'seal', label: 'Камень с солнцем', cost: 1800, detail: 'На камне выбито солнце. Нечто узнаёт знак на плаще мужчины, даже если не вернулось за застёжкой.' },
    { id: 'summit', label: 'Верхняя площадка', cost: 2200, detail: 'Пустые доспехи с потемневшим солнцем преграждают путь. Из-под забрала мерцает огонь. Приказ давно некому отменить.' },
  ] },
} as const
export type RegionId = keyof typeof regionRoutes
export type Region = {
  rev: number
  trail: boolean
  overlook: boolean
  companion: boolean
  boss: boolean
  evolved: boolean
  outside: boolean
  tactic?: CombatTactic
  reserve?: RiverSkill
  trip?: { id: RegionId; point: number; remaining: number }
  battle?: CombatBattle
  note?: string
}
export type RegionAction = { type: 'region'; rev: number } & (
  { do: 'enter'; id: RegionId } | { do: 'advance' | 'home' | 'resolve' | 'evolve' | 'exit' } |
  { do: 'turn'; move: CombatAction } | { do: 'tactic'; tactic: CombatTactic } | { do: 'reserve'; reserve: RiverSkill }
)
export const freshRegion = (): Region => ({
  rev: 0, trail: false, overlook: false, companion: false, boss: false, evolved: false, outside: false,
})
export function validRegion(r: Region) {
  if (!r || !Number.isSafeInteger(r.rev) || r.rev < 0) return false
  if (![r.trail, r.overlook, r.companion, r.boss, r.evolved, r.outside].every(x => typeof x === 'boolean')) return false
  if ((r.outside && !r.evolved) || (r.evolved && !r.boss) || (r.trail && !r.companion)) return false
  if (r.tactic !== undefined && !['balanced', 'aggressive', 'guarded'].includes(r.tactic)) return false
  if (r.reserve !== undefined && !isRiverSkill(r.reserve)) return false
  const t = r.trip
  if (t && (!Object.hasOwn(regionRoutes, t.id) || !Number.isSafeInteger(t.point) || t.point < 0 || t.point > 2 ||
    !Number.isSafeInteger(t.remaining) || t.remaining < 0 || t.remaining > regionRoutes[t.id].points[t.point].cost)) return false
  return !r.battle || (!!t && !t.remaining && validCombat(r.battle) && r.battle.id === encounter(t.id, t.point))
}
export const watchOpen = (r: Region) => r.trail && r.overlook
export const regionRemaining = (g: Game) => g.region?.trip?.remaining ?? 0
const encounter = (id: RegionId, point: number): EncounterId | undefined =>
  id === 'watch' ? point === 2 ? 'watchman' : undefined : point === 1 ? id : undefined

export function travelRegion(g: Game) {
  const r = g.region
  const t = r?.trip
  if (!r || !t || t.remaining <= 0) return
  const n = Math.min(t.remaining, g.steps.bank)
  if (!n) return
  g.steps.bank -= n
  g.steps.spent += n
  t.remaining -= n
  r.rev++
  if (t.remaining) return
  const id = encounter(t.id, t.point)
  if (id && !(t.id === 'backwater' && r.companion) && !(t.id === 'terrace' && r.overlook) && !(t.id === 'watch' && r.boss)) r.battle = createCombat(id, r.companion, r.tactic, r.reserve)
  else if (t.id === 'backwater' && t.point === 2) r.trail = true
  else if (t.id === 'terrace' && t.point === 2) r.overlook = true
}
export function actRegion(g: Game, a: RegionAction) {
  const r = g.region ?? freshRegion()
  if (!g.forest?.open || g.forest.stage !== 'map' || g.prologue?.scene !== 'world' || a.rev !== r.rev) return false
  const t = r.trip
  g.region = r
  switch (a.do) {
    case 'tactic':
      if (t || !['balanced', 'aggressive', 'guarded'].includes(a.tactic)) return false
      r.tactic = a.tactic
      break
    case 'reserve':
      if (t || !isRiverSkill(a.reserve)) return false
      r.reserve = a.reserve
      break
    case 'enter':
      if (t || !Object.hasOwn(regionRoutes, a.id)) return false
      if (a.id === 'watch' && !watchOpen(r)) return false
      r.trip = { id: a.id, point: 0, remaining: 0 }
      r.note = undefined
      break
    case 'advance':
      if (!t || t.point >= 2 || t.remaining || r.battle) return false
      t.point++
      t.remaining = regionRoutes[t.id].points[t.point].cost
      travelRegion(g)
      break
    case 'home':
      if (!t || r.battle) return false
      r.trip = undefined
      break
    case 'turn': {
      if (!r.battle || r.battle.result !== 'ongoing') return false
      const next = combatTurn(r.battle, a.move)
      if (next === r.battle) return false
      r.battle = next
      break
    }
    case 'resolve':
      if (!t || !r.battle || r.battle.result === 'ongoing') return false
      if (r.battle.result === 'loss') {
        r.trip = undefined
        r.note = 'Нечто вернулось в пещеру. Найденные зацепки сохранены; вылазку можно повторить.'
      } else if (t.id === 'backwater') {
        r.companion = true
      } else if (t.id === 'watch' && !r.boss) {
        g.evolution = grantEvolutionShards(g.evolution, 1, 'podgorye-watchman')
        r.boss = true
        r.note = 'Доспехи опустели. Остаток души, державший Часового на посту, стал осколком. Его можно вложить в эволюцию.'
      }
      r.battle = undefined
      break
    case 'evolve': {
      if (!r.boss || r.evolved || r.battle) return false
      if (g.evolution.stage === 'nothing') {
        const next = advanceHeroEvolution(g.evolution)
        if (next === g.evolution) return false
        g.evolution = next
      }
      r.evolved = true
      r.note = 'Нечто готово покинуть Подгорье. За хребтом видна дорога в другие земли.'
      break
    }
    case 'exit':
      if (!r.evolved || r.outside) return false
      r.outside = true
      r.trip = undefined
      r.note = 'Подгорье теперь отмечено как Дом на карте мира.'
      break
  }
  r.rev++
  return true
}
