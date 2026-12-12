import { assetUrl } from './assets.ts'
export const seasons = ['spring', 'summer', 'autumn', 'winter'] as const
export type Season = (typeof seasons)[number]
export type Group = Season | 'neutral'
export type Row = '地' | '天'
export const rows: Row[] = ['地', '天']
export const factions = {
  spring: {
    name: '春',
    style: '均衡',
    lead: '桜吹雪',
    effect: '地の通常札をすべて＋2。',
    art: 1,
    color: '#ab3b53',
    symbol: 8,
  },
  summer: {
    name: '夏',
    style: '結束',
    lead: '夏祭り',
    effect: '選んだ列の通常札を2倍に。',
    art: 12,
    color: '#13716b',
    symbol: 11,
  },
  autumn: {
    name: '秋',
    style: '手札操作',
    lead: '月見の宴',
    effect: '相手の手札を2枚見て、1枚引く。',
    art: 3,
    color: '#ae4b21',
    symbol: 17,
  },
  winter: {
    name: '冬',
    style: '天候・光',
    lead: '寒波来襲',
    effect: '大雪か五月雨を即発動。',
    art: 18,
    color: '#29568b',
    symbol: 19,
  },
} as const
export const skills = {
  通常: '記された列に出し、戦力を加える。',
  光: '不動。天候・強化・替わり身の影響を受けない。',
  役: '結束。同じ列に同名の札が2枚以上あれば、それぞれの基礎戦力が2倍。',
  客: '相手の列に置き、自分の山札から2枚引く。回収不可。',
  替: '替わり身。自分の場から光・客以外の札を1枚手札に戻す。',
  酒: '花見酒。自分の選んだ列の通常札を、この局の間すべて＋2。',
  雪: '大雪。両陣の「地」の通常札を戦力1に固定する。',
  雨: '五月雨。両陣の「天」の通常札を戦力1に固定する。',
  晴: '快晴。大雪と五月雨をすべて解除する。',
}
export type Skill = keyof typeof skills
export type Card = {
  id: number
  name: string
  group: Group
  row?: Row
  power: number
  skill: Skill
  rare: boolean
  limit: number
}
type Spec = [string, Group, Row?, number?, Skill?]
const specs: Spec[] = [
  ['松に鶴', 'neutral', '天', 8, '光'],
  ['桜に幕', 'spring', '地', 8, '光'],
  ['芒に月', 'autumn', '天', 8, '光'],
  ['紅葉に鹿', 'autumn', '地', 6],
  ['桐に鳳凰', 'neutral', '天', 10, '光'],
  ['牡丹に蝶', 'summer', '天', 6],
  ['梅に鶯', 'spring', '天', 4, '役'],
  ['藤に燕', 'spring', '天', 6],
  ['花うさぎ', 'spring', '地', 4, '役'],
  ['桜と番傘', 'spring', '地', 5],
  ['菖蒲に八橋', 'summer', '地', 4, '役'],
  ['錦鯉', 'summer', '地', 4, '役'],
  ['宵花火', 'summer', '天', 7, '光'],
  ['柳に白鷺', 'summer', '天', 3, '役'],
  ['菊の花', 'autumn', '地', 4, '役'],
  ['渡り雁', 'autumn', '天', 4, '役'],
  ['萩に猪', 'autumn', '地', 5],
  ['秋の白狐', 'autumn', '地', 3, '客'],
  ['初富士', 'winter', '天', 8, '光'],
  ['雪梟', 'winter', '天', 6],
  ['雪椿', 'winter', '地', 4, '役'],
  ['冬ごもり', 'winter', '地', 6, '光'],
  ['大雪', 'neutral', undefined, 0, '雪'],
  ['五月雨', 'neutral', undefined, 0, '雨'],
  ['快晴', 'neutral', undefined, 0, '晴'],
  ['花見酒', 'neutral', undefined, 0, '酒'],
  ['替わり身', 'neutral', undefined, 0, '替'],
  ['狐の客', 'neutral', '地', 4, '客'],
  ['宝船', 'neutral', '地', 7],
  ['金龍', 'neutral', '天', 9, '光'],
  ['桜の姫', 'spring', '地', 10, '光'],
  ['梅に白鳩', 'spring', '天', 5, '役'],
  ['登竜門', 'summer', '地', 8],
  ['星蛍', 'summer', '天', 5, '役'],
  ['九尾の狐', 'autumn', '地', 9, '光'],
  ['月下の塔', 'autumn', '天', 2, '客'],
  ['月に白狼', 'winter', '地', 9, '光'],
  ['雪女', 'winter', '地', 7],
  ['暁の鳥居', 'neutral', '地', 6],
  ['日の丸扇', 'neutral', '天', 5],
  ['宵提灯', 'neutral', '天', 4, '役'],
  ['千年亀', 'neutral', '地', 5],
]
export const cards: Card[] = specs.map(([name, group, row, power = 0, skill = '通常'], id) => ({
  name,
  id,
  row,
  group,
  power,
  skill,
  rare: id === 4 || (id >= 28 && id <= 37),
  limit:
    skill === '光' || skill === '客' || id === 28 || id === 32 || id === 37 ? 1 : skill === '役' ? 3 : 2,
}))
export const art = (id: number) => assetUrl('/assets/art/' + id + '.webp')
export const starters: Record<Season, number[]> = {
  spring: [1, 6, 6, 7, 7, 8, 8, 8, 9, 9, 0, 27, 38, 41, 22, 24, 25, 26],
  summer: [12, 5, 10, 10, 11, 11, 11, 13, 13, 13, 0, 27, 38, 39, 23, 24, 25, 26],
  autumn: [2, 3, 3, 14, 14, 15, 15, 16, 16, 17, 0, 27, 38, 39, 22, 24, 25, 26],
  winter: [18, 19, 19, 20, 20, 20, 21, 0, 27, 38, 39, 40, 40, 41, 22, 23, 24, 25],
}
export const count = (ids: number[], id: number) => ids.filter((c) => c === id).length
export function deckStats(deck: number[]) {
  return {
    light: deck.filter((id) => cards[id].skill === '光').length,
    special: deck.filter((id) => !cards[id].row).length,
    power: deck.reduce((p, id) => p + cards[id].power, 0),
  }
}
export function deckError(deck: number[], season: Season, owned: number[], draft = false) {
  if (!draft && deck.length < 18) return '18枚以上にしてください'
  if (deck.length > 22) return 'デッキは22枚までです'
  for (const id of deck) {
    const c = cards[id]
    if (!c || !owned.includes(id) || (c.group !== 'neutral' && c.group !== season))
      return '使用できない札です'
    if (count(deck, id) > c.limit) return c.name + 'は' + c.limit + '枚までです'
  }
  const { light, special } = deckStats(deck)
  if (special > 6) return '特殊・天候札は合計6枚までです'
  if (light > 4) return '光札は4枚までです'
  return ''
}
export function recommend(s: Season, owned: number[]) {
  const a = [...starters[s]]
  const upgrades: Record<Season, [number, number[]][]> = {
    spring: [
      [30, [41]],
      [31, [6, 6]],
    ],
    summer: [
      [32, [39]],
      [33, [13, 13, 13]],
    ],
    autumn: [
      [34, [39]],
      [35, [16]],
    ],
    winter: [
      [36, [41]],
      [37, [39]],
    ],
  }
  for (const [id, replace] of [...upgrades[s], [28, [38]], [4, [0]], [29, [39, 41, 19, 9, 16, 5]]] as [
    number,
    number[],
  ][]) {
    if (!owned.includes(id)) continue
    for (const old of replace) {
      if (!a.includes(old)) continue
      const b = [...a]
      b[b.indexOf(old)] = id
      if (!deckError(b, s, owned)) a.splice(0, a.length, ...b)
      if (count(a, id) >= cards[id].limit) break
    }
  }
  return a
}
export function shuffle<T>(a: T[]): T[] {
  const b = a.slice()
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}
export function prize(owned: number[], rival: Season) {
  const pool = cards.filter((c) => !owned.includes(c.id))
  const pick = (g: Group) => shuffle(pool.filter((c) => c.group === g))
  const rest = shuffle(pool.filter((c) => c.group !== 'neutral' && c.group !== rival))
  return [...pick(rival), ...pick('neutral'), ...rest]
    .slice(0, Math.random() < 0.45 ? 2 : 1)
    .map((c) => c.id)
}
export type Profile = {
  owned: number[]
  decks: Record<Season, number[]>
  wins: number
  losses: number
  draws: number
  season: Season
  mute: boolean
}
export const fresh = (): Profile => ({
  owned: cards.filter((c) => !c.rare).map((c) => c.id),
  decks: structuredClone(starters),
  wins: 0,
  losses: 0,
  draws: 0,
  season: 'spring',
  mute: false,
})
export const saveKey = 'hana-no-jin-v1'
export function loadProfile(): Profile {
  try {
    const p = JSON.parse(localStorage.getItem(saveKey) || 'null') as Profile
    if (
      p &&
      seasons.includes(p.season) &&
      Array.isArray(p.owned) &&
      seasons.every((s) => !deckError(p.decks[s], s, p.owned))
    )
      return p
  } catch {
    /* ブラウザの保存が無効な場合もプレイを許可 */
  }
  return fresh()
}
