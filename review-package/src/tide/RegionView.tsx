import { useState } from 'react'
import type { Game } from './game'
import { freshRegion, regionRoutes, watchOpen, type RegionAction, type RegionId } from './region'
import { riverSkills, type RiverSkill } from './regionCombat'
import { CombatView } from './regionCombatView'
import { RegionLocalMap, RegionWorldMap } from './regionMap'
import { fmt } from './visuals'
import './region.css'

type Props = { game: Game; send: (a: RegionAction) => void; onForest: () => void; onHome: () => void; onSteps: () => void }
type Command<T> = T extends RegionAction ? Omit<T, 'type' | 'rev'> : never

export function RegionView({ game, send, onForest, onHome, onSteps }: Props) {
  const [showHome, setShowHome] = useState(false)
  const r = game.region ?? freshRegion()
  const act = (command: Command<RegionAction>) => send({ type: 'region', rev: r.rev, ...command })
  const enter = (id: RegionId) => act({ do: 'enter', id })
  const t = r.trip
  if (r.battle) return <CombatView battle={r.battle} onAction={move => act({ do: 'turn', move })} onDismiss={() => act({ do: 'resolve' })} />
  if (t) {
    const route = regionRoutes[t.id]
    const p = route.points[t.point]
    const next = route.points[t.point + 1]
    const ready = !!next && !t.remaining
    return <section className="pr-region">
      <div className="eyebrow">Вылазка из пещеры</div>
      <h1>{route.title}</h1>
      <RegionLocalMap region={t.id} activeId={p.id} points={route.points.map((point, i) => ({
        id: point.id, label: point.label, available: i <= t.point || (ready && i === t.point + 1),
        visited: i < t.point || (i === t.point && !t.remaining), selected: i === t.point,
        description: i === t.point && !t.remaining ? point.detail : undefined,
        onSelect: ready && i === t.point + 1 ? () => act({ do: 'advance' }) : undefined,
      }))} />
      <div className="pr-story" aria-live="polite"><h2>{p.label}</h2>
        <p>{t.remaining ? 'Осталось пройти ' + fmt(t.remaining) + ' шагов. Путь продолжится, когда пополнится запас.' : p.detail}</p>
        {t.id === 'backwater' && r.companion && <p>Кремень присоединился к Нечто.</p>}
        {r.note && <p>{r.note}</p>}
      </div>
      <div className="pr-controls">
        {t.remaining > 0 && <button className="primary" onClick={onSteps}>Открыть шаги</button>}
        {ready && <button className="primary" onClick={() => act({ do: 'advance' })}>К точке «{next.label}» · {fmt(next.cost)} шагов</button>}
        {r.boss && !r.evolved && <button className="primary" onClick={() => act({ do: 'evolve' })}>{game.evolution.stage === 'nothing' ? 'Эволюционировать за осколок' : 'Подготовиться выйти за хребет'}</button>}
        {r.evolved && !r.outside && <button className="primary" onClick={() => act({ do: 'exit' })}>Открыть карту мира</button>}
        <button className="textButton" onClick={() => act({ do: 'home' })}>Вернуться в пещеру</button>
      </div>
    </section>
  }
  if (r.outside && !showHome) return <section className="pr-region">
    <div className="eyebrow">Карта мира · Дом</div>
    <h1>Земли Террейна</h1>
    <div className="pr-global">
      <svg viewBox="0 0 360 175" aria-hidden="true"><path fill="#263a31" d="M0 0h360v175H0z"/><path fill="#475549" d="m0 121 51-82 28 39 39-65 47 86 24-22 26 44 47-31 47 16 51-21v90H0z"/><path d="M122 121c53 4 82-30 120-23l38 5" fill="none" stroke="#cdb57d" strokeWidth="3" strokeDasharray="4 7"/><circle cx="122" cy="121" r="10" fill="#deb973"/><circle cx="280" cy="103" r="10" fill="#557062" stroke="#deb973" strokeWidth="2"/></svg>
      <button className="outline" onClick={() => setShowHome(true)}>Подгорье · Дом</button>
      <span>Дорога за хребтом · регион впереди</span>
    </div>
    <p>Дозор больше не закрывает проход. Подгорье остаётся домом; дальше карта ещё не разведана.</p>
  </section>
  const canWatch = watchOpen(r)
  return <section className="pr-region">
    <div className="eyebrow">Домашний регион</div>
    <h1>Подгорье</h1>
    <p>Отсюда Нечто отправляется в вылазки и возвращается домой.</p>
    <RegionWorldMap activeId="cave" places={[
      { id:'cave', label:'Пещера', visited:true, onSelect:onHome },
      { id:'forest', label:'Лесная окраина', visited:true, onSelect:onForest, description:game.forest?.clasp ? 'Застёжка найдена' : 'Застёжка — необязательная улика' },
      { id:'backwater', label:'Речная заводь', visited:r.trail, onSelect:()=>enter('backwater') },
      { id:'terrace', label:'Каменная терраса', visited:r.overlook, onSelect:()=>enter('terrace') },
      { id:'watch', label:'Старый дозор', available:canWatch, visited:r.boss, onSelect:()=>enter('watch') },
      { id:'outside', label:'Другие земли', available:r.evolved, visited:r.outside, onSelect:!r.outside ? ()=>act({do:'exit'}) : undefined },
    ]} />
    <div className="pr-story" aria-live="polite">
      {r.note && <p>{r.note}</p>}
      <p>Сухая тропа: {r.trail ? 'найдена' : 'ещё не найдена'} · Вид на дозор: {r.overlook ? 'открыт' : 'ещё не открыт'}</p>
      {r.companion && <p>Спутник: Кремень.</p>}
      {game.forest?.clasp && <p>Вещдок: застёжка с солнцем.</p>}
    </div>
    {!r.companion && <details className="pr-prep" open>
      <summary>Подготовка к переправе <span>2 из 3 приёмов</span></summary>
      <p>Удар и укрытие доступны всегда. Выбери, какой приём оставить дома.</p>
      <div className="pr-prep-skills">
        {(Object.entries(riverSkills) as [RiverSkill, (typeof riverSkills)[RiverSkill]][]).map(([key,skill]) => {
          const equipped = (r.reserve ?? 'mend') !== key
          return <button type="button" key={key} aria-pressed={equipped} onClick={() => {
            if (equipped) act({ do: 'reserve', reserve: key })
          }}><strong>{skill.label}</strong><small>{skill.short}</small><span>{equipped ? 'Взято · убрать' : 'В запасе'}</span></button>
        })}
      </div>
    </details>}
    <fieldset className="pr-tactic">
      <legend>Тактика автобоя на вылазку</legend>
      {([['balanced','Сдержанно'],['guarded','Беречь здоровье'],['aggressive','Напирать']] as const).map(([tactic, label]) =>
        <button key={tactic} className="outline" aria-pressed={(r.tactic ?? 'balanced') === tactic} onClick={() => act({ do: 'tactic', tactic })}>{label}</button>)}
    </fieldset>
    <div className="pr-controls">
      {r.outside && <button className="outline" onClick={() => setShowHome(false)}>К карте мира</button>}
      {!r.trail && <button className="primary" onClick={() => enter('backwater')}>На Речную заводь</button>}
      {!r.overlook && <button className="primary" onClick={() => enter('terrace')}>На Каменную террасу</button>}
      {canWatch && <button className="primary" onClick={() => enter('watch')}>К Старому дозору</button>}
      {r.boss && !r.evolved && <button className="primary" onClick={() => act({ do: 'evolve' })}>{game.evolution.stage === 'nothing' ? 'Эволюционировать за осколок' : 'Подготовиться выйти за хребет'}</button>}
      {r.evolved && !r.outside && <button className="primary" onClick={() => act({ do: 'exit' })}>Открыть карту мира</button>}
      <button className="textButton" onClick={onForest}>Вернуться на Лесную окраину</button>
      <button className="textButton" onClick={onHome}>В убежище</button>
    </div>
  </section>
}
