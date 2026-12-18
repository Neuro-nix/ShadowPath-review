import { Shadow } from './CaveArt'
import { beddingWood, path, thicket, total, type Forest, type ForestAction } from './forest'
import type { Game } from './game'
import { Picture, fmt, Loot, Meter } from './visuals'
import cave from './art/cavern.webp'
import forestArt from './art/forest-map.webp'
import { along, mapPoint, mapSize, rest, trajectory, type Pt } from './forestMap'
import { useLayoutEffect, useRef, useState } from 'react'
import './forest.css'

const choices: Partial<Record<Forest['stage'], Record<string, ForestAction['do']>>> = {
  fork: { 'Старый пень': 'stump', Заросли: 'thicket' },
  brook: { 'Старая стоянка': 'follow' },
  camp: { Следы: 'track', Поляна: 'track' },
}
function TrailMap({ f, act, steps }: { f: Forest; act: (a: ForestAction['do']) => void; steps: () => void }) {
  const d = f.distance
  const nodes = [...path]
  if (f.branch === 'thicket') nodes[2] = thicket
  const found = nodes.findIndex((n) => n.at > d)
  const i = found < 0 ? nodes.length - 1 : Math.max(1, found)
  const prev = nodes[i - 1],
    dest = nodes[i] ?? nodes[nodes.length - 1]
  const t = dest.at > prev.at ? (d - prev.at) / (dest.at - prev.at) : 1
  const way = trajectory(prev.name, dest.name)
  const hero = along(way, t)
  const goal = mapPoint(dest.name) ?? hero
  const box = useRef<HTMLDivElement>(null)
  const [view, setView] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const measure = () => setView({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // Camera: frame the hero together with the places one can go next, as close as they allow.
  const pick = choices[f.stage] ?? {}
  const focus = [hero, goal, ...Object.keys(pick).flatMap((n) => mapPoint(n) ?? [])]
  const minX = Math.min(...focus.map((p) => p.x)),
    maxX = Math.max(...focus.map((p) => p.x))
  const minY = Math.min(...focus.map((p) => p.y)),
    maxY = Math.max(...focus.map((p) => p.y))
  // Visible band: below the header, above the fade into the text panel.
  const top = 64,
    bottom = view.h * 0.9
  const seen = bottom - top
  const k = Math.min(
    view.w / 1300,
    Math.max(view.w / mapSize.width, Math.min(view.w / (maxX - minX + 560), seen / (maxY - minY + 520))),
  )
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
  const tx = clamp(view.w / 2 - ((minX + maxX) / 2) * k, view.w - mapSize.width * k, 0)
  const ty = clamp((top + bottom) / 2 - ((minY + maxY) / 2) * k, view.h - mapSize.height * k, 0)
  const here = t >= 1 ? dest.name : t <= 0 ? prev.name : ''
  const labels = [...path, thicket]
  const pct = (p: Pt) => ({
    left: (p.x / mapSize.width) * 100 + '%',
    top: (p.y / mapSize.height) * 100 + '%',
  })
  return (
    <div className="woodMap" ref={box} aria-label="Карта лесной окраины">
      {view.w > 0 && (
        <div
          className="woodWorld"
          style={{ width: mapSize.width * k, height: mapSize.height * k, transform: `translate(${tx}px, ${ty}px)` }}
        >
          <img src={forestArt} alt="" draggable={false} />
          <svg viewBox={`0 0 ${mapSize.width} ${mapSize.height}`} aria-hidden="true">
            {f.stage === 'walking' && (
              <polyline
                points={rest(way, t)
                  .map((p) => `${p.x},${p.y}`)
                  .join(' ')}
                fill="none"
                stroke="#ffe3a6"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray="1 26"
                opacity=".9"
              />
            )}
          </svg>
          {labels.map((n) => {
            const at = mapPoint(n.name)
            if (!at) return null
            const action = pick[n.name]
            const active = !!action || (f.stage === 'walking' && n === dest)
            const seen = n === thicket ? f.explored & 2 : n === path[2] ? f.explored & 1 : n.at <= f.known
            const tap = action ? () => act(action) : f.stage === 'walking' && n === dest ? steps : undefined
            return (
              <button
                key={n.name}
                type="button"
                className={'place' + (active ? ' goal' : '') + (seen || active ? '' : ' hidden')}
                style={pct(at)}
                disabled={!tap}
                onClick={tap}
                aria-label={n.name}
              >
                <i />
                {(active || seen) && n.name !== here && <b>{n.name}</b>}
              </button>
            )
          })}
          <div className="walker" style={pct(hero)}>
            <Shadow legs />
          </div>
        </div>
      )}
    </div>
  )
}
function Campfire({ f }: { f: Forest }) {
  return (
    <svg viewBox="0 0 360 300" className="campfire" role="img" aria-label="Девушка и её спутник у огня">
      <defs>
        <radialGradient id="embers">
          <stop stopColor="#ffb34d" stopOpacity=".95" />
          <stop offset="1" stopColor="#ff9235" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M0 229Q90 209 185 224T360 213V300H0Z" fill="#0b1821" opacity=".88" />
      <ellipse cx="170" cy="209" rx="152" ry="92" fill="url(#embers)" />
      <g transform="translate(121 162)">
        <path d="M-20 6Q-34 -40 -9 -44Q15 -52 17 -26L24 4Z" fill="#6b382b" />
        <ellipse cy="-24" rx="13" ry="16" fill="#ffca94" />
        <path d="M-17 -18Q-20 -49 -1 -44Q15 -46 17 -26Q6 -26 -6 -35Z" fill="#87452e" />
        <path d="M-10 -9L-25 53Q-8 63 22 54L9 -9Z" fill="#527e76" />
        <path d="M-15 -9L10 0L15 -10Z" fill="#ffd487" />
        <path d="M8 4L15 19L31 13" fill="none" stroke="#eab583" strokeWidth="6" strokeLinecap="round" />
        <path d="M-9 57v12m17 -13v13" stroke="#372428" strokeWidth="8" />
      </g>
      <g className={f.stage === 'death' ? 'intervene' : ''} transform="translate(232 148)">
        <path d="M-13 -10L-35 67Q-4 78 35 64L17 -9Z" fill="#25343c" />
        <ellipse cy="-25" rx="15" ry="19" fill="#d4996c" />
        <path d="M-16 -26Q-21 -53 8 -46Q24 -42 13 -13L8 -31L-9 -36Z" fill="#35292a" />
        <path d="M-16 -9L12 -5L25 44L-18 45Z" fill="#704834" />
        <path d="M-13 -10L16 -12L8 2Z" fill="#adb5a4" />
        <path d="M-9 42L-15 81M9 42L20 81" stroke="#272128" strokeWidth="14" />
      </g>
      <g className="flames">
        <path d="M151 235Q136 222 157 201L160 216Q175 192 164 176Q198 211 181 235Z" fill="#ff8a30" />
        <path d="M158 236Q148 224 174 207Q170 219 178 233Z" fill="#fff4b0" />
      </g>
      <path d="M143 238l49 -4m-4 8l-43 -10" stroke="#442e29" strokeWidth="6" strokeLinecap="round" />
    </svg>
  )
}
function Art({ f, act, steps }: { f: Forest; act: (a: ForestAction['do']) => void; steps: () => void }) {
  const home = ['rebirth', 'home', 'report'].includes(f.stage)
  const people = ['travelers', 'death'].includes(f.stage)
  return (
    <div className={'landscape woods ' + f.stage}>
      {home ? (
        <>
          <svg className="painting" viewBox="3 3 506 760" preserveAspectRatio="xMidYMid slice">
            <image href={cave} width="1024" height="1536" />
          </svg>
          {f.open && (
            <svg
              className="caveNiche"
              viewBox="0 0 180 112"
              role="img"
              aria-label={f.bedMade ? 'Лежанка в сухой нише' : 'Голый камень под навесом'}
            >
              <path d="M3 89 20 57 36 19 96 4 153 15 175 51 174 89 133 110 37 108Z" fill="#1c212c" />
              <path d="M23 84 38 43 65 27 112 25 150 40 163 83 131 99 47 98Z" fill="#0c111b" />
              <path d="M12 82 55 72 138 74 174 87 131 104 40 103Z" fill="#45454e" stroke="#797072" strokeWidth="2" />
              <path
                d="M21 57 36 19 96 4 153 15 174 48 142 35 91 26 51 37Z"
                fill="#514b52"
                stroke="#686064"
                strokeWidth="2"
              />
              {f.bedMade && (
                <g className="nicheBed">
                  <path d="m36 85 34-16 51 1 32 13-16 13-73 1Z" fill="#b99655" stroke="#e6bf74" strokeWidth="2" />
                  <path
                    d="m57 87 23-12m-10 17 27-16m-10 15 29-14m-7 14 20-10m-83 7 26 7m56-24 25 12"
                    fill="none"
                    stroke="#e6c780"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <path
                    d="m42 84 23 13m73-18 15 5-17 11"
                    fill="none"
                    stroke="#65492c"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </g>
              )}
            </svg>
          )}
          <div className="den">
            {(f.open || f.stage === 'rebirth') && <i />}
            <Shadow legs />
          </div>
        </>
      ) : (
        <>
          <div className="painting">
            <Picture art="edge" />
          </div>
          {people ? (
            <>
              <Campfire f={f} />
              <div className={'watcher ' + f.choice}>
                <Shadow legs />
              </div>
            </>
          ) : (
            <TrailMap f={f} act={act} steps={steps} />
          )}
        </>
      )}
    </div>
  )
}
export function ForestView({
  g,
  f,
  act,
  steps,
}: {
  g: Game
  f: Forest
  act: (a: ForestAction['do']) => void
  steps: () => void
}) {
  const d = f.distance
  const next = d < 1000 && f.branch === 'thicket' ? thicket : path.find((n) => n.at > d)
  const take = (a: ForestAction['do'], text: string, minor = false) => (
    <button className={minor ? 'outline wide' : 'primary'} onClick={() => act(a)}>
      {text}
    </button>
  )
  const stock = (
    <span className="stores">
      Запас дома <Loot bag={g.inventory} all />
    </span>
  )
  const heading = {
    map: 'Карта',
    walking: next?.name,
    fork: 'Две тропы',
    brook: 'У ручья',
    camp: 'Ещё тёплые угли',
    travelers: 'Двое у огня',
    death: 'Мгновение',
    rebirth: 'Капля за каплей',
    home: 'Убежище',
    report: d === total ? 'Знакомая поляна' : 'Обратный путь',
  }[f.stage]
  const copy = {
    map: '',
    walking:
      d >= 3000
        ? 'На сырой земле — два ряда следов. Один след почти вдвое длиннее другого.'
        : d >= 2300
          ? 'От кострища вглубь леса тянутся следы.'
          : d >= 1500
            ? 'Ветер принёс запах дыма.'
            : d >= 1000
              ? 'Меж корнями звенит вода.'
              : 'На свежем срезе дерева блестит смола. Тропа уходит под корни.',
    fork: 'Подбираю ветку. У пня есть ещё. В зарослях блестит руда, но в листве шевелится зверёк.',
    brook:
      (f.branch === 'stump'
        ? 'В трухлявом пне нашлась сухая древесина.'
        : f.rich
          ? 'Зверёк скрылся. Под корнями — россыпь руды.'
          : 'Зверёк рванулся на шум. Убегая, я выронил ветку.') +
      ' В воде нахожу кусочек руды. На камне — обрывок ткани.',
    camp: f.open
      ? 'В траве пять монет. От кострища тянутся старые следы. Сегодня здесь тихо.'
      : 'В траве пять монет. От кострища ведут две цепочки следов. За деревьями слышен смех.',
    travelers:
      'Девушка смеётся и дует на горячую кружку. Её спутник подбрасывает ветку в костёр. Я впервые слышу такие голоса.',
    death:
      f.choice === 'approach'
        ? 'Я делаю шаг. Девушка с улыбкой наклоняется ко мне. «Осторожно!» Мужчина вскакивает, заслоняет её. Удар. «Постой, оно же…»'
        : '«Там кто-то есть… в тени», — тихо говорит девушка. Моя тень дрогнула. Мужчина бросается наперерез. Удар. «Ты… зачем?»',
    rebirth:
      'Я погиб. И всё же слышу, как вода стучит о камень. Из тёмного пятна собирается моё тело. Снова здесь. Делаю шаг. Ножки на месте.',
    home: 'Здесь я впервые открыл глаза. Теперь знаю, куда вернусь. Тёмный след на камне едва заметно дышит.',
    report:
      d === total
        ? 'Остался только холодный круг золы. Я вернулся в пещеру.'
        : 'Я вернулся в пещеру. В следующий раз начну у входа в лес.',
  }[f.stage]
  const onTrail = ['walking', 'fork', 'brook', 'camp'].includes(f.stage)
  return (
    <>
      <Art f={f} act={act} steps={steps} />
      <div className="narrative forestText" aria-live="polite">
        <div className="eyebrow">
          {onTrail
            ? `Лесная окраина · ${fmt(d)} / ${fmt(total)}`
            : f.stage === 'death'
              ? 'Тишина'
              : f.stage === 'travelers'
                ? 'Поляна · 4 000 шагов'
                : 'Пещера'}
        </div>
        <h1>{heading}</h1>
        <p>{copy}</p>
        {onTrail && (
          <>
            <Meter value={d} max={total} />
            <div className="stores">
              В пути <Loot bag={f.loot} all />
            </div>
          </>
        )}
        <div className="commands">
          {f.stage === 'walking' && next && (
            <button className="primary" onClick={steps}>
              Ещё {fmt(next.at - d)} шагов · Добавить
            </button>
          )}
          {f.stage === 'fork' && (
            <>
              {take('stump', 'Пень · 600 · +3 древесины')}
              {take('thicket', 'Заросли · 600 · шанс 75% на +3 руды', true)}
              <small>Неудача в зарослях: −1 древесина из добычи.</small>
            </>
          )}
          {f.stage === 'brook' && take('follow', 'К стоянке · 800 шагов')}
          {f.stage === 'camp' && take('track', 'По следам к поляне · 1 700 шагов')}
          {onTrail && (
            <button className="textButton" onClick={() => act('retreat')}>
              Забрать добычу и уйти · бесплатно
            </button>
          )}
          {f.stage === 'travelers' && (
            <>
              {take('approach', 'Подойти ближе')}
              {take('shadow', 'Остаться в тени', true)}
            </>
          )}
          {f.stage === 'death' && take('listen', 'Прислушаться')}
          {f.stage === 'rebirth' && take('rise', 'Оглядеться')}
          {['home', 'report'].includes(f.stage) && (
            <>
              {f.stage === 'report' && (
                <div className="stores">
                  Пройдено: {fmt(d)} <Loot bag={f.loot} all />
                </div>
              )}
              {stock}
              {f.stage === 'home' && (
                <div className="nichePanel">
                  <h2>{f.bedMade ? 'Лежанка готова' : 'Сухая ниша'}</h2>
                  <p>
                    {f.bedMade
                      ? 'Тень подтянула сухую траву, а ветки удерживают её на месте. Теперь здесь можно свернуться клубком.'
                      : 'Под каменным навесом сухо. Сюда можно подтянуть траву и прижать её ветками.'}
                  </p>
                  {!f.bedMade && (
                    <>
                      <button
                        className="primary"
                        disabled={g.inventory.wood < beddingWood}
                        onClick={() => act('makeBed')}
                      >
                        Устроить лежанку · {beddingWood} древесины
                      </button>
                      {g.inventory.wood < beddingWood && (
                        <small>
                          Не хватает: {beddingWood - g.inventory.wood}. На Лесной окраине у старого пня можно собрать
                          ветки и вернуться досрочно.
                        </small>
                      )}
                    </>
                  )}
                </div>
              )}
              {take('map', 'К карте мира')}
            </>
          )}
        </div>
      </div>
    </>
  )
}

// Called only from a direct tap. Muted/unsupported audio never blocks the scene.
export function echoDrops() {
  if (typeof AudioContext === 'undefined') return
  try {
    const audio = new AudioContext()
    void audio.resume().catch(() => {})
    for (const delay of [0, 0.69, 1.62]) {
      for (const echo of [0, 0.13, 0.26]) {
        const at = audio.currentTime + 0.04 + delay + echo
        const note = audio.createOscillator(),
          volume = audio.createGain()
        note.frequency.setValueAtTime(delay === 0.69 ? 580 : 710, at)
        note.frequency.exponentialRampToValueAtTime(1250, at + 0.085)
        volume.gain.setValueAtTime(0.0001, at)
        volume.gain.exponentialRampToValueAtTime(0.06 * Math.exp(-echo * 12), at + 0.008)
        volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.27)
        note.connect(volume).connect(audio.destination)
        note.start(at)
        note.stop(at + 0.3)
      }
    }
    window.setTimeout(() => void audio.close().catch(() => {}), 2800)
  } catch {
    return
  }
}
