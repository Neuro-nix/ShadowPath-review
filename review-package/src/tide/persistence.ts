import { validRegion } from './region'
import { validForest } from './forest'
import { Capacitor } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'
import { validPrologue } from './prologue'
import { startCave, initial, reduce, type Game } from './game'
import { normalizeHeroEvolution } from '../game/evolution'
import { startTrailPlaytest } from './trailPlaytest'

export const native = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios'
const params = new URLSearchParams(location.search)
const cave = !native && params.get('demo') !== 'tide'
const trailPlaytest = cave && params.get('playtest') === 'trail-and-river'
export const newGame = trailPlaytest ? startTrailPlaytest : cave ? startCave : initial
const key = trailPlaytest
  ? 'shadow-path-trail-and-river-playtest-1'
  : cave ? 'shadow-path-cave-1-demo' : 'shadow-path-tide-1' + (native ? '-native' : '-demo')
export async function load(): Promise<{ game: Game; warning?: string }> {
  const now = Date.now()
  try {
    const data = native ? (await Preferences.get({ key })).value : localStorage.getItem(key)
    if (!data) return { game: newGame(now) }
    const parsed = JSON.parse(data) as Game
    if (
      parsed.version !== 1 ||
      (parsed.region !== undefined && (!cave || !parsed.forest?.open || !validRegion(parsed.region))) ||
      (parsed.forest !== undefined && (!cave || !validForest(parsed.forest))) ||
      (cave
        ? parsed.intro !== 'cave' || !parsed.prologue || !validPrologue(parsed.prologue)
        : !!parsed.prologue) ||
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
    return { game: newGame(now), warning: 'Сохранение недоступно. Игра продолжится без записи.' }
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
