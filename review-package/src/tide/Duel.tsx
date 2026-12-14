import { useState, type PointerEvent } from 'react'
import { type Fight, board, extend, rocks } from './battle'
import { Icon, Ink, Meter, Picture } from './visuals'
import { type Action, type Game, bonus } from './game'
import { areas } from './lands'

type Props = { g: Game; f: Fight; send: (a: Action) => void; exit: () => void }
export function Duel({ g, f, send, exit }: Props) {
  const [path, setPath] = useState([f.position])
  const [shield, setShield] = useState(false)
  const { danger, gems } = board(f)
  const area = g.route!.area
  const enemy = f.kind === 'rescue' ? 'Засада' : areas[area].boss
  const count = path.filter((n) => gems.includes(n)).length
  const last = path[path.length - 1]
  const damage = count ? count + bonus(g, area) : 0
  function track(e: PointerEvent<HTMLDivElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.floor(((e.clientX - rect.left) * 5) / rect.width)
    const y = Math.floor(((e.clientY - rect.top) * 5) / rect.height)
    if (x < 0 || y < 0 || x >= 5 || y >= 5) return
    setPath((p) => {
      const from = p[p.length - 1]
      const to = x + y * 5
      const stride = (x === from % 5 ? 5 : 1) * Math.sign(to - from)
      if (x !== from % 5 && Math.floor(from / 5) !== y) return p
      for (let i = from; i !== to; ) {
        i += stride
        const next = extend(p, i)
        if (next === p) break
        p = next
      }
      return p
    })
  }
  const strike = () => send({ type: 'attack', path, shield })
  const feedback =
    f.last && (f.last.hit ? 'Потеряно сердце' : f.last.protected ? 'Покров погасил удар' : 'Удар мимо')
  return (
    <div className="duel">
      <div className="enemy">
        <Picture art={f.kind === 'rescue' ? area : area === 'harbor' ? 'guardian' : 'deep'} align="Min" />
        <button className="circle" aria-label="Отступить" onClick={exit}>
          <Icon name="close" />
        </button>
        {f.last && f.last.damage > 0 && (
          <strong key={f.turn} className="damage">
            −{f.last.damage}
          </strong>
        )}
        <div>
          <h1>{enemy}</h1>
          <div className="hp">
            <Meter value={f.hp} max={f.max} />
            {f.hp} / {f.max}
          </div>
        </div>
      </div>
      {f.hearts > 0 ? (
        <>
          <div className="telegraph" aria-live="polite">
            {path.length > 1
              ? danger.includes(last) && !shield
                ? 'Здесь ударит противник!'
                : 'Урон ' + damage + '  ·  Путь ' + (path.length - 1) + '/5'
              : f.last
                ? feedback + '  ·  Нанесено ' + f.last.damage
                : 'Не останавливайся на красном'}
          </div>
          <div
            className="grid"
            onPointerDown={(e) => {
              const i = Number((e.target as HTMLElement).closest('button')?.dataset.cell)
              if (i === f.position) {
                setPath([f.position])
                e.currentTarget.setPointerCapture(e.pointerId)
              }
            }}
            onPointerMove={track}
            onPointerUp={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId) && path.length > 1) strike()
            }}
            onPointerCancel={() => setPath([f.position])}
          >
            {Array.from({ length: 25 }, (_, i) => {
              const contents =
                i === f.position ? 'Тень' : rocks.includes(i) ? 'Камень' : gems.includes(i) ? 'Кристалл' : ''
              return (
                <button
                  key={i}
                  data-cell={i}
                  onClick={() => setPath((p) => extend(p, i))}
                  aria-label={['Клетка ' + (i + 1), contents, danger.includes(i) ? 'Удар' : ''].join(' ')}
                  className={(danger.includes(i) ? 'warning ' : '') + (path.includes(i) ? 'selected' : '')}
                >
                  {i === f.position ? (
                    <Ink />
                  ) : rocks.includes(i) ? (
                    <i className="rock" />
                  ) : gems.includes(i) ? (
                    <i className="gem" />
                  ) : danger.includes(i) ? (
                    <b>!</b>
                  ) : null}
                </button>
              )
            })}
            <svg className="trail" viewBox="0 0 500 500">
              <polyline
                points={path
                  .map((i) => [(i % 5) * 100 + 50, Math.floor(i / 5) * 100 + 50].join(','))
                  .join(' ')}
              />
              {path.length > 1 && (
                <circle cx={(last % 5) * 100 + 50} cy={Math.floor(last / 5) * 100 + 50} r="32" />
              )}
            </svg>
          </div>
          <div className="combatBar">
            <div aria-label={'Сердца ' + f.hearts}>
              {[1, 2, 3].map((i) => (
                <span key={i} style={{ opacity: i <= f.hearts ? 1 : 0.2 }}>
                  <Icon name="heart" size={28} />
                </span>
              ))}
            </div>
            <button
              className={'outline ' + (shield ? 'armed' : '')}
              disabled={f.shieldUsed}
              aria-pressed={shield}
              onClick={() => setShield(!shield)}
            >
              <Icon name="shield" />
              {f.shieldUsed ? 'Использован' : shield ? 'Покров включён' : 'Покров тени'}
            </button>
          </div>
          <div className="battleHint">
            {path.length > 1 ? (
              <button className="primary" onClick={strike}>
                Ударить · {damage}
              </button>
            ) : (
              <>
                {shield ? 'Покров блокирует один удар за бой.' : 'Проведи тень через кристаллы.'}
                <small>До 5 клеток по прямой или с поворотами</small>
              </>
            )}
          </div>
        </>
      ) : (
        <div className="defeat">
          <Icon name="shield" size={44} />
          <h1>Тень рассеялась</h1>
          <p>Путь до стража уже пройден. Повторная попытка без затрат шагов.</p>
          <button className="primary" onClick={() => send({ type: 'fight' })}>
            Попробовать ещё раз
          </button>
          <button className="textButton" onClick={exit}>
            Вернуться домой
          </button>
        </div>
      )}
    </div>
  )
}
