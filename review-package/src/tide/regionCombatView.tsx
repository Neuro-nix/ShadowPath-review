import { useEffect, useState } from 'react'
import { Shadow } from './CaveArt'
import { RiverArena } from './RiverArena'
import { encounterNames, intent, riverLoadout, riverSkills, skillReady, type CombatAction, type CombatBattle } from './regionCombat'
import './regionCombat.css'

function Opponent({ battle }: { battle: CombatBattle }) {
  const phase = intent(battle)
  if (battle.id === 'terrace') return (
    <svg viewBox="0 0 160 160" className="rc-enemy" role="img" aria-label="Каменный страж">
      <ellipse cx="81" cy="142" rx="63" ry="9" fill="#121d18" opacity=".6"/><g stroke="#303930" strokeWidth="4"><path d="m53 97-10 39 28 2 11-32 8 32 27-1-13-40" fill="#62665d"/><path d="m51 51-30 19 3 45 26-4 5-31 3 24 44 1 4-25 8 37 27-4-4-44-34-19" fill="#777c6c"/><path d="m55 29 25-14 28 18-4 31-21 10-26-13z" fill="#a4a08a"/></g>
      <path d="m63 43 12 3m14 0 11-3" stroke="#f3c477" strokeWidth="5" strokeLinecap="round"/>
      <path d="m61 78 18 12 23-16m-16 21 4 12" fill="none" stroke="#c1b791" strokeWidth="3" opacity=".6"/>
    </svg>
  )
  const raised = phase.kind === 'windup' || phase.kind === 'heavy'
  return (
    <svg viewBox="0 0 160 160" className="rc-enemy" role="img" aria-label={'Последний часовой — '+phase.title}>
      <ellipse cx="78" cy="142" rx="60" ry="9" fill="#141b1a"/><path d="M53 58 31 139l48-8 50 10-26-83z" fill="#653b31" stroke="#352b29" strokeWidth="3"/>
      <path d="m59 100-10 37 25 2 7-35 7 35 27-1-16-39" fill="#464b4a" stroke="#292f2d" strokeWidth="3"/>
      <path d="m53 58-19 13 9 30 16-2 2-20 4 24 32 1 7-26 9 21 16-7-16-32-19-4z" fill="#777878" stroke="#333936" strokeWidth="4"/>
      <path d="m53 23 25-15 29 13 0 32-26 16-27-15z" fill="#777c7a" stroke="#333937" strokeWidth="4"/><path d="m57 42 46-1-4 9-30 1z" fill="#232d2d"/><path d="m66 45 31-1" stroke="#e4c783" strokeWidth="3"/>
      <g transform={raised?'translate(114 59) rotate(-33)':'translate(110 105) rotate(35)'}><path d="M-4 3v-63l4-11 5 11V3" fill="#b9bcae" stroke="#454b44" strokeWidth="2"/><path d="M-11 2H11V7H-11zM-3 7h6v16h-6" fill="#87714b"/></g>
      <circle cx="79" cy="81" r={raised?12:9} fill={raised?'#ffe59a': '#aa955f'} opacity={phase.kind==='recover'?1:.9} className={raised?'rc-sun':''}/>
      <path d="M79 65v8m0 16v8M63 81h8m16 0h8M68 70l5 5m12 12 5 5m0-22-5 5m-12 12-5 5" stroke="#f8d77e" strokeWidth="2"/>
      <circle cx="79" cy="81" r="5" fill="#443a29"/>
    </svg>
  )
}
export function CombatView({ battle, onAction, onDismiss }: { battle: CombatBattle; onAction: (a: CombatAction) => void; onDismiss: () => void }) {
  const [running,setRunning]=useState(false)
  const [speed,setSpeed]=useState(1)
  const i=intent(battle)
  const river = battle.id === 'backwater'
  useEffect(()=>{
    if (!running || battle.result!=='ongoing') return
    const id=window.setTimeout(()=>onAction('auto'), (river ? 1600 : 950)/speed)
    return ()=>window.clearTimeout(id)
  },[running,speed,battle.round,battle.result,onAction,river])
  const manual=(a:CombatAction)=>{setRunning(false);onAction(a)}
  return <section className="rc-battle" aria-label={'Бой: '+encounterNames[battle.id]}>
    <header className="rc-header"><div><small>Вылазка · ход {battle.round+1}</small><h2>{encounterNames[battle.id]}</h2></div><span className="rc-badge">{battle.id==='watchman'?'БОСС':'ВСТРЕЧА'}</span></header>
    {river ? <>
      <RiverArena battle={battle}/>
      <div className="rc-river-stats">
        <div className="rc-stat"><span>Нечто <em>{battle.heroHp}/{battle.heroMax}</em></span><i><b style={{width:100*battle.heroHp/battle.heroMax+'%'}}/></i></div>
        <div className="rc-stat rc-red"><span>{encounterNames[battle.id]} <em>{battle.enemyHp}/{battle.enemyMax}</em></span><i><b style={{width:100*battle.enemyHp/battle.enemyMax+'%'}}/></i></div>
      </div>
    </> : <div className="rc-arena">
      <div className="rc-party"><div className="rc-stat"><span>Нечто · {battle.heroHp}/{battle.heroMax}</span><i><b style={{width:100*battle.heroHp/battle.heroMax+'%'}}/></i></div><div className="rc-player" key={'hero-'+battle.round}><Shadow legs/>{battle.companion&&<div className="rc-kremen" title="Кремень действует сам" aria-label="Кремень — спутник"><svg viewBox="0 0 56 67"><path d="m13 62-6-19 7-22 21-5 14 19-3 27-14-6-12 6z" fill="#71766b" stroke="#393f38" strokeWidth="3"/><path d="m19 31 8 3m10-3-5 3" stroke="#ecd995" strokeWidth="3"/><path d="m17 9 9-6 13 7-4 16-12 6-9-15z" fill="#9a9c8b" stroke="#545a4d" strokeWidth="2"/><path d="m36 38 15 4-2 20-13 4-6-12z" fill="#b8aa72" stroke="#4b4c3c" strokeWidth="2"/></svg></div>}</div></div>
      <div className="rc-side"><div className="rc-stat rc-red"><span>{encounterNames[battle.id]} · {battle.enemyHp}/{battle.enemyMax}</span><i><b style={{width:100*battle.enemyHp/battle.enemyMax+'%'}}/></i></div><div className={battle.result==='win'?'rc-faded':''} key={'foe-'+battle.round}><Opponent battle={battle}/></div></div>
    </div>
    }
    {battle.result==='ongoing'?<>
    <div className={'rc-intent rc-'+i.kind}><strong>{i.title}{!river&&i.damage?' · '+i.damage+' урона':''}</strong><span>{i.detail}</span></div>
    {battle.companion&&<p className="rc-note">Кремень сам защищает Нечто от сильных ударов и помогает атаковать.</p>}
    {river ? <div className="rc-river-actions">
      <button type="button" onClick={()=>manual('attack')}><i aria-hidden="true">✦</i><span><strong>Удар тенью</strong><small>Сильнее по открытому боку</small></span></button>
      <button type="button" onClick={()=>manual('cover')}><i aria-hidden="true">◈</i><span><strong>За опору</strong><small>Переждать атаку</small></span></button>
      {riverLoadout(battle.reserve).map(move => <button key={move} type="button" disabled={!skillReady(battle, move)} onClick={()=>manual(move)}>
        <i aria-hidden="true">{move==='snare'?'⌁':move==='pierce'?'⟡':'✚'}</i>
        <span><strong>{riverSkills[move].label}</strong><small>{battle.rest?.[move] ? 'Отдых · '+ battle.rest[move] : riverSkills[move].short}</small></span>
      </button>)}
    </div> : <div className="rc-manual"><button type="button" onClick={()=>manual('attack')}>⚔ Атаковать</button><button type="button" onClick={()=>manual('cover')}>⛨ Укрыться</button></div>}
    <div className="rc-auto"><button type="button" onClick={()=>setRunning(v=>!v)}>{running?'Ⅱ Пауза':'▶ Автобой'}</button><span>Скорость</span>{[1,2,4].map(n=><button type="button" aria-pressed={speed===n} className={speed===n?'rc-active':''} key={n} onClick={()=>setSpeed(n)}>×{n}</button>)}</div>
    </>:<div className="rc-result"><strong>{battle.result==='win'?'Победа!':'Нечто проиграло'}</strong><span>{battle.result==='win'?'Враг больше не преграждает путь.':'Нечто вернётся домой. Зацепки сохранятся, вылазка начнётся сначала.'}</span><button type="button" onClick={onDismiss}>Продолжить</button></div>}
    <div className="rc-log" aria-live="polite">{battle.log.map((line,j)=><p key={j}>{line}</p>)}</div>
  </section>
}

