import { useId } from 'react'
import { Shadow } from './CaveArt'
import { intent, type CombatBattle } from './regionCombat'

function RiverBackdrop() {
  const id = useId()
  const c = (key: string) => 'url(#' + id + key + ')'
  const pine = 'M0 108L0 45-8 60-6 49-17 65-12 60-26 78-16 74-34 99-15 93-23 105H-6Z'
  return <svg viewBox="0 0 400 265" preserveAspectRatio="xMidYMid slice" className="rc-river-backdrop" aria-hidden="true">
    <defs>
      <linearGradient id={id+'air'} x2=".15" y2="1"><stop stopColor="#17243d"/><stop offset=".48" stopColor="#476b69"/><stop offset="1" stopColor="#b9c59d"/></linearGradient>
      <linearGradient id={id+'river'} x2=".4" y2="1"><stop stopColor="#779c8f"/><stop offset=".5" stopColor="#254c62"/><stop offset="1" stopColor="#183744"/></linearGradient>
      <linearGradient id={id+'land'} x2=".3" y2="1"><stop stopColor="#496454"/><stop offset=".48" stopColor="#253f3c"/><stop offset="1" stopColor="#142a2b"/></linearGradient>
      <linearGradient id={id+'wood'} x2=".05" y2="1"><stop stopColor="#aa8e61"/><stop offset="1" stopColor="#4d5141"/></linearGradient>
      <radialGradient id={id+'mist'}><stop stopColor="#c2e3af" stopOpacity=".7"/><stop offset="1" stopColor="#c2e3af" stopOpacity="0"/></radialGradient>
    </defs>
    <path d="M0 0H400V265H0Z" fill={c('air')}/>
    <ellipse cx="219" cy="83" rx="180" ry="74" fill={c('mist')}/>
    <circle cx="245" cy="49" r="17" fill="#d8e0aa" opacity=".74"/>
    <path d="M0 93 56 54 102 82 142 61 191 103 231 79 259 90 316 50 400 100V153H0Z" fill="#597d73"/>
    <path d="M0 100 38 84 77 111 102 92 158 128 229 112 270 127 311 110 360 72 400 83V153H0Z" fill="#3b6159"/>
    <g fill="#264c48" opacity=".95">{[10,29,48,91,100,127,145,170,199,282,309,327,346,373,397].map((x,j)=>
      <g key={x} transform={`translate(${x} ${87+(j*11)%22}) scale(${.28+(j%4)*.065})`}><path d={pine}/><path d={pine} transform="scale(-1 1)"/></g>)}</g>
    <path d="M137 141C182 123 246 119 284 128s15 23 4 32 20 40 112 28v77H0V152Z" fill={c('river')}/>
    <path d="M0 128Q54 131 93 142t101 6q-49 22-79 41T73 230l28 35H0Zm400-20c-43 6-60 15-65 24s5 22 65 24Z" fill={c('land')}/>
    <path d="M0 171q63-17 119-10L42 216 0 217Z" fill="#60745c" opacity=".6"/>
    <g fill="none" stroke="#98c6b1" strokeLinecap="round" opacity=".45">
      <path d="M222 147q31-6 58-1m-93 25q58-12 100-5m-78 18q23-4 42-2m6 18q62 4 117-8m-137 25q69 3 120-7m-58 28q50 0 86-6"/>
      <path d="M282 155h19m-108 39h36m-84 24h41m-75 21h35M300 181h36" opacity=".7"/>
    </g>
    <path d="M43 210 256 169l45 14-207 55Z" fill="#14262b" opacity=".8"/>
    <g fill={c('wood')} stroke="#343d33" strokeWidth="1.4">{Array.from({length:13},(_,j)=>{
      const x=35+j*17,y=209-j*2.9
      return <path key={j} d={`M${x} ${y}l17 -3 53 24 -18 5Z`}/>
    })}</g>
    <g strokeLinecap="round" strokeLinejoin="round"><path d="M40 210v-27m49 53v-29m144-32v-19m55 47v-25" stroke="#211f1c" strokeWidth="8"/><path d="M41 185q102-12 191-26m-143 49q107-14 200-28" fill="none" stroke="#c0a873" strokeWidth="2.5"/></g>
    <g fill="#152d32">{[0,27,62,351,384,418].map((x,j)=><g key={x} transform={`translate(${x} ${65+(j*19)%34}) scale(${.85+(j%2)*.3})`}><path d={pine}/><path d={pine} transform="scale(-1 1)"/></g>)}</g>
    <path d="m0 242 18-15 19-3 7 15 22-3 16 12 26-3 16 20H0Zm400-43-19 12-10 16-26 4-12 20-27 14h94Z" fill="#263e3c"/>
    <path d="m3 243 24-15 12 6m331-5 12-9 10 3m-337 20 16-3 10 6" fill="none" stroke="#466155" strokeWidth="4" strokeLinecap="round"/>
    <g stroke="#9aaa71" strokeWidth="2" fill="none"><path d="M17 252q7-26 14-38m-9 40q-8-21-15-26m22 28q12-19 21-21M369 249q3-33 14-49m-8 54q8-27 20-31m-23 28q-4-23-13-31m-31 44q2-14 15-26"/></g>
    <g fill="#f3d48a"><circle cx="57" cy="169" r="1.6"/><circle cx="331" cy="133" r="1.6"/><circle cx="368" cy="159" r="1.3"/><circle cx="120" cy="142" r="1.4"/></g>
  </svg>
}
function Crawler() {
  const id = useId()
  return <svg viewBox="0 0 190 132" role="img" aria-label="Тинный ползун">
    <defs><linearGradient id={id+'shell'} x2=".3" y2="1"><stop stopColor="#a1ab67"/><stop offset=".4" stopColor="#58745e"/><stop offset="1" stopColor="#263f3e"/></linearGradient>
      <linearGradient id={id+'face'} x2=".2" y2="1"><stop stopColor="#576451"/><stop offset="1" stopColor="#23333b"/></linearGradient></defs>
    <ellipse cx="96" cy="116" rx="80" ry="11" fill="#12282b" opacity=".8"/>
    <path className="rc-crawler-tail" d="M126 85q35-1 37-28t20-21q-11 15-11 31-2 31-41 34" fill="#48665c" stroke="#1d3333" strokeWidth="3"/>
    <g fill="#426056" stroke="#1c3334" strokeWidth="3" strokeLinejoin="round"><path d="M91 82 64 102 51 117l17 1 22-15 22-14Z"/><path d="M129 80q10 7 16 24l17 13-24 1-22-22Z"/></g>
    <path d="M15 87q15-17 38-28l15-28 18 7 22-13 12 13 17-1 15 19q12 18-4 36l-18 14-34-7-17 5-54-4Z" fill={`url(#${id}shell)`} stroke="#213b38" strokeWidth="4" strokeLinejoin="round"/>
    <path d="m52 66 28-19 22-2q16 7 21 13m-85 5 18-8 16-13m42 27 17-10 14 12" fill="none" stroke="#bdc37c" strokeWidth="3" opacity=".65" strokeLinecap="round"/>
    <path d="M22 88q15-6 22-17 19-4 26 9l-7 13-25 8-16-4Z" fill={`url(#${id}face)`}/>
    <path d="M39 82q10-9 19-5l-7 9Z" fill="#f5ce7a"/><path d="m49 79-2 4" stroke="#25212a" strokeWidth="2" strokeLinecap="round"/>
    <path d="m26 91 10 3 18-6" fill="none" stroke="#1e282b" strokeWidth="3" strokeLinecap="round"/><path d="m34 91 5 7 5-10" fill="#d7dab0"/>
    <path d="M66 84q-6 11-23 16l-11 15 19 1 12-10q17-6 25-22m16 5q15 20 0 23l-16 5 22 5 11-7-2-16" fill="#3f5c52" stroke="#203536" strokeLinejoin="round" strokeWidth="3"/>
    <path d="m33 113-6 6m16-4-2 5m49-3-6 5m12-3-4 5" fill="none" stroke="#b1b389" strokeWidth="3" strokeLinecap="round"/>
    <g fill="#d1d58d" opacity=".6"><circle cx="80" cy="64" r="2"/><circle cx="85" cy="60" r="1.5"/><circle cx="96" cy="67" r="2"/><circle cx="124" cy="55" r="2"/><circle cx="141" cy="69" r="2"/></g>
  </svg>
}
export function RiverArena({ battle }: { battle: CombatBattle }) {
  const phase = intent(battle).kind
  const last = battle.last
  const impact = last ? (last.stopped ? 'bound' : last.incoming ? 'hurt' : last.move) : 'enter'
  return <div className={`rc-river-scene rc-river-${phase} rc-river-${battle.result}`}>
    <RiverBackdrop/>
    <div className="rc-river-label"><span /> У старой переправы</div>
    <div key={battle.round} className={`rc-river-animation rc-river-fx-${impact}`}>
      <div className="rc-river-hero"><Shadow legs/></div>
      {battle.companion && <div className="rc-river-ally" role="img" aria-label="Кремень рядом"><svg viewBox="0 0 54 46"><path d="M9 37 5 25 18 11 29 11 39 17 50 30 43 40 32 37 21 42Z" fill="#7f8d7d" stroke="#253c35" strokeWidth="3"/><path d="m14 27 5 2m8 0 5-4" stroke="#eae6a4" strokeWidth="3"/></svg></div>}
      <div className="rc-river-crawler"><Crawler/></div>
      {(last?.incoming || last?.impact || last?.move==='mend') && <div className="rc-river-fx" aria-hidden="true"><i/><i/><i/></div>}
    </div>
  </div>
}
