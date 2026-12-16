import type { CSSProperties, ReactNode } from 'react'
import type { Art, Pouch } from './lands'
import bell from './art/bell.webp'
import lands from './art/lands.webp'
import faces from './art/faces.webp'
import guardian from './art/guardian.webp'

const icons = {
  drop: 'M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13zM8 15q0 3 3 3',
  cap: 'M2 13q0-9 10-10 10 1 10 10Q12 16 2 13M10 15l-2 6h8l-2-6M9 8h1M15 10h1',
  steps:
    'M4 11c-3-7 4-11 6-6l.8 6-6 2M5 16l5-1 .4 2c0 3-4 3-5 1zM15 16l-1-6c0-5 6-6 7 1l-.3 6zM15 19l5 1c-.5 4-6 3-5-1',
  home: 'M3 10L12 2l9 8M5 9v12h14V9M10 21v-8h4v8M16 4V2h3v5',
  route:
    'M7 20C-2 13 22 11 15 6M12 3l3-1 2 3M4 20a3 3 0 1 0 6 0 3 3 0 1 0-6 0M12 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  hero: 'M4 19q-4-7 2-11-1 5 2 4c0-8 9-5 9-10 6 7-3 7 2 12q2-1 2-4 4 15-11 12zM9 18l6-4-2 3z',
  map: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zm7-3v17M15 5v17',
  compass: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M7 17l3-7 7-3-3 7z',
  wood: 'M2 14l12-11 6 3 2 5-11 11-6-2zM2 14l6 2 3 6M8 16l12-10M5 12l5 1',
  ore: 'M2 16l5-11 8-3 6 9-3 9-10 1zM2 16l9-3 4-11M11 13l7 7M11 13l10-2',
  gold: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M12 6l4 6-4 6-4-6z',
  shard: 'M12 1l7 11-7 11-7-11zM12 5v13',
  bell: 'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0M12 1v2',
  leaf: 'M4 20L14 10M6 18Q1 6 20 3q-1 19-14 15z',
  power: 'M13 2L4 14h7l-1 8L20 9h-8z',
  time: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M12 6v6l4 2',
  right: 'M5 12h14M13 5l7 7-7 7',
  close: 'M5 5L19 19M19 5L5 19',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
  flag: 'M5 22V4q4-3 9-1t6 0v10q-3 2-7 0t-8 0',
  shield: 'M12 2q5 4 9 3 0 13-9 17Q3 18 3 5q5 1 9-3zM12 7v10',
  heart: 'M12 21Q-3 11 4 5q4-3 8 1 4-4 8-1 7 6-8 16z',
  check: 'M4 12l5 5L20 6',
  plus: 'M12 5v14M5 12h14',
  scroll: 'M5 3h15v14H7q-4 0-4 2V5q0-2 2-2M3 19q0 2 3 2h14M8 8h7M8 12h5',
}
export type Glyph = keyof typeof icons
export function Icon({ name, size = 20 }: { name: Glyph; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={name === 'heart' ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[name]} />
    </svg>
  )
}

export function Ink() {
  return (
    <svg viewBox="0 0 60 68" className="ink" aria-hidden="true">
      <path
        stroke="#8ee7dc"
        strokeWidth="1.8"
        fill="#100d25"
        d="M10 56Q3 45 12 28Q12 39 16 38C14 14 40 19 49 1Q49 11 41 15Q48 16 54 10Q51 18 45 20C36 25 50 34 47 42L55 34Q54 56 38 59Q22 63 10 56Z"
      />
      <path fill="#7c61aa" d="M17 38Q17 26 39 15C31 27 23 27 17 38M41 22Q36 28 43 35Q30 29 41 22" />
      <path fill="#aeffca" d="M20 48Q23 38 42 34Q39 39 30 42Z" />
    </svg>
  )
}

const sheets: Record<Art, [string, number, number, number, number]> = {
  bell: [bell, 0, 0, 941, 1672],
  guardian: [guardian, 0, 0, 1672, 941],
  home: [lands, 2, 2, 539, 719],
  edge: [lands, 545, 2, 539, 719],
  deep: [lands, 2, 726, 539, 719],
  world: [lands, 545, 726, 539, 719],
  shadowborn: [faces, 1, 1, 624, 624],
  ghoul: [faces, 629, 1, 624, 624],
  mira: [faces, 1, 629, 624, 624],
  harbor: [faces, 629, 629, 624, 624],
}
// The artwork is a sprite sheet. Text, pins, trails and shadows sit on top in code.
export function Picture({ art, align = 'Mid' }: { art: Art; align?: 'Min' | 'Mid' | 'Max' }) {
  const [sheet, x, y, w, h] = sheets[art]
  const [width, height] = sheet === lands ? [1086, 1448] : sheet === faces ? [1254, 1254] : [w, h]
  return (
    <svg
      aria-hidden="true"
      className="art"
      viewBox={[x, y, w, h].join(' ')}
      preserveAspectRatio={'xMidY' + align + ' slice'}
    >
      <image href={sheet} width={width} height={height} />
    </svg>
  )
}
export function Backdrop({ art, children }: { art: Art; children?: ReactNode }) {
  return (
    <div className={'scene ' + art}>
      <Picture art={art} align={art === 'deep' ? 'Min' : 'Mid'} />
      {children}
    </div>
  )
}
export const fmt = (n: number) => n.toLocaleString('ru-RU')
export function Loot({ bag, all = false }: { bag: Pouch; all?: boolean }) {
  return (
    <span className="loot">
      {(['wood', 'ore', 'gold'] as const).map((k) =>
        all || bag[k] ? (
          <span key={k} title={{ wood: 'Древесина', ore: 'Руда', gold: 'Монеты' }[k]}>
            <Icon name={k} size={17} />
            {fmt(bag[k])}
          </span>
        ) : null,
      )}
    </span>
  )
}
export function Meter({ value, max }: { value: number; max: number }) {
  return (
    <div
      className="meter"
      style={{ '--progress': Math.min(100, (value / max) * 100) + '%' } as CSSProperties}
    >
      <i />
    </div>
  )
}
