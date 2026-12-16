import atlas from './art/cavern.webp'
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { Icon, type Glyph } from './visuals'
import { branches, trail, trailLength, type Prologue, type StoryAction } from './prologue'

type Choose = (choice: StoryAction['choice']) => void

export function Shadow({ legs = false, asleep = false }: { legs?: boolean; asleep?: boolean }) {
  const id = useId()
  return (
    <svg className="shade" viewBox="0 0 120 110" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2=".25" y2="1">
          <stop stopColor="#68488c" />
          <stop offset=".46" stopColor="#191536" />
          <stop offset="1" stopColor="#06091a" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="98" rx="45" ry="6" fill="#070925" opacity=".65" />
      {legs && (
        <g stroke="#090923" strokeWidth="9" strokeLinecap="round" fill="none">
          <path d="M51 80l-1 15 5 1" />
          <path d="M73 80l2 14 5 1" />
        </g>
      )}
      <g transform={legs ? 'translate(0 -8)' : undefined}>
        <path
          className="smoke"
          fill="#201638"
          d="M43 87Q3 86 16 51Q16 66 24 65Q10 25 53 17Q82 13 73 2Q94 13 72 27Q105 19 102 4Q114 32 75 38Z"
        />
        <path
          fill={'url(#' + id + ')'}
          stroke="#aaa0df"
          strokeWidth="1.4"
          d="M40 94Q17 91 11 71Q17 77 25 76Q16 40 59 29Q87 23 91 10Q94 25 80 34C100 42 90 60 106 54Q96 60 99 72Q100 89 83 94Q67 100 40 94Z"
        />
        <path fill="#876bb5" d="M28 64Q24 42 60 32Q47 38 47 42L62 39Q37 48 28 64M73 36L83 28Q79 37 86 42Z" />
        <path fill="#080922" d="M72 50Q88 44 92 72Q86 90 60 89Q20 78 48 60Z" />
        <g className={asleep ? 'sleep' : 'glance'} fill="#d4fff7">
          <ellipse cx="57" cy="68" rx="4.5" ry="8" />
          <ellipse cx="82" cy="65" rx="3.6" ry="7" />
        </g>
        <path fill="#100d2b" d="M15 32q12 7 5 14Q13 41 15 32M98 42l8-9-4 11ZM32 22q3-9 11-11l-3 6z" />
      </g>
    </svg>
  )
}

function Spider() {
  return (
    <svg className="weaver" viewBox="0 0 240 176" aria-hidden="true">
      <path stroke="#efe7ff" strokeWidth="1.4" d="M120 0v77" />
      <g stroke="#aa81b9" fill="#19132e" strokeLinejoin="round" strokeWidth="1.2">
        {[1, -1].map((d) => (
          <g key={d} transform={d === 1 ? '' : 'translate(240) scale(-1 1)'}>
            <path d="M100 91L61 28 29 68 62 45 91 106ZM96 98L31 58 5 121 36 76 91 116ZM94 115L40 102 23 158 48 116 100 129ZM102 115L67 132 66 171 78 140 110 126Z" />
            <path fill="#cd789a" stroke="none" d="M61 28l-5 7 13 6zM31 58l-4 10 16-3zM40 102l-2 7 16-4z" />
          </g>
        ))}
        <ellipse cx="120" cy="82" rx="38" ry="43" />
        <path fill="#844068" stroke="none" d="M90 68l24 8-8-25 14 11 14-11-8 25 24-8-30 28z" />
        <path d="M99 117Q87 144 112 151L107 119H133L128 151Q153 144 141 117Z" />
        <path fill="#0f0c21" d="M81 104Q88 74 120 93Q152 74 159 104L150 126 120 139 90 126Z" />
      </g>
      <g fill="#ffb375" className="glance">
        <path d="M98 104l19 8-4 8q-12 1-15-16M142 104l-19 8 4 8q12 1 15-16" />
        {[92, 106, 134, 148].map((x) => (
          <circle key={x} cx={x} cy={x === 92 || x === 148 ? 106 : 97} r="3" />
        ))}
      </g>
    </svg>
  )
}

const place = (x: number, y: number) => ({ left: x + '%', top: y + '%' })
const points = {
  stone: [50, 80],
  stream: [23, 49],
  grotto: [77, 49],
  exit: [50, 19],
} as const

function Pin({
  x,
  y,
  icon,
  name,
  onClick,
  done = false,
}: {
  x: number
  y: number
  icon: Glyph
  name: string
  onClick?: () => void
  done?: boolean
}) {
  const body = (
    <>
      <span>
        <Icon name={done ? 'check' : icon} size={22} />
      </span>
      <b>{name}</b>
    </>
  )
  return onClick ? (
    <button className="trailPin" style={place(x, y)} onClick={onClick}>
      {body}
    </button>
  ) : (
    <div className={'trailPin ' + (done ? 'found' : 'locked')} style={place(x, y)}>
      {body}
    </div>
  )
}
function Here({ x, y, legs, caption }: { x: number; y: number; legs: boolean; caption: string }) {
  return (
    <div className="here" style={place(x, y)}>
      <Shadow legs={legs} />
      <b>{caption}</b>
    </div>
  )
}

