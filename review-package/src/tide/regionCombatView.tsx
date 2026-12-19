import { useEffect, useState } from 'react'
import { Shadow } from './CaveArt'
import { RiverArena } from './RiverArena'
import { damageFor, exposedDamage, encounterNames, intent, riverLoadout, riverSkills, skillReady, type CombatAction, type CombatBattle } from './regionCombat'
import './regionCombat.css'

function Watch({ battle: b }: { battle: CombatBattle }) {
  const i = intent(b)
  const heavy = i.kind === 'heavy' && b.result === 'ongoing'
  const open = i.kind === 'recover'
  const hidden = b.last?.move === 'cover' || (heavy && b.shield > 0)
  const gold = heavy ? '#fff4aa' : open ? '#8de7da' : '#efa654'
  return <svg viewBox="0 0 360 174" role="img" aria-label={'Старый дозор. '+i.title+(hidden?' · Нечто за обломками':'')} style={{width:'100%',display:'block',borderRadius:14}}>
    <defs>
      <linearGradient id="watchSky" x2="0" y2="1"><stop stopColor="#17182a"/><stop offset=".64" stopColor={heavy?'#c47237':'#89716a'}/><stop offset="1" stopColor="#20232b"/></linearGradient>
      <radialGradient id="watchSun"><stop stopColor={gold}/><stop offset="1" stopColor={gold} stopOpacity="0"/></radialGradient>
      <linearGradient id="watchSteel"><stop stopColor="#303446"/><stop offset=".46" stopColor="#aca292"/><stop offset=".5" stopColor="#605e60"/><stop offset="1" stopColor="#222633"/></linearGradient>
    </defs>
    <path fill="url(#watchSky)" d="M0 0H360V174H0z"/>
    <path fill="#352f41" d="M0 98L66 35 96 68 146 20 211 94 295 34 360 84V145H0Z"/>
    <path fill="#1a1c28" d="M0 0H119L96 11Q47 16 44 78V116H135V96H159V114H315V38L331 22V0H360V174H0Z"/>
    <path fill="#4b4341" d="M0 135L119 117 360 121V169L180 156 0 174Z"/>
    <path fill="none" stroke="#201f29" strokeWidth="3" d="M0 153L360 137M159 117L95 174M259 117L318 174M185 150L180 174"/>
    {heavy && <path fill="#ffb137" opacity=".5" stroke="#ffd87d" strokeWidth="2" d="M259 92L108 93 114 150 203 163Z"/>}
    <g opacity={b.result==='win'?.23:1} transform={open?'translate(0 9)':'translate(0 0)'}>
      <circle cx="260" cy="89" r={heavy?98:43} fill="url(#watchSun)"/>
      <path fill="#612e30" d="M235 73L216 135 257 124 312 141 285 73Z"/>
      <g fill="url(#watchSteel)" stroke="#151724" strokeWidth="2">
        <path d="M243 100L233 137H251L261 114 272 137H289L277 99Z"/>
        <path d="M241 68L217 78 224 95 240 90 244 109H277L282 88 293 98 301 80 279 68Z"/>
        <path d="M244 45L260 35 277 46 274 67 260 77 246 67Z"/>
        <path fill="#111421" d="M246 53L260 56 275 53 260 63Z"/>
        <g transform={'translate(224 88) rotate('+(heavy?-8:open?-137:-54)+')'}>
          <path fill={heavy?gold:'#c4c1b8'} d="M-5 0V-64L0-81 5-64V0Z"/><path fill="#ac7946" d="M-15-5H15V1H3V13H-3V1H-15Z"/>
        </g>
      </g>
      {open && <path d="M236 77L252 90 236 106M284 77L268 90 284 106" fill="#181c28" stroke={gold} strokeWidth="2"/>}
      <g stroke={gold} strokeWidth="3" transform="translate(260 90)">
        <circle r={open?15:9} fill={heavy?gold:'#392635'}/>
        {Array.from({length:8},(_,n)=><path key={n} d={heavy?'M0-12V-31':'M0-10V-15'} transform={'rotate('+n*45+')'}/>)}
        <circle r="4" fill={gold}/>
      </g>
    </g>
    {b.companion && <g transform="translate(42 125)"><path fill="#777878" stroke="#272836" strokeWidth="3" d="M-15 22L-17-4-8-19 8-23 17-6 14 21 1 15Z"/><path stroke="#ffd185" strokeWidth="3" d="M-6-8L0-6M6-6L11-9"/>{heavy&&<path d="M16-28Q36 0 16 24" fill="none" stroke="#9cdeed" strokeWidth="4"/>}</g>}
    <g transform={hidden?'translate(82 120)':'translate(150 117)'} opacity={b.heroHp?1:.3}>
      <path fill="#100f21" stroke="#928abc" strokeWidth="2" d="M-36 31Q-15 21-23-26L-8-15Q6-21 17-17L25-30Q33 1 18 14L26 30 7 23-5 30-14 22Z"/>
      <path stroke="#cbfff1" strokeWidth="4" d="M-3-3L6 0M15 0L21-5"/>
    </g>
    <path fill="#383744" stroke="#171624" strokeWidth="3" d="M55 156L69 125 85 117 90 95 110 89 121 129 137 137 130 158Z"/>
    <path fill="#786863" d="M69 125L91 129 111 114 110 89 121 129 91 144Z"/>
    <path d="M90 96L110 89 121 129 136 137" fill="none" stroke={heavy?'#ffdb82':'#b59c7d'} strokeWidth="3"/>
    {open && b.last && b.result!=='win' && <path key={b.round} d="M260 90L113 92 132 152 215 170Z" fill="#ffda83" opacity="0"><animate attributeName="opacity" values=".68;0" dur=".32s"/></path>}
  </svg>
}

