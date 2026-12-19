import { useLayoutEffect, useRef, useState } from 'react'
import { Shadow } from './CaveArt'
import { forkChoices, path, thicket, type Forest, type ForestAction } from './forest'
import { mapSize, type Pt } from './forestMap'
import { landmark, trailCamera, trailPreview, type ForestTravel } from './forestTrail'
import { Icon } from './visuals'
import forestArt from './art/forest-map.webp'

const position = (p: Pt) => ({
  left: (p.x / mapSize.width) * 100 + '%',
  top: (p.y / mapSize.height) * 100 + '%',
})

type Props = { f: Forest; act: (a: ForestAction['do']) => void; steps: () => void; travel?: ForestTravel; progress: number; finding: boolean }

function overview(view: { w: number; h: number; top: number }, f: Forest) {
  const fork = f.stage === 'fork'
  const { hero, next, stop } = trailPreview(f)
  const stopLabel = { x: stop.x, y: stop.y - 246 }
  return trailCamera(view, [hero, fork ? stopLabel : stop,
    ...(fork ? forkChoices.map(({ node }) => landmark(node)) : [landmark(next)]),
  ])
}

export function TrailMap({ f, act, steps, travel, progress, finding }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [view, setView] = useState({ w: 0, h: 0, top: 0 })
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const header = el.closest('.chapter')?.querySelector('header')
    const measure = () => setView({
      w: el.clientWidth,
      h: el.clientHeight,
      top: (header?.offsetHeight ?? 93) - 30,
    })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    if (header) ro.observe(header)
    return () => ro.disconnect()
  }, [])

  const fork = f.stage === 'fork'
  const { hero, next, stop, routes } = trailPreview(f)
  const stopLabel = { x: stop.x, y: stop.y - 246 }
  const walking = !!travel
  let camera = overview(view, f)
  if (travel) {
    const following = trailCamera(view, [hero])
    const edge = 0.22
    const start = progress < edge
    const end = progress > 1 - edge && ['walking', 'fork', 'brook', 'camp'].includes(travel.destination.stage)
    const blend = Math.max(0, start ? 1 - progress / edge : end ? (progress - (1 - edge)) / edge : 0)
    const resting = start ? overview(view, travel.source) : end ? overview(view, travel.destination) : following
    const mix = (a: number, b: number) => a + (b - a) * blend
    camera = {
      width: mix(following.width, resting.width),
      height: mix(following.height, resting.height),
      tx: mix(following.tx, resting.tx),
      ty: mix(following.ty, resting.ty),
    }
  }
  const { width, height, tx, ty } = camera
  const scale = width / mapSize.width
  const go = f.stage === 'brook' ? () => act('follow') : f.stage === 'camp' ? () => act('track') : steps
  const near = (p: Pt) => Math.hypot(hero.x - p.x, hero.y - p.y) * scale < 70
  const label = (node: typeof stop) => {
    const at = landmark(node)
    const x = tx + at.x * scale
    const margin = fork ? 60 : 79
    const dx = Math.max(margin - x, Math.min(0, view.w - margin - x))
    return <b style={{ left: 'calc(50% + ' + dx + 'px)' }}>{node.name}</b>
  }

  return (
    <div className="woodMap" ref={box} aria-label="Карта лесной окраины">
      {view.w > 0 && (
        <div className={'woodWorld' + (walking ? ' inMotion' : '') + (finding ? ' atFind' : '') + (ty > 0 ? ' northEdge' : '')} style={{ width, height, transform: `translate(${tx}px, ${ty}px)` }}>
          <img src={forestArt} alt="" draggable={false} />
          {f.distance >= path[3].at && (
            <span aria-hidden="true" className="coals" style={position(path[4])} />
          )}
          {!f.open && f.distance >= path[4].at && (
            <span aria-hidden="true" className="firelight" style={position(path[6])} />
          )}
          <svg className="trailLines" viewBox={`0 0 ${mapSize.width} ${mapSize.height}`} aria-hidden="true">
            {routes.map(({ tone, legs }) => legs.map((leg, i) => (
              <polyline
                key={tone + i}
                className={tone}
                points={leg.map((p) => `${p.x},${p.y}`).join(' ')}
                strokeWidth={i ? 2.3 : 3.2}
                opacity={i ? 0.8 : 1}
                vectorEffect="non-scaling-stroke"
              />
            )))}
          </svg>
          {[...path, thicket].map((node) => {
            const known = node === thicket ? f.explored & 2 : node === path[2] ? f.explored & 1 : node.at <= f.known
            if (!known || near(node) || (node.at > f.distance && node.at <= stop.at)) return null
            return <i key={node.id} className="knownPlace" style={position(node)} title={node.name} />
          })}
          {walking ? null : fork ? (
            <>
              <span className="trailStop" style={position(stopLabel)}>{stop.name}</span>
              {forkChoices.map(({ node, icon, action }) => (
                <button
                  key={node.id}
                  type="button"
                  className={'place goal find ' + icon}
                  style={position(landmark(node))}
                  aria-label={node.name}
                  aria-describedby={'reward-' + action}
                  onClick={() => act(action)}
                >
                  <span className="findRing"><i><Icon name={icon} size={17} /></i></span>
                  {label(node)}
                </button>
              ))}
            </>
          ) : (
            <>
              {next !== stop && !near(next) && (
                <button className="place via" style={position(landmark(next))} onClick={go} aria-label={next.name}>
                  <Icon name={next === path[5] ? 'steps' : next === thicket ? 'ore' : 'wood'} size={21} />
                </button>
              )}
              <button
                type="button"
                className={'place goal destination' + (near(stop) ? ' closeGoal' : '')}
                style={position(stop)}
                onClick={go}
                aria-label={stop.name}
              >
                <i><Icon name={stop === path[1] ? 'route' : 'flag'} size={17} /></i>
                {label(stop)}
              </button>
            </>
          )}
          <div className="walker" aria-hidden="true" style={position(hero)}><Shadow legs /></div>
        </div>
      )}
    </div>
  )
}
