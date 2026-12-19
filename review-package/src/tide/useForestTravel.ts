import { useEffect, useState } from 'react'
import type { Forest } from './forest'
import { forestTravel, forestTravelFrame, forestTravelTiming, type ForestTravel } from './forestTrail'

// Source state has already paid for the walk. Keep the animation outside the save.
export function useForestTravel(forest: Forest | undefined) {
  const [seen, setSeen] = useState(forest)
  const [travel, setTravel] = useState<ForestTravel>()
  const [frame, setFrame] = useState({ progress: 0, finding: false })

  if (seen?.rev !== forest?.rev || seen?.stage !== forest?.stage || seen?.distance !== forest?.distance) {
    setSeen(forest)
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setTravel(isReduced ? undefined : forestTravel(seen, forest))
    setFrame({ progress: 0, finding: false })
  }

  useEffect(() => {
    if (!travel) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (motion.matches) {
      const ticket = requestAnimationFrame(() => setTravel(undefined))
      return () => cancelAnimationFrame(ticket)
    }
    const start = performance.now()
    let ticket = 0
    const finish = () => setTravel(undefined)
    const tick = (now: number) => {
      const next = forestTravelTiming(travel, now - start)
      if (next.done) {
        finish()
      } else {
        setFrame((current) => current.progress === next.progress && current.finding === next.finding ? current : next)
        ticket = requestAnimationFrame(tick)
      }
    }
    const reduce = (event: MediaQueryListEvent) => {
      if (event.matches) finish()
    }
    ticket = requestAnimationFrame(tick)
    motion.addEventListener('change', reduce)
    return () => {
      cancelAnimationFrame(ticket)
      motion.removeEventListener('change', reduce)
    }
  }, [travel])

  return { travel, ...frame, visible: travel ? forestTravelFrame(travel, frame.progress) : forest }
}
