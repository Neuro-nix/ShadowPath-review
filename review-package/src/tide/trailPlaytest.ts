import { reduce, startCave } from './game.ts'
import type { StoryAction } from './prologue.ts'

// The optional playtest is the same campaign with a separate save slot. Replay
// the successful prologue actions so the shortcut doesn't invent hero state.
const intro: Array<[StoryAction['from'], StoryAction['choice']]> = [
  ['wake', 'next'], ['move', 'next'], ['fork', 'grotto'],
  ['grotto', 'next'], ['mushroom', 'next'], ['fork', 'next'],
  ['hall', 'next'], ['dodge', 'right'], ['catch', 'snare'],
  ['won', 'evolve'], ['legs', 'next'], ['surface', 'next'],
]

export function startTrailPlaytest(now: number) {
  let game = startCave(now)
  for (const [from, choice] of intro) game = reduce(game, { type: 'story', from, choice })

  // Test steps cover the climb, full first forest trip and first regional encounter.
  game = reduce(game, { type: 'walk', amount: 8000 })
  game = reduce(game, { type: 'story', from: 'summit', choice: 'next' })
  return reduce(game, { type: 'forest', rev: game.forest?.rev ?? 0, do: 'start', roll: .5 })
}
