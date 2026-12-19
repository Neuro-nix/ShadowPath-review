import { RegionView } from './RegionView'
import { ForestView, echoDrops } from './ForestView'
import type { ForestAction } from './forest'
import { useForestTravel } from './useForestTravel'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { bankLimit, dailyLimit, dateKey, level, power, type Action, type Game } from './game'
import { branches, trail, trailLength, type Prologue, type Scene, type StoryAction } from './prologue'
import { Icon, fmt, Meter, type Glyph } from './visuals'
import { CaveArt, Shadow } from './CaveArt'
import './prologue.css'

type Send = (action: Action | { type: 'reset' }) => void
type Sheet = 'hero' | 'steps' | 'reset' | 'forest'
const storyText: Record<Scene, [string, string, string]> = {
  wake: [
    'Пролог',
    'Пробуждение',
    'Капля за каплей. Вода гулко стучит по камню. Кажется, я слышу её впервые.',
  ],
  move: [
    'Глубины пещеры',
    'Моя тень',
    'Подо мной тёмный след. Я пытаюсь встать, но у меня нет ног. А тень уже тянется к берегу.',
  ],
  fork: [
    'Карта пещеры',
    'Два прохода',
    'Слева журчит вода. Справа в темноте мерцают огоньки. Куда потянуться?',
  ],
  stream: [
    'Подземный ручей',
    'Два огонька',
    'Из воды на меня смотрит пара глаз. Я склоняюсь ближе. Они тоже.',
  ],
  reflection: [
    'Подземный ручей',
    'Нечто',
    'Так вот как я выгляжу. Ветер рябит воду, и на миг у меня становится сотня глаз.',
  ],
  grotto: [
    'Грибной грот',
    'Тёплый свет',
    'На выступе светится крошечный гриб. До него совсем чуть-чуть. Может, тень дотянется?',
  ],
  mushroom: [
    'Грибной грот',
    'Гриб-фонарик',
    'Получилось! Тень обвилась вокруг ножки. Свечение пробивается даже сквозь меня.',
  ],
  hall: [
    'Большой зал',
    'Тонкая нить',
    'Над головой проносятся летучие мыши. Что-то липнет к тени. По нити пробегает дрожь.',
  ],
  dodge: [
    'Встреча  ·  1 из 2',
    'Пещерный паук',
    'Паук целится в красную полосу. Куда отскочить, пока он не прыгнул?',
  ],
  catch: [
    'Встреча  ·  2 из 2',
    'Время действовать',
    'Паук промахнулся. Лапка застряла в паутине. Тень может удержать его, пока я проскользну.',
  ],
  won: [
    'Путь свободен',
    'Новый силуэт',
    'Нити лопаются. Паук исчезает в расщелине. Внизу, там, где была только тень, что-то шевелится.',
  ],
  legs: [
    'Эволюция  ·  Нечто',
    'Первый шаг',
    'Две крошечные ноги. Сначала одна. Потом другая. Я иду сам! Из-за камней льётся свет.',
  ],
  surface: [
    'За пределами пещеры',
    'Первое утро',
    'За старым деревом виднеется уступ. Оттуда я смогу разглядеть всю долину.',
  ],
  path: ['Окрестности', 'К скальному уступу', ''],
  summit: [
    'Окрестности  ·  3 из 3',
    'Скальный уступ',
    'За поляной и старым деревом тропа взбирается на скалы. Внизу, за рекой, золотится лес.',
  ],
  world: ['Карта мира', 'Пещера и окрестности', 'Я запомнил дорогу обратно. За рекой виднеется тропа в лес.'],
}

function stepWord(n: number) {
  if (n % 100 >= 11 && n % 100 <= 14) return 'шагов'
  if (n % 10 === 1) return 'шаг'
  return n % 10 >= 2 && n % 10 <= 4 ? 'шага' : 'шагов'
}

