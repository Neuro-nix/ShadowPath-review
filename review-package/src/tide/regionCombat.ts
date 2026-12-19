export type EncounterId = 'backwater' | 'terrace' | 'watchman'
export type CombatAction = 'attack' | 'cover' | 'auto'
export type CombatTactic = 'balanced' | 'aggressive' | 'guarded'
export type CombatResult = 'ongoing' | 'win' | 'loss'
export type CombatBattle = {
  version: 1
  id: EncounterId
  companion: boolean
  tactic: CombatTactic
  round: number
  heroHp: number
  heroMax: number
  enemyHp: number
  enemyMax: number
  shield: number
  result: CombatResult
  log: string[]
}
export const encounterNames: Record<EncounterId, string> = {
  backwater: 'Тинный ползун',
  terrace: 'Каменный страж',
  watchman: 'Последний часовой',
}
const enemyMax: Record<EncounterId, number> = { backwater: 12, terrace: 17, watchman: 26 }
export type CombatIntent = {
  title: string
  detail: string
  damage: number
  armor: number
  multiplier: number
  kind: 'attack' | 'guard' | 'windup' | 'heavy' | 'recover'
}
export function intent(b: CombatBattle): CombatIntent {
  if (b.id === 'watchman') {
    switch (b.round % 3) {
      case 0: return { title: 'Поднимает меч', detail: 'На груди вспыхнул солнечный знак. Часовой готовит мощный удар.', damage: 0, armor: 3, multiplier: 1, kind: 'windup' }
      case 1: return { title: 'Солнечный приговор', detail: 'Меч поднят для тяжёлого удара! Укрытие полностью защитит Нечто.', damage: 10, armor: 2, multiplier: 1, kind: 'heavy' }
      default: return { title: 'Распахнутая броня', detail: 'Часовой опускает клинок и восстанавливается. Солнечный знак открыт — двойной урон.', damage: 0, armor: 0, multiplier: 2, kind: 'recover' }
    }
  }
  if (b.id === 'backwater') {
    return [
      { title: 'Прыжок из воды', detail: 'Ползун сжимается перед внезапным выпадом.', damage: 5, armor: 0, multiplier: 1, kind: 'attack' },
      { title: 'Прячется в тине', detail: 'Толстый слой тины ослабляет удар. Ползун пока не атакует.', damage: 0, armor: 2, multiplier: 1, kind: 'guard' },
      { title: 'Обнажает мягкий бок', detail: 'Ползун уязвим после рывка.', damage: 2, armor: 0, multiplier: 2, kind: 'recover' },
    ][b.round % 3] as CombatIntent
  }
  return [
    { title: 'Каменная стойка', detail: 'Страж прикрывается плитой и готовится толкнуть.', damage: 3, armor: 3, multiplier: 1, kind: 'guard' },
    { title: 'Обвал', detail: 'Тяжёлая глыба нависла над Нечто — лучше укрыться.', damage: 8, armor: 1, multiplier: 1, kind: 'heavy' },
    { title: 'Ослабленная кладка', detail: 'Плиты разошлись; самое время атаковать.', damage: 0, armor: 0, multiplier: 2, kind: 'recover' },
  ][b.round % 3] as CombatIntent
}
export function createCombat(id: EncounterId, companion = false, tactic: CombatTactic = 'balanced'): CombatBattle {
  return { version: 1, id, companion, tactic, round: 0, heroHp: 20, heroMax: 20, enemyHp: enemyMax[id], enemyMax: enemyMax[id], shield: 0, result: 'ongoing', log: ['Нечто встречает врага.'] }
}
export function validCombat(value: unknown): value is CombatBattle {
  if (!value || typeof value !== 'object') return false
  const b = value as CombatBattle
  return b.version === 1 && Object.hasOwn(encounterNames, b.id) &&
    typeof b.companion === 'boolean' && ['balanced', 'aggressive', 'guarded'].includes(b.tactic) &&
    [b.round, b.heroHp, b.heroMax, b.enemyHp, b.enemyMax, b.shield].every(n=> Number.isSafeInteger(n) && n >= 0) &&
    b.heroMax === 20 && b.heroHp <= b.heroMax && b.enemyMax === enemyMax[b.id] && b.enemyHp <= b.enemyMax && b.shield <= 3 &&
    ['ongoing','win','loss'].includes(b.result) && Array.isArray(b.log) && b.log.length <= 8 && b.log.every(s=>typeof s === 'string') &&
    (b.result === 'ongoing' ? b.heroHp > 0 && b.enemyHp > 0 : b.result === 'win' ? b.enemyHp === 0 && b.heroHp > 0 : b.heroHp === 0 && b.enemyHp > 0)
}
export function autoChoice(b: CombatBattle): 'attack' | 'cover' {
  const i = intent(b)
  if (i.kind === 'recover' || i.damage === 0) return 'attack'
  if (Math.max(0, 5 * i.multiplier - i.armor) >= b.enemyHp) return 'attack'
  const threshold = b.tactic === 'aggressive' ? 10 : b.tactic === 'guarded' ? 3 : 7
  return i.damage - b.shield >= threshold || i.damage - b.shield >= b.heroHp ? 'cover' : 'attack'
}
export function combatTurn(b: CombatBattle, action: CombatAction): CombatBattle {
  if (b.result !== 'ongoing' || !['attack','cover','auto'].includes(action)) return b
  const i = intent(b)
  const move = action === 'auto' ? autoChoice(b) : action
  const events: string[] = []
  const raw = move === 'attack' ? Math.max(1, 5 * i.multiplier - i.armor) : 0
  let enemyHp = Math.max(0, b.enemyHp - raw)
  let heroHp = b.heroHp
  let shield = 0
  events.push(move === 'attack' ? 'Нечто наносит ' + raw + ' урона.' : 'Нечто уходит под укрытие.')
  // Companion acts on its own. During a dangerous hit it provides a small barrier, otherwise chips at exposed foes.
  const guard = b.companion && i.damage >= 4 ? 3 : 0
  if (enemyHp > 0 && b.companion && guard) events.push('Кремень ставит щит: 3 блока.')
  if (enemyHp > 0 && b.companion && !guard) {
    enemyHp = Math.max(0, enemyHp - 1)
    events.push('Кремень наносит 1 урона.')
  }
  if (enemyHp > 0) {
    const incoming = Math.max(0, i.damage - b.shield - guard - (move === 'cover' ? 10 : 0))
    heroHp = Math.max(0, heroHp - incoming)
    if (incoming) events.push(encounterNames[b.id] + ' наносит ' + incoming + ' урона.')
    else if (i.damage) events.push('Удар отражён.')
    else events.push('Враг готовит следующий ход.')
    shield = move === 'cover' && i.kind !== 'heavy' ? 3 : 0
  }
  return { ...b, heroHp, enemyHp, shield, round:b.round+1, result: enemyHp === 0 ? 'win' : heroHp === 0 ? 'loss' : 'ongoing', log:events.slice(-8) }
}

