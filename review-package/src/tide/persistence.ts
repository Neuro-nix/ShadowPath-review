import { Capacitor } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'
import { initial, reduce, type Game } from './game'
import { normalizeHeroEvolution } from '../game/evolution'

export const native = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios'
const key = 'shadow-path-tide-1' + (native ? '-native' : '-demo')
export async function load(): Promise<{ game: Game; warning?: string }> {
  const now = Date.now()
  try {
    const data = native ? (await Preferences.get({ key })).value : localStorage.getItem(key)
    if (!data) return { game: initial(now) }
    const parsed = JSON.parse(data) as Game
    if (
      parsed.version !== 1 ||
      !parsed.steps ||
      !Array.isArray(parsed.playDays) ||
      !parsed.visits ||
      !parsed.inventory ||
      !parsed.clock ||
      !parsed.clues ||
      !parsed.clears ||
      (parsed.fight && !parsed.route)
    )
      throw Error()
    parsed.evolution = normalizeHeroEvolution(parsed.evolution)
    return { game: reduce(parsed, { type: 'clock', now }) }
  } catch {
    return { game: initial(now), warning: 'Сохранение недоступно. Игра продолжится без записи.' }
  }
}

let pending = Promise.resolve()
export function save(game: Game) {
  const value = JSON.stringify(game)
  if (native) {
    pending = pending.catch(() => {}).then(() => Preferences.set({ key, value }))
    return pending
  }
  try {
    localStorage.setItem(key, value)
    return Promise.resolve()
  } catch {
    return Promise.reject(Error('storage'))
  }
}