function WalkPanel({ g, send, close, reset }: { g: Game; send: Send; close: () => void; reset: () => void }) {
  const { steps } = g
  const [total, setTotal] = useState('')
  function exportGame() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(g, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'Shadow-Path-' + steps.day + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
  }
  return (
    <>
      <h2>Шаги в демо</h2>
      <div className="between sub">
        Зачтено сегодня{' '}
        <b>
          {fmt(steps.credited)} / {fmt(dailyLimit(g))}
        </b>
      </div>
      <Meter value={steps.credited} max={dailyLimit(g)} />
      <div className="between sub">
        В запасе{' '}
        <b>
          {fmt(steps.bank)} / {fmt(bankLimit(g))}
        </b>
      </div>
      <Meter value={steps.bank} max={bankLimit(g)} />
      <small>
        Пещера бесплатна. Снаружи каждые 10 шагов пути дают 1 опыт. Телефон здесь не передаёт шаги.
      </small>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const now = Date.now()
          send({ type: 'clock', now })
          send({
            type: 'read',
            total: Number(total),
            date: dateKey(Math.max(g.clock.now, now + g.clock.offset)),
          })
          close()
        }}
      >
        <label htmlFor="daily-total">Всего за сегодня · {fmt(steps.raw)}</label>
        <div className="between">
          <input
            id="daily-total"
            type="text"
            inputMode="numeric"
            required
            pattern="[0-9]+"
            maxLength={7}
            placeholder="Например, 5400"
            value={total}
            onChange={(e) => setTotal(e.target.value.replace(/\s/g, ''))}
          />
          <button className="outline" disabled={!total || Number(total) <= steps.raw}>
            Зачесть
          </button>
        </div>
        <small>Засчитывается только прирост.</small>
      </form>
      <div className="tools walkButtons">
        {[100, 500, 1000, 4000, 8000].map((amount) => (
          <button
            key={amount}
            className="outline"
            onClick={() => {
              send({ type: 'clock', now: Date.now() })
              send({ type: 'walk', amount })
              close()
            }}
          >
            +{fmt(amount)}
          </button>
        ))}
      </div>
      <div className="tools">
        <button className="outline" onClick={() => send({ type: 'skip', hours: 8 })}>
          +8 часов
        </button>
        <button className="outline" onClick={() => send({ type: 'skip', hours: 24 })}>
          Следующий день
        </button>
      </div>
      <small className="tip">
        Время в демо ·{' '}
        {new Date(g.clock.now).toLocaleString('ru-RU', {
          day: 'numeric',
          month: 'long',
          hour: '2-digit',
          minute: '2-digit',
        })}
      </small>
      <button className="textButton" onClick={exportGame}>
        Скачать сохранение
      </button>
      <button className="textButton" onClick={reset}>
        Начать заново
      </button>
    </>
  )
}

