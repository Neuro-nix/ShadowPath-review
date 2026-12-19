import { useId } from 'react'
import './regionMap.css'

export type RegionMapPlace = {
  id: string
  label: string
  available?: boolean
  selected?: boolean
  visited?: boolean
  onSelect?: () => void
  description?: string
}
type MapProps = { activeId?: string }
type LocalRegion = 'backwater' | 'terrace' | 'watch'
type Spot = readonly [number, number]
type Layout = Record<string, Spot>
const world: Layout = { cave: [172, 348], forest: [59, 263], backwater: [279, 251], terrace: [81, 146], watch: [246, 108], outside: [172, 30] }
const local: Record<LocalRegion, Layout> = {
  backwater: { inlet: [65, 247], crossing: [176, 165], trail: [275, 55] },
  terrace: { rise: [75, 248], wall: [161, 157], overlook: [280, 56] },
  watch: { gate: [78, 250], seal: [177, 157], summit: [275, 46] },
}
const worldRoutes = [
  'M172 348 Q129 324 59 263', 'M172 348 Q235 332 260 286 L279 251',
  'M172 348 Q116 303 134 222 T81 146', 'M81 146 Q145 106 246 108',
  'M279 251 Q311 193 271 153 L246 108', 'M246 108 Q220 62 172 30',
]
const localRoutes: Record<LocalRegion, string[]> = {
  backwater: ['M65 247 Q97 208 124 205 T176 165', 'M176 165 Q210 128 226 133 T275 55'],
  terrace: ['M75 248 Q136 218 98 192 T161 157', 'M161 157 Q216 135 216 105 T280 56'],
  watch: ['M78 250 Q112 194 145 202 T177 157', 'M177 157 Q231 128 211 99 T275 46'],
}
function Trees({ symbol, trees }: { symbol: string; trees: readonly Spot[] }) {
  return <g>{[...trees].sort((a,b) => a[1] - b[1]).map(([x,y], i) => {
    const scale = .65 + (Math.abs(Math.sin(x * 19 + y * 13)) * .45)
    return <use key={i} href={'#' + symbol} transform={`translate(${x} ${y}) scale(${scale})`} />
  })}</g>
}
function Terrain({ kind, terrainId, height }: { kind: LocalRegion | 'world'; terrainId: string; height: number }) {
  const tree = terrainId + 'tree'
  const stone = terrainId + 'stone'
  const colors = kind === 'backwater' ? ['#60744c','#29443e'] : kind === 'terrace' ? ['#a19b68','#4e5743'] : kind === 'watch' ? ['#6d7972','#2d3e43'] : ['#6f8251','#314a3f']
  const trees: Spot[] = kind === 'world'
    ? [[10,53],[36,38],[58,73],[26,107],[34,173],[30,196],[46,231],[15,276],[45,304],[84,314],[92,227],[116,258],[143,189],[176,174],[202,202],[197,245],[224,277],[267,321],[288,341],[323,321],[337,264],[339,213],[314,107],[331,68],[280,17],[101,37],[132,70],[200,77]]
    : kind === 'backwater'
    ? [[17,52],[45,37],[26,122],[43,178],[18,243],[102,270],[285,268],[320,235],[345,165],[329,102],[316,45],[236,27],[238,257]]
    : kind === 'terrace'
    ? [[18,95],[31,145],[20,189],[26,263],[103,268],[239,264],[328,237],[342,119],[318,83],[329,33]]
    : [[24,65],[44,53],[15,185],[46,274],[125,275],[237,261],[315,250],[343,189],[344,77]]
  const pebble: Spot[] = kind === 'world' ? [[37,55],[97,113],[112,169],[291,206],[308,179],[233,50],[57,291],[203,318],[110,339],[265,118]] : [[37,91],[77,116],[92,232],[305,186],[313,221],[242,83],[205,242],[144,62]]
  return <>
    <defs>
      <linearGradient id={terrainId + 'soil'} x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stopColor={colors[0]}/><stop offset=".65" stopColor={colors[1]}/><stop offset="1" stopColor="#26352c"/></linearGradient>
      <linearGradient id={terrainId + 'water'} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#577d79"/><stop offset="1" stopColor="#294e59"/></linearGradient>
      <radialGradient id={terrainId + 'shade'}><stop offset=".45" stopColor="#071411" stopOpacity="0"/><stop offset="1" stopColor="#071411" stopOpacity=".48"/></radialGradient>
      <g id={tree}><ellipse cy="1" rx="15" ry="5.5" fill="#142c27" opacity=".45"/><path d="M-2 2h5l1-23h-6z" fill="#63583d"/><path d="M0-38-14-10l6-1-9 10q15 6 34 0L8-11l6 1Z" fill="#203f34"/><path d="M0-38-14-10l6-1-9 10 13 0 6-8 3-12Z" fill="#789457"/><path d="M0-38 3-21 0-9 5-3 17-1 8-11 14-10Z" fill="#365c40"/><path d="M0-38-6-25l8-3z" fill="#9ba768"/></g>
      <g id={stone}><ellipse cx="2" cy="3" rx="8" ry="3" fill="#172d29" opacity=".4"/><path d="m-7 2 1-7 6-3 7 4 1 6z" fill="#81847c"/><path d="m-7 2 1-7 6-3 2 5-5 5Z" fill="#b0b2a0"/><path d="m2-3 5-1 1 6H-3Z" fill="#535f57"/></g>
    </defs>
    <rect width="360" height={height} fill={'url(#' + terrainId + 'soil)'}/>
    <g opacity=".34" fill="#baca85">{Array.from({length:56}, (_,i) => <ellipse key={i} cx={(i*59+23)%360} cy={(i*127+17)%height} rx={3+(i%4)*4} ry={1.2+(i%3)} transform={`rotate(-14 ${(i*59+23)%360} ${(i*127+17)%height})`}/>)}</g>
    {kind === 'world' && <>
      <path d="M308 -20 Q228 49 289 140 T250 233 Q223 269 358 289 L380 344" stroke="#85a18b" strokeWidth="29" fill="none" opacity=".55"/>
      <path d="M308 -20 Q228 49 289 140 T250 233 Q223 269 358 289 L380 344" stroke={'url(#' + terrainId + 'water)'} strokeWidth="19" fill="none"/>
      <path d="M0 146Q40 75 84 92T154 111l-23-20 39-12L131 59 29 52Z" fill="#7d8066" opacity=".62"/>
      <path d="M15 160L20 104 42 92 61 112 91 108 109 130 91 144 34 165Z" fill="#828778"/>
    </>}
    {kind === 'backwater' && <>
      <path d="M-24 124 Q86 86 129 125 Q199 211 271 151 Q334 93 384 152 L384 238 Q298 195 254 234 Q151 272 96 202 Q59 172 -24 203Z" fill="#8b9970" opacity=".8"/>
      <path d="M-24 135 Q86 99 129 139 Q199 223 271 164 Q334 105 384 159 L384 220 Q298 183 254 221 Q151 258 96 189 Q59 159 -24 190Z" fill={'url(#' + terrainId + 'water)'}/>
      <path d="M-10 156Q85 125 128 157T233 201M257 179q61-36 100-1M30 180l27-2" stroke="#a5c6b2" strokeWidth="2" fill="none" strokeLinecap="round" opacity=".5"/>
      <g fill="#a4ad71" stroke="#607345" strokeWidth="1.2">{[[80,164],[98,185],[289,179],[313,174]].map(([x,y]) => <path key={x} transform={`translate(${x} ${y})`} d="M0 5-5-15 0-3 3-20 4-2 9-12 6 5Z"/>)}</g>
    </>}
    {kind === 'terrace' && <>
      <path d="M-8 207 44 180 83 184 110 161 157 164 192 129 232 131 281 94 365 90 380 134 313 153 273 183 234 181 195 211 148 215 115 239 69 236 0 266Z" fill="#4f5849"/>
      <path d="M-8 193 44 166 83 170 110 147 157 150 192 115 232 117 281 80 365 76 380 119 313 139 273 169 234 167 195 197 148 201 115 225 69 222 0 252Z" fill="#929477"/>
      <path d="M-8 193 44 166 83 170 110 147 157 150 192 115 232 117 281 80 365 76" stroke="#c9c2a0" strokeWidth="4" fill="none"/>
      <path d="M22 116 46 101 64 108 103 85M141 90 171 65 192 65 227 44" fill="none" stroke="#d1c5a3" strokeWidth="3" opacity=".5"/>
    </>}
    {kind === 'watch' && <>
      <path d="M182 21 249 1 310 28 345 76 312 125 266 143 211 110 167 70Z" fill="#475751"/>
      <path d="M216 42 248 23 296 46 315 70 279 98 242 92 211 66Z" fill="#989e8c"/>
      <path d="M0 133 67 104 125 112 181 80 231 108 252 139 197 177 153 178 88 203 22 199Z" fill="#839087" opacity=".38"/>
      <path d="M167 158h29v-18h-29z m-36 12h19v-32h-19z m-37 18h19v-41h-19z" fill="#929b91"/>
      <path d="M167 158h29m-65 12h19m-56 18h19" stroke="#45534d" strokeWidth="5"/>
    </>}
    <Trees symbol={tree} trees={trees}/>
    <g>{pebble.map(([x,y],i) => <use key={i} href={'#' + stone} transform={`translate(${x} ${y}) scale(${.6+(i%3)*.2})`}/>)}</g>
    <rect width="360" height={height} fill={'url(#' + terrainId + 'shade)'} pointerEvents="none"/>
  </>
}
function Landmark({ id, x, y }: { id: string; x: number; y: number }) {
  return <g transform={`translate(${x} ${y-5})`} aria-hidden="true">
    <ellipse rx="15" ry="5.5" cy="4" fill="#17231d" opacity=".5"/>
    {id==='cave' ? <><path d="M-19 2-14-15 0-24 13-18 20 2Z" fill="#878c7e"/><path d="M-9 2v-9q9-15 18 0v9Z" fill="#18272a"/><path d="m-19 2 5-17 14-9-5 13-4 13Z" fill="#b9b9a2"/></>
      : id==='watch' || id==='summit' || id==='gate' || id==='wall' ? <><path d="m-17 0 0-20 5-3v-8h8v7h7v-7h7v10l7 4V0Z" fill="#939788"/><path d="M-17-20h34v5h-34Z" fill="#b4baab"/><path d="M-5 0v-11q5-8 10 0V0Z" fill="#344842"/><path d="M8-16h4v8H8Z" fill="#354945"/></>
      : id==='backwater' || id==='crossing' ? <><path d="M-16 0-11-14 14-14 17 0Z" fill="#98683c" stroke="#50391d" strokeWidth="1.5"/>{[-11,-7,-3,1,5,9].map(t=><path key={t} d={`M-10 ${t}H14`} stroke="#d3af72" strokeWidth="2"/>)}<path d="M-14 3-9-18M18 3 15-18" stroke="#5b4b2e" strokeWidth="3"/></>
      : id==='terrace'||id==='overlook'||id==='rise' ? <><path d="M-20 3-12-6-5-4 1-17 7-13 12-3 18 3Z" fill="#989c8e"/><path d="M-20 3-12-6-5-4 1-17 7-13-3 3Z" fill="#c1c0a8"/></>
      : id==='seal' ? <><path d="m0-23 13 7 2 15H-15l2-15Z" fill="#818e83"/><circle r="8" cy="-9" fill="#344b49" stroke="#c7c18a" strokeWidth="1.5"/><path d="m-4-10 4-4 4 4-4 4Z" fill="none" stroke="#c2cd9c"/></>
      : id==='forest' ? <><path d="m-16 2 8-27L0-8 8-31 17 2Z" fill="#315d3e"/><path d="m-16 2 8-27L-6 2M0 2 8-31 9 2" fill="#8fab67"/></>
      : <><path d="M-18 2Q-10-5 0-3T19 2" stroke="#9cae77" strokeWidth="4" fill="none"/><path d="M0-2V-14m0 2 10-3-10-3" stroke="#c9bc8c" strokeWidth="2.5" fill="none"/></>}
  </g>
}
function Cartography({ kind, points, layout, routes, activeId, height }: { kind: LocalRegion | 'world'; points: RegionMapPlace[]; layout: Layout; routes: string[]; activeId?: string; height: number }) {
  const terrainId = 'rm' + useId().replace(/[^a-zA-Z0-9_-]/g,'')
  return <div className={'region-map region-map--'+kind} style={{ aspectRatio: `360 / ${height}` }} aria-label={kind==='world'?'Карта Подгорья':'Карта маршрута'}>
    <svg viewBox={`0 0 360 ${height}`} aria-hidden="true" className="region-map__art">
      <Terrain kind={kind} terrainId={terrainId} height={height}/>
      <g fill="none" strokeLinecap="round">{routes.map((d,i)=><path key={i} d={d} stroke="#594f37" strokeWidth={kind==='world'?9:15} opacity=".62"/>)}{routes.map((d,i)=><path key={i} d={d} stroke="#b0a37b" strokeWidth={kind==='world'?5.5:10} opacity=".88"/>)}{routes.map((d,i)=><path key={i} d={d} stroke="#dfca9a" strokeWidth={1.2} opacity=".85" strokeDasharray="1 6"/>)}</g>
      {Object.entries(layout).map(([id,[x,y]])=><Landmark key={id} id={id} x={x} y={y}/>)}
    </svg>
    {points.map((p,i)=>{
      const pos=layout[p.id] ?? [70+(i%3)*105, height-45 - Math.floor(i/3)*65]
      const current=activeId===p.id || p.selected
      return <button type="button" key={p.id} className={'region-map__point'+(current?' is-current':'')+(p.visited?' is-visited':'')} style={{ left:`${pos[0]/3.6}%`, top:`${pos[1]/height*100}%` }} disabled={p.available===false || !p.onSelect} onClick={p.onSelect} aria-current={current?'location':undefined} aria-label={p.description?`${p.label} — ${p.description}`:p.label} title={p.description}>
        <span className="region-map__pin" aria-hidden="true">{current?'●':p.visited?'✓':p.available===false?'·':''}</span><span className="region-map__label">{p.label}</span>
      </button>
    })}
  </div>
}
export function RegionWorldMap({ places, activeId }: MapProps & { places: RegionMapPlace[] }) {
  return <Cartography kind="world" points={places} activeId={activeId} layout={world} routes={worldRoutes} height={400}/>
}
export function RegionLocalMap({ region, points, activeId }: MapProps & { region: LocalRegion; points: RegionMapPlace[] }) {
  return <Cartography kind={region} points={points} activeId={activeId} layout={local[region]} routes={localRoutes[region]} height={300}/>
}
