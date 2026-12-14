export type Area = 'edge' | 'harbor' | 'deep'
export type Art = Area | 'bell' | 'home' | 'world' | 'mira' | 'guardian' | 'shadowborn' | 'ghoul'
export type Pouch = { gold: number; wood: number; ore: number }
export const empty = (): Pouch => ({ gold: 0, wood: 0, ore: 0 })
export type Site = {
  name: string
  distance: number
  description: string
  loot: Pouch
  risk?: boolean
}
export type Region = {
  name: string
  place: string
  power: number
  boss: string
  hp: number
  intro: string
  sites: [Site, Site]
  fork: [Site, Site]
  last: Site
  prize: Pouch
}
export const areas: Record<Area, Region> = {
  edge: {
    name: 'Лесная окраина',
    place: 'Древний лес',
    power: 100,
    boss: 'Белый олень',
    hp: 8,
    intro: 'За старым мостом красные ленты ведут к тропе Белого оленя.',
    sites: [
      {
        name: 'Старый мост',
        distance: 700,
        description: 'Под мостом застряли брёвна. На коре вырезан знак оленя.',
        loot: { wood: 4, ore: 0, gold: 6 },
      },
      {
        name: 'Медовый ключ',
        distance: 850,
        description: 'На дне ручья блестит жила меди.',
        loot: { wood: 2, ore: 2, gold: 5 },
      },
    ],
    fork: [
      {
        name: 'Лесопилка',
        distance: 1000,
        description: 'Сухие доски из заброшенного сарая пригодятся на маяке.',
        loot: { wood: 6, ore: 0, gold: 10 },
      },
      {
        name: 'Волчья нора',
        distance: 1400,
        description: 'У стаи остался мешок рудокопа. Внутри лежит кусок карты.',
        loot: { wood: 1, ore: 5, gold: 24 },
        risk: true,
      },
    ],
    last: {
      name: 'Оленья тропа',
      distance: 1200,
      description: 'Среди корней на мгновение вспыхивают белые рога.',
      loot: { wood: 2, ore: 1, gold: 4 },
    },
    prize: { wood: 5, ore: 2, gold: 35 },
  },
  harbor: {
    name: 'Старая гавань',
    place: 'Побережье',
    power: 140,
    boss: 'Страж гавани',
    hp: 12,
    intro: 'Под башнями слышен глухой звон. Что-то огромное движется по дну.',
    sites: [
      {
        name: 'Соляной рынок',
        distance: 950,
        description: 'За помощь на рынке портовый мастер оставил мне железо.',
        loot: { wood: 0, ore: 3, gold: 8 },
      },
      {
        name: 'Южные верфи',
        distance: 800,
        description: 'На отмели лежат обломки старой шхуны.',
        loot: { wood: 3, ore: 2, gold: 6 },
      },
    ],
    fork: [
      {
        name: 'Сухой док',
        distance: 1300,
        description: 'В трюме нашлись медные пластины.',
        loot: { wood: 2, ore: 5, gold: 15 },
      },
      {
        name: 'Тайник ныряльщика',
        distance: 1600,
        description: 'Сундук из затонувшей лодки оказался полон монет.',
        loot: { wood: 0, ore: 7, gold: 45 },
        risk: true,
      },
    ],
    last: {
      name: 'Красный мол',
      distance: 1600,
      description: 'Море отступает. На дне видны исполинские следы.',
      loot: { wood: 1, ore: 2, gold: 10 },
    },
    prize: { wood: 2, ore: 8, gold: 50 },
  },
  deep: {
    name: 'Глухая чаща',
    place: 'Древний лес',
    power: 195,
    boss: 'Олень сумерек',
    hp: 17,
    intro: 'Там, где угасает свет, в воде отражается небо погибшего мира.',
    sites: [
      {
        name: 'Зеркальный пруд',
        distance: 1200,
        description: 'У берега растёт тяжёлое, как камень, дерево.',
        loot: { wood: 8, ore: 1, gold: 16 },
      },
      {
        name: 'Синие топи',
        distance: 1400,
        description: 'Первый огонёк привёл меня к брошенному возу.',
        loot: { wood: 5, ore: 5, gold: 15 },
      },
    ],
    fork: [
      {
        name: 'Корни исполина',
        distance: 1700,
        description: 'В дупле сохранился запас старого плотника.',
        loot: { wood: 10, ore: 2, gold: 20 },
      },
      {
        name: 'Чёрные камни',
        distance: 2100,
        description: 'Сквозь каменную корку проступают жилы серебра.',
        loot: { wood: 2, ore: 10, gold: 60 },
        risk: true,
      },
    ],
    last: {
      name: 'Сад без солнца',
      distance: 2000,
      description: 'Светляки стекаются к воде. Слышен стук копыт.',
      loot: { wood: 4, ore: 3, gold: 12 },
    },
    prize: { wood: 12, ore: 8, gold: 80 },
  },
}
export const jobs = {
  wood: { name: 'Собрать древесину', place: 'Лесная окраина', reward: { wood: 12, ore: 0, gold: 0 } },
  ore: { name: 'Добыть руду', place: 'Старая гавань', reward: { wood: 0, ore: 8, gold: 0 } },
  scout: { name: 'Разведать тропы', place: 'Древний лес', reward: { wood: 2, ore: 0, gold: 15 } },
}
export type Job = keyof typeof jobs
