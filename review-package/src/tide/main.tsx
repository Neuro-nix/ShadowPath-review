import { createRoot } from 'react-dom/client'
import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react'
import { EVOLUTION_STAGE_TITLES, canAdvanceEvolution, getNextEvolutionRequirement } from '../game/evolution'
import { readTodaySteps } from '../services/steps'
import { Duel } from './Duel'
import {
  reduce,
  remaining,
  dailyLimit,
  bankLimit,
  power,
  level,
  site,
  upgradeCost,
  hour,
  affordable,
  mapPrice,
  deepOpen,
  success,
  savedTime,
  missionLeft,
  contract,
  dateKey,
  type Action,
  type Game,
} from './game'
import { areas, jobs, type Area, type Job } from './lands'
import { Backdrop, Icon, Ink, Loot, Meter, Picture, fmt, type Glyph } from './visuals'
import { PrologueView } from './PrologueView'
import { load, native, newGame, save } from './persistence'
import './tide.css'

type Tab = 'home' | 'map' | 'hero' | 'route'
type Layer = 'steps' | 'journal' | 'mira' | 'workshop' | 'return' | 'reset' | 'help'
const names: Record<Tab, string> = { home: 'Дом', map: 'Карта', route: 'Путь', hero: 'Герой' }
const minutes = (ms: number) => {
  const m = Math.ceil(ms / 60000)
  return m ? Math.floor(m / 60) + ' ч ' + String(m % 60).padStart(2, '0') + ' мин' : 'Вернулась'
}
function Choice({
  icon,
  title,
  children,
  go,
  disabled = false,
}: {
  icon: Glyph
  title: string
  children: ReactNode
  go: () => void
  disabled?: boolean
}) {
  return (
    <button className="choice" onClick={go} disabled={disabled}>
      <span className="medal">
        <Icon name={icon} size={22} />
      </span>
      <span>
        <b>{title}</b>
        <small>{children}</small>
      </span>
      <Icon name="right" size={18} />
    </button>
  )
}
function Title({ over, title }: { over: string; title: string }) {
  return (
    <>
      <div className="eyebrow">{over}</div>
      <h1>{title}</h1>
    </>
  )
}
function playBell() {
  if (!window.AudioContext) return
  const context = new AudioContext()
  for (const [frequency, volume] of [
    [392, 0.13],
    [786, 0.05],
    [1057, 0.025],
    [1579, 0.016],
  ]) {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(volume, context.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 3.5)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start()
    oscillator.stop(context.currentTime + 3.6)
  }
  window.setTimeout(() => void context.close(), 4000)
}
function App({ boot }: { boot: Awaited<ReturnType<typeof load>> }) {
  const [g, send] = useReducer(
    (s: Game, a: Action | { type: 'reset' }) => (a.type === 'reset' ? newGame(Date.now()) : reduce(s, a)),
    boot.game,
  )
  const [tab, setTab] = useState<Tab>(g.route ? 'route' : 'home')
  const [layer, popup] = useState<Layer>()
  const [area, selectArea] = useState<Area>('edge')
  const [warning, warn] = useState(boot.warning)
  const [healthMessage, health] = useState('')
  const frame = useRef<HTMLDivElement>(null)
  const r = g.route
  const record = r || g.lastTrip
  const view = g.summary ? 'home' : tab === 'route' && !r ? 'home' : tab
  function nav(t: Tab) {
    setTab(t)
    popup(undefined)
    frame.current?.scrollTo(0, 0)
  }
  useEffect(() => {
    if (!warning) void save(g).catch(() => warn('Не удалось сохранить прогресс на устройстве.'))
  }, [g, warning])
  useEffect(() => {
    let waiting = false
    async function sync() {
      if (document.hidden) return
      const now = Date.now()
      send({ type: 'clock', now })
      if (!native || waiting) return
      waiting = true
      const result = await readTodaySteps()
      waiting = false
      if (result.status === 'ready') {
        send({ type: 'read', date: dateKey(now), total: result.steps })
        health('')
      } else health(result.message)
    }
    void sync()
    const timer = setInterval(sync, 30000)
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])
  useEffect(() => {
    const back = (e: KeyboardEvent) => {
      if (e.key === 'Escape') popup(undefined)
    }
    window.addEventListener('keydown', back)
    return () => window.removeEventListener('keydown', back)
  }, [])
  useEffect(() => {
    frame.current?.scrollTo(0, 0)
  }, [g.intro, g.summary, r?.stage, g.fight?.kind])
  if (g.prologue) return <PrologueView game={g} story={g.prologue} send={send} warning={warning} />
  const need = remaining(g)
  const today = dailyLimit(g)
  const dayFree = today - g.steps.credited
  const m = g.mission
  const title = EVOLUTION_STAGE_TITLES[g.evolution.stage]
  const growth = getNextEvolutionRequirement(g.evolution)
  function walk(distance: number) {
    send({ type: 'clock', now: Date.now() })
    send({ type: 'walk', amount: distance })
  }
  function forward(cost: number) {
    return (
      <>
        <div className="distance">
          <Icon name="steps" size={18} />
          Осталось {fmt(need)} <span>из {fmt(cost)} шагов</span>
        </div>
        <Meter value={cost - need} max={cost} />
        {native ? (
          <div className="tip">{healthMessage || 'Прогулка продолжится с шагами из Здоровья.'}</div>
        ) : (
          <button
            className="primary"
            onClick={() => {
              if (!dayFree) send({ type: 'skip', hours: 24 })
              else walk(Math.min(dayFree, need))
            }}
          >
            <Icon name={dayFree ? 'steps' : 'time'} />
            {dayFree ? 'Пройти ' + fmt(Math.min(need, dayFree)) + ' шагов' : 'Наступит завтра'}
          </button>
        )}
        {!native && (
          <div className="fine">
            {dayFree ? 'Демо · шаги можно добавить вручную' : 'Лимит на сегодня исчерпан · демо'}
          </div>
        )}
      </>
    )
  }
  function intro() {
    const stage = g.intro
    return (
      <>
        <Backdrop art={stage === 'ferry' ? 'harbor' : 'bell'}>
          {stage === 'bell' && (
            <button
              className="rope"
              aria-label="Дёрнуть за верёвку"
              onClick={() => {
                send({ type: 'ring' })
                playBell()
              }}
            />
          )}
        </Backdrop>
        <div className="content intro" key={stage}>
          {stage === 'ruins' ? (
            <>
              <Title over="Пролог   ·   Берег приливов" title="Старая пристань" />
              <p>
                От моего мира осталась только тень. На том берегу кто-то живёт. Надо добраться до колокола.
              </p>
              {forward(1200)}
            </>
          ) : stage === 'bell' ? (
            <>
              <Title over="Старая пристань   ·   +120 опыта" title="У моей тени есть руки" />
              <p>Я тянусь к верёвке. На камне разжимаются длинные пальцы.</p>
              <button
                className="primary"
                onClick={() => {
                  send({ type: 'ring' })
                  playBell()
                }}
              >
                <Icon name="bell" />
                Позвонить в колокол
              </button>
            </>
          ) : (
            <>
              <Title over="Побережье   ·   Переправа" title="Чья ты тень?" />
              <p>
                Перевозчик не дождался ответа. Он высаживает меня у пустого маяка и протягивает осколок. Тот
                светится в такт моему сердцу.
              </p>
              <button className="primary" onClick={() => send({ type: 'settle' })}>
                <Icon name="home" />
                Обжить маяк
              </button>
            </>
          )}
        </div>
      </>
    )
  }
  const missionText = m ? jobs[m.job].place + ' · ' + minutes(missionLeft(g)) : 'Припасы или разведка троп'
  function home() {
    const report = g.summary
    return (
      <>
        <Backdrop art="home" />
        <div className="content">
          {report ? (
            <>
              <Title over={'Итоги   ·   ' + fmt(report.walked) + ' шагов'} title={report.title} />
              <p>{report.detail}</p>
              <div className="between results">
                <Loot bag={report.loot} />
                <b>
                  +{Math.floor(g.steps.spent / 10) - Math.floor((g.steps.spent - report.walked) / 10)} опыта
                </b>
              </div>
              <button
                className="primary"
                onClick={() => {
                  send({ type: 'dismiss' })
                  nav('map')
                }}
              >
                Новая экспедиция <Icon name="right" />
              </button>
              <button
                className="textButton"
                onClick={() => {
                  send({ type: 'dismiss' })
                  nav('home')
                }}
              >
                Остаться дома
              </button>
            </>
          ) : (
            <>
              <Title over="Берег приливов   ·   Дом" title="Старый маяк" />
              <div className="between pantry">
                <Loot bag={g.inventory} all />
                <button aria-label="Как играть" className="link" onClick={() => popup('help')}>
                  <Icon name="compass" size={18} />
                  Помощь
                </button>
              </div>
              {r ? (
                <Choice icon="route" title={areas[r.area].name} go={() => nav('route')}>
                  Я в пути. Постройки доступны после возвращения.
                </Choice>
              ) : (
                <>
                  <button className="primary" onClick={() => nav('map')}>
                    <Icon name="map" />
                    Выбрать экспедицию
                  </button>
                  <div className="links">
                    <button className="choice" onClick={() => popup('mira')}>
                      <span className="portrait">
                        <Picture art="mira" />
                      </span>
                      <span>
                        <b>Мира {m && !missionLeft(g) && '· вернулась'}</b>
                        <small>{missionText}</small>
                      </span>
                      <Icon name="right" size={18} />
                    </button>
                    <Choice
                      icon="power"
                      title={'Мастерская · ' + g.forge + '/3'}
                      go={() => popup('workshop')}
                    >
                      Усилить героя за припасы
                    </Choice>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </>
    )
  }
  function map() {
    const loc = r?.area ?? area
    const a = areas[loc]
    const locked = loc === 'deep' && !deepOpen(g)
    const start = a.sites[g.visits[loc] % 2]
    return (
      <>
        <div className="world">
          <Picture art="world" />
          <svg className="course" viewBox="0 0 100 133" aria-hidden="true">
            <path
              d={
                loc === 'harbor'
                  ? 'M20 99Q82 90 76 55'
                  : loc === 'edge'
                    ? 'M20 99Q52 79 43 64T27 44'
                    : 'M20 99Q52 79 43 64T27 44T44 24'
              }
            />
          </svg>
          {(['deep', 'edge', 'harbor', 'home'] as const).map((k) => (
            <button
              key={k}
              className={'pin ' + k + (k === loc ? ' active' : '')}
              disabled={!!r && k !== 'home' && k !== loc}
              onClick={() => (k === 'home' ? nav('home') : selectArea(k))}
            >
              <span>
                <Icon
                  name={
                    k === 'home'
                      ? 'home'
                      : k === 'harbor'
                        ? 'bell'
                        : k === 'deep' && !deepOpen(g)
                          ? 'lock'
                          : 'leaf'
                  }
                  size={20}
                />
              </span>
              <b>{k === 'home' ? 'Маяк' : areas[k].name}</b>
            </button>
          ))}
        </div>
        <div className="content mapInfo">
          <div className="between">
            <div className="eyebrow">{a.place}</div>
            <div className="stat">
              <Icon name="power" size={16} />
              Моя сила {power(g)}
            </div>
          </div>
          <h1>{a.name}</h1>
          {r ? (
            <>
              <p>Экспедиция уже началась. Вернись на маяк, чтобы выбрать другое место.</p>
              <button className="primary" onClick={() => nav('route')}>
                К экспедиции
              </button>
            </>
          ) : locked ? (
            <>
              <p>Победи Белого оленя или собери три зацепки. У картографа можно купить готовую карту.</p>
              <div className="clues">
                {['Лесопилка', 'Волчья нора', 'Разведка Миры'].map((name, i) => (
                  <span
                    key={name}
                    className={g.clues.includes(['path-0', 'path-1', 'mira'][i]) ? 'found' : ''}
                  >
                    {name}
                  </span>
                ))}
              </div>
              <div className="between sub">
                <span>Зацепки {g.clues.length}/3</span>
                <span>
                  <Icon name="gold" size={16} /> {g.inventory.gold}
                </span>
              </div>
              <button
                className="primary"
                disabled={g.inventory.gold < mapPrice}
                onClick={() => send({ type: 'buy' })}
              >
                Купить карту · {mapPrice} монет
              </button>
            </>
          ) : (
            <>
              <p>{a.intro}</p>
              <div className="sub between">
                <span>
                  {g.clears.includes(loc) && <Icon name="check" size={17} />}Сила врагов {a.power}
                </span>
                <span>
                  {contract(g) === loc && g.contractDay !== g.steps.day
                    ? 'Заказ дня · +25 монет'
                    : loc === 'edge'
                      ? 'Древесина'
                      : loc === 'deep'
                        ? 'Редкие запасы'
                        : 'Руда и монеты'}
                </span>
              </div>
              <button
                className="primary"
                onClick={() => {
                  send({ type: 'leave', area: loc, roll: Math.floor(Math.random() * 100) })
                  nav('route')
                }}
              >
                В путь <span>·</span> {fmt(start.distance)} шагов <Icon name="right" />
              </button>
            </>
          )}
        </div>
      </>
    )
  }
  function journey() {
    if (!r) return null
    const a = areas[r.area]
    const node = site(r)
    const boss = r.stage === 'boss'
    const fork = r.stage === 'fork'
    const rescue = r.stage === 'rescue'
    const step = { start: 0, fork: 1, branch: 1, rescue: 2, last: 2, boss: 3 }[r.stage]
    const art = boss ? (r.area === 'harbor' ? 'guardian' : 'deep') : r.area
    return (
      <>
        <Backdrop art={art} />
        <div className="content walk" key={r.stage}>
          <div className="between">
            <div className="eyebrow">{a.name}</div>
            <button className="link" onClick={() => popup('journal')}>
              <Icon name="scroll" size={17} />В пути
            </button>
          </div>
          <h1>{node?.name ?? (fork ? 'Развилка' : boss ? a.boss : 'Засада')}</h1>
          <div className="stages" aria-label={'Этап ' + (step + 1) + ' из 4'}>
            {[0, 1, 2, 3].map((i) => (
              <i key={i} className={i <= step ? 'done' : ''} />
            ))}
          </div>
          {node && (
            <>
              <p>{r.stage === 'last' ? a.fork[r.branch].description : a.intro}</p>
              {forward(node.distance)}
            </>
          )}
          {fork && (
            <>
              <p>{r.log.at(-1)}</p>
              <div className="links">
                {a.fork.map((point, i) => (
                  <Choice
                    key={i}
                    icon={i ? 'power' : 'leaf'}
                    title={point.name}
                    go={() => send({ type: 'choose', branch: i ? 1 : 0 })}
                  >
                    {fmt(point.distance)} шагов · {i ? 'Шанс ' + success(g, r.area) + '%' : 'Без боя'}{' '}
                    <Loot bag={point.loot} />
                  </Choice>
                ))}
              </div>
            </>
          )}
          {(boss || rescue) && (
            <>
              <p>
                {boss
                  ? r.area === 'deep'
                    ? 'Корни ударят крест-накрест. Держись подальше от пересечения.'
                    : r.area === 'harbor'
                      ? 'Волна накроет целый ряд. Успей выйти из него до удара.'
                      : r.log.at(-1)
                  : 'В одиночку пройти не удалось. Есть одна попытка спасти экспедицию.'}
              </p>
              <div className="between sub">
                <span>{boss ? 'За победу' : 'В тайнике'}</span>
                <Loot bag={boss ? a.prize : a.fork[1].loot} />
              </div>
              <button className="primary" onClick={() => send({ type: 'fight' })}>
                <Icon name="shield" />
                {boss ? 'Вступить в бой' : 'Вмешаться'}
              </button>
            </>
          )}
          <button className="textButton" onClick={() => popup('return')}>
            Вернуться домой
          </button>
        </div>
      </>
    )
  }
  function hero() {
    const form = g.evolution.stage
    return (
      <>
        <Backdrop art={form === 'nothing' ? 'bell' : form} />
        <div className="content">
          <Title over={'Уровень ' + level(g) + '   ·   Сила ' + power(g)} title={title} />
          <div className="between sub">
            <span>Опыт уровня</span>
            <span>{Math.floor((g.steps.spent % 4000) / 10)} / 400</span>
          </div>
          <Meter value={g.steps.spent % 4000} max={4000} />
          <p>
            {form === 'nothing'
              ? 'Мир, где я родился, разрушен. В каждом осколке живёт частица моей души.'
              : form === 'shadowborn'
                ? 'Моя тень помнит, каково это — быть живым. Я впервые ощущаю тепло солнца на ладони.'
                : 'Моё тело меняется, но тень узнаёт старые тропы.'}
          </p>
          <div className="between sub">
            <span>
              <Icon name="shard" size={16} /> Осколки души
            </span>
            <span>
              {g.evolution.shards.free}
              {growth ? ' / ' + growth.shardCost : ''}
            </span>
          </div>
          {growth && (
            <button
              disabled={!canAdvanceEvolution(g.evolution)}
              className="primary"
              onClick={() => send({ type: 'evolve' })}
            >
              Принять форму · {growth.title}
            </button>
          )}
          <div className="tip">
            {growth && !canAdvanceEvolution(g.evolution)
              ? 'Осколок даётся за первую победу в каждой области.'
              : 'Покров тени блокирует один удар за бой.'}
          </div>
        </div>
      </>
    )
  }
  function sheet(id: Layer) {
    const cost = upgradeCost(g)
    switch (id) {
      case 'reset':
        return (
          <>
            <h2>Начать заново?</h2>
            <p>Прогресс этой демоверсии будет удалён. Сохранения R1 останутся на месте.</p>
            <button
              className="primary"
              onClick={() => {
                send({ type: 'reset' })
                selectArea('edge')
                nav('home')
              }}
            >
              Сбросить демо
            </button>
            <button className="textButton" onClick={() => popup(undefined)}>
              Отмена
            </button>
          </>
        )
      case 'steps':
        return (
          <>
            <h2>{native ? 'Шаги' : 'Демо-прогулка'}</h2>
            <div className="between sub">
              <span>Сегодня пройдено</span>
              <b>{fmt(g.steps.raw)}</b>
            </div>
            <div className="between sub">
              <span>Дневной лимит</span>
              <b>
                {fmt(g.steps.credited)} / {fmt(today)}
              </b>
            </div>
            <Meter value={g.steps.credited} max={today} />
            <div className="between sub">
              <span>В запасе</span>
              <b>
                {fmt(g.steps.bank)} / {fmt(bankLimit(g))}
              </b>
            </div>
            <Meter value={g.steps.bank} max={bankLimit(g)} />
            <p>
              Каждые 10 шагов в пути дают 1 опыт. Остаток хранится до следующей цели. Сверх лимитов растёт
              только статистика.
            </p>
            {native ? (
              <p>{healthMessage || 'Сегодняшние шаги из Здоровья обновляются при входе.'}</p>
            ) : (
              <>
                <div className="tools">
                  {[500, 2000, 8000].map((n) => (
                    <button
                      key={n}
                      className="outline"
                      onClick={() => {
                        walk(n)
                        popup(undefined)
                      }}
                    >
                      +{fmt(n)}
                    </button>
                  ))}
                </div>
                <div className="between sub">
                  <span>Время в демо</span>
                  <b>
                    {new Date(g.clock.now).toLocaleString('ru-RU', {
                      hour: '2-digit',
                      minute: '2-digit',
                      day: 'numeric',
                      month: 'short',
                    })}
                  </b>
                </div>
                <div className="tools">
                  {[1, 8, 24].map((n) => (
                    <button key={n} className="outline" onClick={() => send({ type: 'skip', hours: n })}>
                      +{n} ч
                    </button>
                  ))}
                </div>
                <button className="textButton" onClick={() => popup('reset')}>
                  Начать сначала
                </button>
              </>
            )}
          </>
        )
      case 'workshop':
        return (
          <>
            <h2>Мастерская</h2>
            <p>На старом верстаке можно собрать оберег для тени. Каждое улучшение даёт 15 силы.</p>
            <div className="between sub">
              <b>Уровень {g.forge}/3</b>
              <span>Сила {power(g)}</span>
            </div>
            <div className="between sub">
              <span>В запасе</span>
              <Loot bag={g.inventory} all />
            </div>
            {g.forge < 3 ? (
              <>
                <div className="between sub">
                  <span>Нужно</span>
                  <Loot bag={cost} />
                </div>
                <button
                  className="primary"
                  disabled={!affordable(g, cost)}
                  onClick={() => send({ type: 'upgrade' })}
                >
                  Улучшить мастерскую
                </button>
                <small>Древесина есть в лесу, руда — в гавани.</small>
              </>
            ) : (
              <p>Мастерская полностью обустроена.</p>
            )}
          </>
        )
      case 'mira':
        return (
          <>
            <h2>Мира · разведчица</h2>
            {m ? (
              <>
                <p>
                  {jobs[m.job].place} · {jobs[m.job].name}
                </p>
                <div className="between sub">
                  <b>{minutes(missionLeft(g))}</b>
                  <Loot bag={jobs[m.job].reward} />
                </div>
                <Meter value={8 * hour - missionLeft(g)} max={8 * hour} />
                {missionLeft(g) > 0 ? (
                  <>
                    <p>
                      После отправки зачтено {fmt(m.steps)} шагов. Выиграно {savedTime(m) / 60000} мин.
                    </p>
                    {!native && (
                      <button className="outline wide" onClick={() => popup('steps')}>
                        Промотать время в демо
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    className="primary"
                    onClick={() => {
                      send({ type: 'collect' })
                      popup(undefined)
                    }}
                  >
                    Забрать находки
                  </button>
                )}
              </>
            ) : (
              <>
                <p>
                  Отправь Миру на 8 часов. Каждая тысяча новых шагов сэкономит полчаса, до 4 часов. Шаги из
                  запаса не расходуются.
                </p>
                {(Object.keys(jobs) as Job[]).map((k) => (
                  <Choice
                    key={k}
                    icon={k === 'scout' ? 'compass' : k}
                    title={jobs[k].name}
                    go={() => send({ type: 'send', job: k })}
                  >
                    {jobs[k].place} <Loot bag={jobs[k].reward} />
                    {k === 'scout' && !deepOpen(g) && !g.clues.includes('mira') ? ' + зацепка' : ''}
                  </Choice>
                ))}
              </>
            )}
          </>
        )
      case 'return':
        return (
          <>
            <h2>Закончить экспедицию?</h2>
            <p>Ты сохранишь опыт и все находки. В следующий раз маршрут начнётся со входа.</p>
            {r && (
              <div className="between sub">
                <b>{fmt(r.walked)} шагов</b>
                <Loot bag={r.loot} all />
              </div>
            )}
            <button
              className="primary"
              onClick={() => {
                send({ type: 'retreat' })
                nav('home')
              }}
            >
              Забрать добычу и уйти
            </button>
            <button className="textButton" onClick={() => popup(undefined)}>
              Остаться
            </button>
          </>
        )
      case 'journal':
        return (
          <>
            <h2>Журнал пути</h2>
            <p>
              {g.contractDay === g.steps.day
                ? 'Заказ дня выполнен.'
                : 'Заказ дня · ' + areas[contract(g)].name + '. Одолей стража и получи 25 монет.'}
            </p>
            {record && (
              <>
                <div className="eyebrow">{r ? 'В пути' : 'Последняя экспедиция'}</div>
                <div className="between sub">
                  <span>{fmt(record.walked)} шагов</span>
                  <Loot bag={record.loot} all />
                </div>
                {record.log.map((str, i) => (
                  <p key={i}>{str}</p>
                ))}
              </>
            )}
            <div className="between sub">
              <span>Всего пройдено</span>
              <b>{fmt(g.steps.total)}</b>
            </div>
            <div className="between sub">
              <span>В путешествии</span>
              <b>{fmt(g.steps.spent)}</b>
            </div>
            <div className="between sub">
              <span>Дней в пути</span>
              <b>{g.playDays.length}</b>
            </div>
            <div className="tip">
              {g.playDays.length >= 3
                ? 'На знаке героя появился вымпел маяка.'
                : 'За три дня ходьбы на знаке героя появится вымпел маяка.'}
            </div>
            {(Object.keys(areas) as Area[]).map((k) => (
              <div key={k} className="between sub">
                <span>{areas[k].name}</span>
                <b>
                  {g.clears.includes(k) && '✓ '}Вылазок {g.visits[k]}
                </b>
              </div>
            ))}
            <button className="textButton" onClick={() => popup('help')}>
              Как играть
            </button>
          </>
        )
      case 'help':
        return (
          <>
            <h2>Берег приливов</h2>
            <p>
              Выбери место на карте и иди пешком. В демо прогулку заменяет кнопка со следами вверху. На
              развилке реши, куда свернуть.
            </p>
            <p>
              Для победы веди тень по соседним клеткам и собирай кристаллы. Можно пересечь красную полосу,
              опасна только последняя клетка. Покров защищает от одного удара.
            </p>
            <p>
              Чем ты сильнее, тем легче засады. За каждые 40 очков преимущества удар с кристаллами наносит на
              1 больше урона. Максимальный бонус +3.
            </p>
            <p>
              Победа над Белым оленем открывает чащу. С другой стороны можно войти по карте или отыскать три
              зацепки.
            </p>
          </>
        )
    }
  }
  return (
    <div className="phone">
      {warning && <aside>{warning}</aside>}
      {g.fight && r ? (
        <Duel
          key={g.fight.turn + '-' + g.fight.hearts}
          f={g.fight}
          g={g}
          send={send}
          exit={() => popup('return')}
        />
      ) : (
        <>
          <div className="frame" ref={frame}>
            <div className={'page ' + (g.intro !== 'home' ? 'opening' : view)}>
              <header>
                {g.intro === 'home' ? (
                  <button className="badge" onClick={() => nav('hero')}>
                    <span className="portrait">
                      {g.evolution.stage === 'nothing' ? <Ink /> : <Picture art={g.evolution.stage} />}
                    </span>
                    Ур. {level(g)}
                    {g.playDays.length >= 3 && <Icon name="flag" size={15} />}
                  </button>
                ) : (
                  <button className="wordmark" onClick={() => popup('help')}>
                    Shadow Path
                  </button>
                )}
                <button
                  className="badge bank"
                  aria-label={'Запас шагов ' + g.steps.bank}
                  onClick={() => popup('steps')}
                >
                  <Icon name="steps" size={18} />
                  {fmt(g.steps.bank)}
                  {!native && <Icon name="plus" size={16} />}
                </button>
              </header>
              {g.intro !== 'home'
                ? intro()
                : view === 'hero'
                  ? hero()
                  : view === 'map'
                    ? map()
                    : view === 'route'
                      ? journey()
                      : home()}
            </div>
          </div>
          {g.intro === 'home' && !g.summary && (
            <nav>
              {(Object.keys(names) as Tab[]).map((t) => (
                <button
                  key={t}
                  className={view === t ? 'current' : ''}
                  onClick={() => (t === 'route' && !r ? popup('journal') : nav(t))}
                >
                  <span>
                    <Icon name={t === 'route' && !r ? 'scroll' : t} size={23} />
                    {((t === 'hero' && canAdvanceEvolution(g.evolution)) ||
                      (t === 'home' && m && !missionLeft(g)) ||
                      (t === 'route' && r)) && <i />}
                  </span>
                  {t === 'route' && !r ? 'Журнал' : names[t]}
                </button>
              ))}
            </nav>
          )}
        </>
      )}
      {layer && (
        <div className="veil" onClick={() => popup(undefined)}>
          <section
            role="dialog"
            aria-label="Подробности"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="close" onClick={() => popup(undefined)} aria-label="Закрыть">
              <Icon name="close" />
            </button>
            {sheet(layer)}
          </section>
        </div>
      )}
    </div>
  )
}

void load().then((boot) => createRoot(document.getElementById('root')!).render(<App boot={boot} />))