function Chart({ p, choose, forest }: { p: Prologue; choose: Choose; forest: () => void }) {
  const cave = p.scene === 'fork'
  const world = p.scene === 'world'
  const origin = { x: 20, y: 83 }
  const [cx, cy] = points[p.position]
  let pos = origin,
    distance = p.walked
  const markers = trail.map((point) => {
    const done = distance >= point.cost
    if (!world && distance > 0) {
      const t = Math.min(distance / point.cost, 1)
      pos = { x: pos.x + (point.x - pos.x) * t, y: pos.y + (point.y - pos.y) * t }
    }
    distance -= point.cost
    return { ...point, done }
  })
  const path = cave
    ? 'M50 80L23 49 50 19 77 49 50 80'
    : world
      ? 'M20 83Q24 37 75 38'
      : 'M20 83 ' + trail.map((t) => 'L' + t.x + ' ' + t.y).join(' ')
  return (
    <div className="chart">
      <svg className="tracery" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={path} fill="none" stroke="#19202d99" strokeWidth="5" vectorEffect="non-scaling-stroke" />
        <path
          d={path}
          fill="none"
          stroke="#ffe7a9"
          strokeWidth="2"
          strokeDasharray="4 5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {cave ? (
        <>
          {branches.map(
            (b) =>
              p.position !== b && (
                <Pin
                  key={b}
                  x={points[b][0]}
                  y={points[b][1]}
                  icon={b === 'stream' ? 'drop' : 'cap'}
                  name={b === 'stream' ? 'Ручей' : 'Грот'}
                  done={p.found.includes(b)}
                  onClick={p.found.includes(b) ? undefined : () => choose(b)}
                />
              ),
          )}
          {p.position !== 'exit' && (
            <Pin
              x={50}
              y={19}
              icon={p.found.length ? 'compass' : 'lock'}
              name="Большой зал"
              onClick={p.found.length ? () => choose('next') : undefined}
            />
          )}
          {p.position !== 'stone' && <Pin x={50} y={80} name="Отметина" icon="hero" done />}
          <Here
            x={cx}
            y={cy}
            legs={p.legs}
            caption={{ stone: 'Вы здесь', stream: 'Ручей', grotto: 'Грот', exit: 'Выход' }[p.position]}
          />
        </>
      ) : world ? (
        <>
          <Pin x={75} y={38} icon="leaf" name="Лесная окраина" onClick={forest} />
          <Here {...origin} legs caption="Пещера" />
        </>
      ) : (
        <>
          {markers.map(({ x, y, name, done }, i) => (
            <Pin
              key={name}
              x={x}
              y={y}
              name={i === 0 ? 'Поляна' : i === 1 ? 'Дерево' : 'Уступ'}
              icon={i === 2 ? 'compass' : 'leaf'}
              done={done}
              onClick={!done && p.scene === 'path' ? forest : undefined}
            />
          ))}
          <Here {...pos} legs caption={p.walked ? '' : 'Пещера'} />
        </>
      )}
    </div>
  )
}

// The reducer has already booked the walk. Only animate new distance, never a restored save.
function useTrailPosition(walked: number) {
  const previous = useRef(walked)
  const [shown, setShown] = useState(walked)
  useEffect(() => {
    const from = previous.current
    previous.current = walked
    if (from >= walked || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(walked)
      return
    }
    const start = performance.now()
    const duration = 400 + (1600 * (walked - from)) / trailLength
    let frame: number
    function step(now: number) {
      const t = Math.max(0, Math.min(1, (now - start) / duration))
      setShown(from + (walked - from) * t)
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [walked])
  return shown
}

export function CaveArt({
  p,
  choose,
  forest,
  changing,
}: {
  p: Prologue
  choose: Choose
  forest: () => void
  changing: boolean
}) {
  const shown = useTrailPosition(p.walked)
  const s = p.scene
  const web = ['hall', 'dodge', 'catch', 'won', 'legs'].includes(s)
  const chart = ['fork', 'world', 'path', 'summit'].includes(s)
  const bright = s === 'surface'
  const map = chart && s !== 'fork'
  const spider = ['dodge', 'catch'].includes(s)
  const frame = map ? '515 771 506 762' : bright ? '3 771 506 762' : web ? '515 3 506 760' : '3 3 506 760'
  return (
    <div className={'landscape ' + (s === 'world' ? 'atlas' : s) + (changing ? ' changing' : '')}>
      <svg
        key={frame}
        className="painting"
        viewBox={frame}
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <image href={atlas} width="1024" height="1536" />
      </svg>
      {!chart && (
        <div className="motes" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => (
            <i
              key={i}
              style={{
                left: 7 + ((i * 29) % 90) + '%',
                top: 20 + ((i * 17) % 65) + '%',
                animationDelay: -i * 0.49 + 's',
              }}
            />
          ))}
        </div>
      )}
      {chart ? (
        <Chart p={{ ...p, walked: shown }} choose={choose} forest={forest} />
      ) : (
        <>
          {s === 'wake' && <div className="drip" />}
          {s === 'hall' && (
            <div className="bats">
              {[0, 1, 2].map((i) => (
                <svg key={i} viewBox="0 0 70 34">
                  <path
                    fill="#1a122b"
                    d="M0 1Q17 5 30 18L31 12 35 15 39 12 40 18Q53 5 70 1Q60 10 63 22Q50 19 48 26Q40 23 35 33Q28 22 22 26Q19 18 7 22Q10 10 0 1"
                  />
                </svg>
              ))}
            </div>
          )}
          {spider && <Spider />}
          {s === 'dodge' && <div className="warningZone" />}
          {s === 'catch' && (
            <svg className="snareLine" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path fill="#150f2c" d="M81 80C49 83 58 49 41 48C59 48 49 77 81 74Z" />
            </svg>
          )}
          {bright && <div className="reveal">Shadow Path</div>}
          <div className="actor">
            {(s === 'wake' || s === 'move') && <div className="scar" />}
            {changing &&
              Array.from({ length: 16 }, (_, i) => (
                <i className="spark" key={i} style={{ '--angle': i * 22.5 + 'deg' } as CSSProperties} />
              ))}
            <Shadow legs={p.legs} asleep={s === 'wake'} />
          </div>
        </>
      )}
    </div>
  )
}
