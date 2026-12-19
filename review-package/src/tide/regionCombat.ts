export type EncounterId = 'backwater' | 'terrace' | 'watchman'
export const riverSkills = {
  snare: { label: 'Теневой захват', short: 'Срывает рывок', cooldown: 2 },
  pierce: { label: 'Прокол тенью', short: 'Пробивает тину', cooldown: 0 },
  mend: { label: 'Сбор тени', short: 'Восстанавливает силы', cooldown: 2 },
} as const
export type RiverSkill = keyof typeof riverSkills
export type CombatMove = 'attack' | 'cover' | RiverSkill
export type CombatAction = CombatMove | 'auto'
export const isRiverSkill = (key: unknown): key is RiverSkill => typeof key === 'string' && Object.hasOwn(riverSkills, key)
export const riverLoadout = (reserve: RiverSkill = 'mend') => (Object.keys(riverSkills) as RiverSkill[]).filter(skill => skill !== reserve)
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
  reserve?: RiverSkill
  rest?: Partial<Record<RiverSkill, number>>
  last?: { move: CombatMove; incoming: number; impact: number; stopped: boolean }
}
export const encounterNames: Record<EncounterId, string> = {
  backwater: 'Тинный ползун',
  terrace: 'Каменный страж',
  watchman: 'Последний часовой',
}
const enemyMax: Record<EncounterId, number> = { backwater: 22, terrace: 17, watchman: 26 }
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
      case 0: return { title: 'Поднимает меч', detail: 'Займи позицию за обломками, чтобы ударить из тени во время вспышки.', damage: 0, armor: 3, multiplier: 1, kind: 'windup' }
      case 1: return { title: 'Солнечный приговор', detail: b.shield ? 'Из тени можно достать знак. Выйдешь из укрытия — получишь часть удара.' : 'За обломками вспышка не достанет. После неё броня раскроется.', damage: 10, armor: b.shield ? -3 : 2, multiplier: 1, kind: 'heavy' }
      default: return { title: 'Распахнутая броня', detail: 'Клинок опущен. Один ход на удар по открытому солнцу.', damage: 0, armor: 0, multiplier: 2, kind: 'recover' }
    }
  }
  if (b.id === 'backwater') {
    return [
      { title: 'Сжимается перед рывком', detail: 'Лапы упёрлись в доски, тело подалось назад. Ползун вот-вот бросится вперёд.', damage: 7, armor: 0, multiplier: 1, kind: 'heavy' },
      { title: 'Уходит в тину', detail: 'Над водой остаётся только панцирь. Сквозь тину достанет не всякий удар.', damage: 0, armor: 4, multiplier: 1, kind: 'guard' },
      { title: 'Выставляет мягкий бок', detail: 'Ползун завалился на бок и скребёт когтями по доскам. Сейчас он уязвим.', damage: 2, armor: 0, multiplier: 2, kind: 'recover' },
    ][b.round % 3] as CombatIntent
  }
  return [
    { title: 'Каменная стойка', detail: 'Страж прикрывается плитой и готовится толкнуть.', damage: 3, armor: 3, multiplier: 1, kind: 'guard' },
    { title: 'Обвал', detail: 'Тяжёлая глыба нависла над Нечто — лучше укрыться.', damage: 8, armor: 1, multiplier: 1, kind: 'heavy' },
    { title: 'Ослабленная кладка', detail: 'Плиты разошлись; самое время атаковать.', damage: 0, armor: 0, multiplier: 2, kind: 'recover' },
  ][b.round % 3] as CombatIntent
}
export function createCombat(id: EncounterId, companion = false, tactic: CombatTactic = 'balanced', reserve?: RiverSkill): CombatBattle {
  return { version: 1, id, companion, tactic, round: 0, heroHp: 20, heroMax: 20, enemyHp: enemyMax[id], enemyMax: enemyMax[id], shield: 0, result: 'ongoing', log: [id === 'backwater' ? 'Вода вспучилась у самой переправы.' : 'Нечто встречает врага.'], ...(id === 'backwater' && reserve ? { reserve } : {}) }
}
export function validCombat(value: unknown): value is CombatBattle {
  if (!value || typeof value !== 'object') return false
  const b = value as CombatBattle
  return b.version === 1 && Object.hasOwn(encounterNames, b.id) &&
    typeof b.companion === 'boolean' && ['balanced', 'aggressive', 'guarded'].includes(b.tactic) &&
    [b.round, b.heroHp, b.heroMax, b.enemyHp, b.enemyMax, b.shield].every(n=> Number.isSafeInteger(n) && n >= 0) &&
    b.heroMax === 20 && b.heroHp <= b.heroMax && (b.enemyMax === enemyMax[b.id] || (b.id === 'backwater' && b.enemyMax === 12)) && b.enemyHp <= b.enemyMax && b.shield <= 3 &&
    (b.reserve === undefined || (b.id === 'backwater' && isRiverSkill(b.reserve))) &&
    (b.rest === undefined || (b.id === 'backwater' && b.rest !== null && typeof b.rest === 'object' && !Array.isArray(b.rest) &&
      Object.entries(b.rest).every(([skill,n]) => isRiverSkill(skill) && Number.isInteger(n) && n >= 0 && n <= riverSkills[skill].cooldown))) &&
    (b.last === undefined || (b.last !== null && typeof b.last === 'object' &&
      (b.last.move === 'attack' || b.last.move === 'cover' || (b.id === 'backwater' && isRiverSkill(b.last.move))) &&
      Number.isSafeInteger(b.last.incoming) && b.last.incoming >= 0 && Number.isSafeInteger(b.last.impact) && b.last.impact >= 0 &&
      typeof b.last.stopped === 'boolean')) &&
    ['ongoing','win','loss'].includes(b.result) && Array.isArray(b.log) && b.log.length <= 8 && b.log.every(s=>typeof s === 'string') &&
    (b.result === 'ongoing' ? b.heroHp > 0 && b.enemyHp > 0 : b.result === 'win' ? b.enemyHp === 0 && b.heroHp > 0 : b.heroHp === 0 && b.enemyHp > 0)
}
export function skillReady(b: CombatBattle, move: RiverSkill) {
  return b.id === 'backwater' && riverLoadout(b.reserve).includes(move) && !b.rest?.[move]
}
export function damageFor(i: CombatIntent, move: CombatMove) {
  if (move === 'attack') return Math.max(1, 5 * i.multiplier - i.armor)
  if (move === 'pierce') return i.kind === 'guard' ? 6 : 4
  if (move === 'snare') return Math.max(1, 3 - i.armor)
  return 0
}
export function exposedDamage(b: CombatBattle) {
  const i = intent(b)
  return Math.max(0, i.damage - b.shield - (b.companion && i.damage >= 4 ? 3 : 0))
}
export function autoChoice(b: CombatBattle): CombatMove {
  const i = intent(b)
  if (b.id === 'watchman') {
    if (damageFor(i,'attack') >= b.enemyHp || i.kind === 'recover') return 'attack'
    if (i.kind === 'windup') return b.tactic === 'guarded' || b.heroHp <= (b.companion ? 4 : 7) ? 'attack' : 'cover'
    const cost = exposedDamage(b)
    return b.heroHp > cost && (b.tactic === 'aggressive' || (b.tactic === 'balanced' && b.shield && b.heroHp - cost >= 10)) ? 'attack' : 'cover'
  }
  if (b.id === 'backwater') {
    if (damageFor(i,'attack') >= b.enemyHp) return 'attack'
    if (skillReady(b,'pierce') && damageFor(i,'pierce') >= b.enemyHp) return 'pierce'
    if (i.kind === 'heavy') {
      if (b.tactic === 'aggressive' && b.heroHp >= 14) return 'attack'
      if (skillReady(b,'snare')) return 'snare'
      return 'cover'
    }
    if (i.kind === 'guard') {
      if (b.heroHp <= (b.tactic === 'guarded' ? 16 : 12) && skillReady(b,'mend')) return 'mend'
      if (skillReady(b,'pierce')) return 'pierce'
    }
    return 'attack'
  }
  if (i.kind === 'recover' || i.damage === 0) return 'attack'
  if (Math.max(0, 5 * i.multiplier - i.armor) >= b.enemyHp) return 'attack'
  const threshold = b.tactic === 'aggressive' ? 10 : b.tactic === 'guarded' ? 3 : 7
  return i.damage - b.shield >= threshold || i.damage - b.shield >= b.heroHp ? 'cover' : 'attack'
}
export function combatTurn(b: CombatBattle, action: CombatAction): CombatBattle {
  if (b.result !== 'ongoing' || !(action === 'attack' || action === 'cover' || action === 'auto' || (isRiverSkill(action) && skillReady(b, action)))) return b
  const i = intent(b)
  const move = action === 'auto' ? autoChoice(b) : action
  const events: string[] = []
  const raw = damageFor(i, move)
  let enemyHp = Math.max(0, b.enemyHp - raw)
  let heroHp = b.heroHp
  let shield = 0
  const stopped = move === 'snare' && i.kind === 'heavy' && b.id === 'backwater' && enemyHp > 0
  if (move === 'mend') heroHp = Math.min(b.heroMax, heroHp + 5)
  const actionLines: Record<CombatMove, string> = {
    attack: 'Нечто бьёт тенью: ' + raw + ' урона.',
    cover: b.id === 'watchman' ? 'Нечто скользит за обломки.' : b.id === 'backwater' ? 'Нечто юркает за опору моста.' : 'Нечто уходит под укрытие.',
    snare: stopped ? 'Теневой захват стягивает лапы ползуна. Рывок сорван.' : 'Нечто стягивает врага тенью: ' + raw + ' урона.',
    pierce: i.kind === 'guard' ? 'Тень прошивает тину: ' + raw + ' урона.' : 'Нечто пронзает врага тенью: ' + raw + ' урона.',
    mend: 'Нечто собирает рассеянную тень: +' + (heroHp - b.heroHp) + ' к здоровью.',
  }
  events.push(actionLines[move])
  // Companion acts on its own. During a dangerous hit it provides a small barrier, otherwise chips at exposed foes.
  const guard = b.companion && i.damage >= 4 ? 3 : 0
  if (enemyHp > 0 && b.companion && guard) events.push('Кремень ставит щит: 3 блока.')
  if (enemyHp > 0 && b.companion && !guard) {
    enemyHp = Math.max(0, enemyHp - 1)
    events.push('Кремень наносит 1 урона.')
  }
  let incoming = 0
  if (enemyHp > 0) {
    incoming = stopped ? 0 : Math.max(0, exposedDamage(b) - (move === 'cover' ? 10 : 0))
    heroHp = Math.max(0, heroHp - incoming)
    if (incoming) events.push(encounterNames[b.id] + ' наносит ' + incoming + ' урона.')
    else if (i.damage && !stopped) events.push('Удар отражён.')
    else if (!stopped) events.push('Враг готовит следующий ход.')
    shield = move === 'cover' && i.kind !== 'heavy' ? 3 : 0
  }
  const rest = b.id === 'backwater' ? Object.fromEntries((Object.keys(riverSkills) as RiverSkill[]).map(key =>
    [key, key === move ? riverSkills[key].cooldown : Math.max(0, (b.rest?.[key] ?? 0) - 1)])) : undefined
  const last = { move, incoming, stopped, impact: Math.min(raw, b.enemyHp) }
  return { ...b, ...(rest ? { rest, last } : b.id === 'watchman' ? { last } : {}), heroHp, enemyHp, shield, round:b.round+1, result: enemyHp === 0 ? 'win' : heroHp === 0 ? 'loss' : 'ongoing', log:events.slice(-8) }
}