function Terrace({battle:b}:{battle:CombatBattle}) {
  return <div className="rc-arena"><div className="rc-party"><div className="rc-player"><Shadow legs/>{b.companion&&<div className="rc-kremen" title="Кремень действует сам"><svg viewBox="0 0 56 67"><path d="m13 62-6-19 7-22 21-5 14 19-3 27-14-6-12 6z" fill="#71766b" stroke="#393f38" strokeWidth="3"/><path d="m19 31 8 3m10-3-5 3" stroke="#ecd995" strokeWidth="3"/><path d="m17 9 9-6 13 7-4 16-12 6-9-15z" fill="#9a9c8b" stroke="#545a4d" strokeWidth="2"/><path d="m36 38 15 4-2 20-13 4-6-12z" fill="#b8aa72" stroke="#4b4c3c" strokeWidth="2"/></svg></div>}</div></div>
  <div className="rc-side"><div className={b.result==='win'?'rc-faded':''} key={b.round}>
    <svg viewBox="0 0 160 160" className="rc-enemy" role="img" aria-label="Каменный страж">
      <ellipse cx="81" cy="142" rx="63" ry="9" fill="#121d18" opacity=".6"/><g stroke="#303930" strokeWidth="4"><path d="m53 97-10 39 28 2 11-32 8 32 27-1-13-40" fill="#62665d"/><path d="m51 51-30 19 3 45 26-4 5-31 3 24 44 1 4-25 8 37 27-4-4-44-34-19" fill="#777c6c"/><path d="m55 29 25-14 28 18-4 31-21 10-26-13z" fill="#a4a08a"/></g>
      <path d="m63 43 12 3m14 0 11-3" stroke="#f3c477" strokeWidth="5" strokeLinecap="round"/>
      <path d="m61 78 18 12 23-16m-16 21 4 12" fill="none" stroke="#c1b791" strokeWidth="3" opacity=".6"/>
    </svg></div></div></div>
}
export function CombatView({ battle, onAction, onDismiss }: { battle: CombatBattle; onAction: (a: CombatAction) => void; onDismiss: () => void }) {
  const [running,setRunning]=useState(false)
  const [speed,setSpeed]=useState(1)
  const i=intent(battle)
  const river = battle.id === 'backwater'
  const boss = battle.id === 'watchman'
  const strike = damageFor(i,'attack')
  const cost = strike >= battle.enemyHp ? 0 : exposedDamage(battle)
  const wait = boss ? (i.kind==='heavy'?2400:1700) : river ? 1600 : 950
  useEffect(()=>{
    if (!running || battle.result!=='ongoing') return
    const id=window.setTimeout(()=>onAction('auto'), wait/speed)
    return ()=>window.clearTimeout(id)
  },[running,speed,battle.round,battle.result,onAction,wait])
  const manual=(a:CombatAction)=>{setRunning(false);onAction(a)}
  return <section className="rc-battle" aria-label={'Бой: '+encounterNames[battle.id]}>
    <header className="rc-header"><div><small>Вылазка · ход {battle.round+1}</small><h2>{encounterNames[battle.id]}</h2></div><span className="rc-badge">{boss?'БОСС':'ВСТРЕЧА'}</span></header>
    {river ? <RiverArena battle={battle}/> : boss ? <Watch battle={battle}/> : <Terrace battle={battle}/>}
    <div className="rc-river-stats">
      <div className="rc-stat"><span>Нечто <em>{battle.heroHp}/{battle.heroMax}</em></span><i><b style={{width:100*battle.heroHp/battle.heroMax+'%'}}/></i></div>
      <div className="rc-stat rc-red"><span>{encounterNames[battle.id]} <em>{battle.enemyHp}/{battle.enemyMax}</em></span><i><b style={{width:100*battle.enemyHp/battle.enemyMax+'%'}}/></i></div>
    </div>
    {battle.result==='ongoing'?<>
    <div className={'rc-intent rc-'+i.kind}><strong>{i.title}{i.damage?' · '+exposedDamage(battle)+' урона':''}</strong><span>{i.detail}</span></div>
    {battle.companion&&<p className="rc-note">{i.damage>=4?'Кремень прикрывает · 3 урона уже вычтены':'Кремень атакует сам · 1 урона'}</p>}
    {river || boss ? <div className="rc-river-actions">
      <button type="button" onClick={()=>manual('attack')}><i aria-hidden="true">✦</i><span><strong>{boss && i.kind==='heavy' && battle.shield?'Из тени':boss && i.kind==='recover'?'В знак':'Удар тенью'}</strong><small>{strike} урона{cost ? cost>=battle.heroHp?' · смертельно':' · −'+cost+' HP':strike>=battle.enemyHp?' · добить':''}</small></span></button>
      <button type="button" onClick={()=>manual('cover')}><i aria-hidden="true">◈</i><span><strong>{boss?'За обломки':'За опору'}</strong><small>{boss && i.kind==='windup'?'Готовит удар на 8':i.damage?'Без потерь':'Щит на ход'}</small></span></button>
      {river && riverLoadout(battle.reserve).map(move => <button key={move} type="button" disabled={!skillReady(battle, move)} onClick={()=>manual(move)}>
        <i aria-hidden="true">{move==='snare'?'⌁':move==='pierce'?'⟡':'✚'}</i>
        <span><strong>{riverSkills[move].label}</strong><small>{battle.rest?.[move] ? 'Отдых · '+battle.rest[move] : move==='mend'?'+'+Math.min(5,battle.heroMax-battle.heroHp)+' HP':damageFor(i,move)+' урона'+(move==='snare' && i.kind==='heavy'?' · срыв рывка':move==='pierce' && i.kind==='guard'?' · сквозь тину':'')}</small></span>
      </button>)}
    </div> : <div className="rc-manual"><button type="button" onClick={()=>manual('attack')}>⚔ Атаковать</button><button type="button" onClick={()=>manual('cover')}>⛨ Укрыться</button></div>}
    <div className="rc-auto"><button type="button" onClick={()=>setRunning(v=>!v)}>{running?'Ⅱ Пауза':'▶ Автобой'}</button><span>Скорость</span>{[1,2,4].map(n=><button type="button" aria-pressed={speed===n} className={speed===n?'rc-active':''} key={n} onClick={()=>setSpeed(n)}>×{n}</button>)}</div>
    </>:<div className="rc-result"><strong>{battle.result==='win'?'Победа!':'Нечто проиграло'}</strong><span>{battle.result==='win'?'Враг больше не преграждает путь.':'Нечто вернётся домой. Зацепки сохранятся, вылазка начнётся сначала.'}</span><button type="button" onClick={onDismiss}>Продолжить</button></div>}
    <div className="rc-log" aria-live="polite">{battle.log.map((line,j)=><p key={j}>{line}</p>)}</div>
  </section>
}