export function PrologueView({
  game: g,
  story: p,
  send,
  warning,
}: {
  game: Game
  story: Prologue
  send: Send
  warning?: string
}) {
  const [sheet, setSheet] = useState<Sheet>()
  const [changing, setChanging] = useState(false)
  const frame = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const last = useRef(-Infinity)
  const s = p.scene
  const left = trailLength - p.walked
  const close = () => setSheet(undefined)
  const steps = () => setSheet('steps')
  const hero = () => setSheet('hero')
  const active = g.forest && g.forest.stage !== 'map' ? g.forest : undefined
  const { travel, progress, finding, visible } = useForestTravel(active)
  function act(action: ForestAction['do']) {
    if (travel) return
    const now = performance.now()
    if (now - last.current < 270) return
    last.current = now
    if (action === 'listen') echoDrops()
    close()
    send({
      type: 'forest',
      rev: g.forest?.rev ?? 0,
      do: action,
      roll: action === 'thicket' ? Math.random() : undefined,
    })
  }
  const forest = () => setSheet('forest')
  useEffect(() => {
    frame.current?.scrollTo(0, 0)
  }, [s, visible?.stage, g.region?.trip?.id])
  useEffect(() => {
    if (!changing) return
    const timeout = setTimeout(() => setChanging(false), 3100)
    return () => clearTimeout(timeout)
  }, [changing])
  useEffect(() => {
    if (sheet) dialog.current?.showModal()
    else dialog.current?.close()
  }, [sheet])
  function choose(choice: StoryAction['choice']) {
    const now = performance.now()
    if (changing || now - last.current < 270) return
    last.current = now
    if (s === 'wake' && choice === 'next') echoDrops()
    send({ type: 'story', from: s, choice })
    if (choice === 'evolve' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setChanging(true)
      navigator.vibrate?.([30, 100, 55])
    }
  }
  function button(
    text: string,
    choice: StoryAction['choice'] = 'next',
    icon: Glyph = 'right',
    secondary = false,
  ) {
    return (
      <button className={secondary ? 'outline wide' : 'primary'} onClick={() => choose(choice)}>
        <Icon name={icon} />
        {text}
      </button>
    )
  }
  const [over, heading, copy] = storyText[s]
  let title = heading,
    detail = copy
  let controls: ReactNode
  switch (s) {
    case 'wake':
      controls = button('Открыть глаза', 'next', 'drop')
      break
    case 'move':
      controls = button('Оттолкнуться тенью', 'next', 'hero')
      break
    case 'fork': {
      const available = branches.filter((b) => !p.found.includes(b))
      if (p.legs) {
        title = 'Знакомый свод'
        detail = available.length ? 'Один проход я ещё не исследовал.' : 'Теперь я знаю каждый уголок пещеры.'
      } else if (p.found.length) {
        title = 'Дальше вглубь'
        detail = available.length
          ? 'В глубине шуршат крылья. Можно идти на звук или осмотреть второй проход.'
          : 'Оба прохода сходятся у большой каменной арки. За ней что-то шуршит.'
      }
      controls = (
        <>
          {p.legs
            ? button(p.walked === trailLength ? 'К карте мира' : 'На поверхность', 'back', 'map')
            : p.found.length > 0 && button('В большой зал')}
          {available.length > 0 && (
            <div className="duet">
              {available.map((b) => (
                <button key={b} className="outline" onClick={() => choose(b)}>
                  <Icon name={b === 'stream' ? 'drop' : 'cap'} />
                  {b === 'stream' ? 'К ручью' : 'В грот'}
                </button>
              ))}
            </div>
          )}
        </>
      )
      break
    }
    case 'stream':
      controls = button('Всмотреться в воду', 'next', 'drop')
      break
    case 'reflection':
      controls = (
        <>
          <button className="primary" onClick={hero}>
            <Icon name="hero" />
            Осмотреть себя
          </button>
          <button className="textButton" onClick={() => choose('next')}>
            К развилке
          </button>
        </>
      )
      break
    case 'grotto':
      controls = button('Дотянуться тенью', 'next', 'hero')
      break
    case 'mushroom':
      controls = button('Взять гриб и вернуться', 'next', 'cap')
      break
    case 'hall':
      controls = button('Посмотреть вверх', 'next', 'compass')
      break
    case 'dodge':
      if (p.hint) detail = 'Тень отдёрнулась от липких нитей. Справа есть свободное место!'
      controls = (
        <div className="duet">
          {button('Влево', 'left', 'route', true)}
          {button('Вправо', 'right', 'route', true)}
        </div>
      )
      break
    case 'catch':
      if (p.hint) detail = 'Покров спасает от укуса, но путь всё ещё закрыт. Нужно схватить паука за лапку.'
      controls = (
        <div className="duet">
          {button('Покров', 'shield', 'shield', true)}
          {button('Захват', 'snare', 'hero', true)}
        </div>
      )
      break
    case 'won':
      controls = button('Эволюция', 'evolve', 'hero')
      break
    case 'legs':
      controls = button('Выйти на свет')
      break
    case 'surface':
      controls = (
        <>
          {button('К уступу · ' + fmt(trailLength) + ' шагов', 'next', 'steps')}
          <button className="textButton" onClick={() => choose('explore')}>
            Осмотреть пещеру
          </button>
        </>
      )
      break
    case 'path': {
      let need = -p.walked
      const target = trail.find((point) => (need += point.cost) > 0)!
      title = target.name
      detail = 'До цели — ' + fmt(need) + ' ' + stepWord(need) + '. До конца тропы — ' + fmt(left) + '.'
      controls = (
        <>
          <Meter value={p.walked} max={trailLength} />
          <button className="primary" onClick={steps}>
            <Icon name="steps" />
            Добавить шаги
          </button>
          {p.walked === 0 && (
            <button className="textButton" onClick={() => choose('back')}>
              К выходу из пещеры
            </button>
          )}
        </>
      )
      break
    }
    case 'summit':
      controls = button('Открыть карту мира', 'next', 'map')
      break
    case 'world':
      if (g.forest?.open) {
        title = 'Пещера и лес'
        detail = 'Тропа за рекой ведёт к знакомой поляне. В пещере осталось моё убежище.'
      }
      controls = (
        <>
          <button className="primary" onClick={forest}>
            <Icon name="leaf" />
            Осмотреть лесную окраину
          </button>
          {g.forest?.open && (
            <button className="textButton" onClick={() => act('home')}>
              В убежище
            </button>
          )}
          <button className="textButton" onClick={() => choose('explore')}>
            Войти в пещеру
          </button>
        </>
      )
      break
  }
  return (
    <div className="phone prologue">
      {warning && <aside>{warning}</aside>}
      <div className="frame" ref={frame}>
        <main className="chapter">
          <header>
            <button className="badge" aria-label="Открыть карточку героя" onClick={hero}>
              <Shadow legs={p.legs} />
              Нечто
            </button>
            <button className="badge bank" aria-label={'Запас шагов ' + g.steps.bank} onClick={steps} disabled={!!travel}>
              <Icon name="steps" size={18} />
              {fmt(g.steps.bank)}
              <Icon name="plus" size={16} />
            </button>
          </header>
          {visible ? (
            <ForestView g={g} f={visible} act={act} steps={steps} travel={travel} progress={progress} finding={finding} />
          ) : g.forest?.open && s === 'world' ? (
            <RegionView game={g} send={send} onForest={forest} onHome={() => act('home')} onSteps={steps} />
          ) : (
            <>
              {' '}
              <CaveArt p={p} choose={choose} forest={s === 'path' ? steps : forest} changing={changing} />
              <div className={'narrative' + (changing ? ' transforming' : '')} key={s} aria-live="polite">
                <div className="eyebrow">{over}</div>
                <h1>{title}</h1>
                <p>{detail}</p>
                <div className="commands" inert={changing}>
                  {controls}
                </div>
                {s === 'wake' && <small>В пещере шаги не расходуются</small>}
              </div>
            </>
          )}{' '}
        </main>
      </div>
      <dialog
        ref={dialog}
        aria-label="Подробности"
        onCancel={close}
        onClick={(e) => {
          if (e.target === dialog.current) close()
        }}
      >
        <section key={sheet}>
          <button className="close" onClick={close} aria-label="Закрыть">
            <Icon name="close" />
          </button>
          {sheet === 'steps' && <WalkPanel g={g} send={send} close={close} reset={() => setSheet('reset')} />}
          {sheet === 'hero' && (
            <>
              <div className="portraitLarge">
                <Shadow legs={p.legs} />
              </div>
              <h2>Нечто</h2>
              {g.evolution.stage === 'shadowborn' && <p>Форма · Тенерождённый</p>}
              <div className="between sub">
                Уровень {level(g)} <b>Сила {power(g)}</b>
              </div>
              <p>
                {p.legs
                  ? 'Я научился ходить. Но стоит мне остановиться, как моя тень делает ещё один шаг.'
                  : p.found.includes('stream')
                    ? 'Глаза горят в темноте. Тень слушается меня, хотя иногда движется первой.'
                    : 'Я не помню, как здесь оказался. Подо мной камень, а дальше — темнота.'}
              </p>
              <div className="between sub">
                Опыт уровня <b>{Math.floor((g.steps.spent % 4000) / 10)} / 400</b>
              </div>
              <Meter value={g.steps.spent % 4000} max={4000} />
              {p.found.includes('grotto') && <p>Находка · Гриб-фонарик</p>}
              <button
                className="primary"
                onClick={() => {
                  close()
                  if (s === 'reflection') choose('next')
                }}
              >
                {s === 'reflection' ? 'К развилке' : 'Продолжить'}
              </button>
            </>
          )}
          {sheet === 'forest' && (
            <>
              <h2>Лесная окраина</h2>
              <div className="eyebrow">{g.forest?.open ? 'Знакомая тропа' : 'Первая экспедиция'}</div>
              <p>
                {g.forest?.open
                  ? 'Тропа к поляне свободна. Можно поискать припасы.'
                  : 'За кронами видна тонкая струйка дыма. Кто там?'}
              </p>
              <p>
                До поляны 4 000 шагов. До первой развилки — 400. В запасе {fmt(g.steps.bank)}. Путь можно
                продолжить завтра или бесплатно вернуться с добычей.
              </p>
              <button className="primary" onClick={() => act('start')}>
                Войти в лес
              </button>
            </>
          )}
          {sheet === 'reset' && (
            <>
              <h2>Начать заново?</h2>
              <p>Удалится прогресс пещеры и леса в этом браузере.</p>
              <button
                className="primary"
                onClick={() => {
                  setChanging(false)
                  send({ type: 'reset' })
                  close()
                }}
              >
                Сбросить игру
              </button>
              <button className="textButton" onClick={close}>
                Отмена
              </button>
            </>
          )}
        </section>
      </dialog>
    </div>
  )
}
