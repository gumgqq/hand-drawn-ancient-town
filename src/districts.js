import { streetside } from './shops.js'
import { species, workshops } from './looks.js'
import { land, peak, CAPITAL, CLIFF, PORT, SNOW, AUTUMN, MARSH } from './land.js'

// Each new model also supplies its thumbnail in the building catalogue.
export const additions = {
  arch: ['牌楼', 0],
  courtHall: ['府衙', 14],
  drum: ['鼓楼', 5],
  bell: ['钟楼', 4],
  academy: ['书院', 12],
  library: ['藏书阁', 8],
  lodge: ['吊脚楼', 7],
  temple: ['山寺', 9],
  pavilion: ['观景亭', 2],
  kiln: ['瓷窑', 5],
  mill: ['水磨坊', 5],
  granary: ['谷仓', 4],
  beacon: ['灯塔', 3],
  shipyard: ['船坞', 8],
  customs: ['市舶司', 12],
  fish: ['鱼市', 4],
  lotus: ['荷塘', 0],
  rice: ['稻田', 0],
  hedge: ['茶园', 0],
  ...workshops,
  ...Object.fromEntries(Object.entries(streetside).map(([t, [name, people]]) => [t, [name, people]])),
  ...species,
}
export const gardens = ['rice', 'hedge', 'lotus']
// Each type has a single home in the catalogue. In-game uses of workshops
// (including windmills) still determine modelling and simulation behaviour.
export const sections = {
  市井: {
    街坊: ['home', 'court', 'tea', 'wine'],
    食肆: ['fruit', 'bun', 'noodles'],
    铺面: ['silk', 'parasol', 'incense', 'bookshop'],
    文娱: ['stage', 'academy', 'library', 'qinHouse', 'chess'],
  },
  百业: {
    行旅: ['inn', 'post', 'herbs', 'florist'],
    作坊: ['dye', 'smith', 'joiner', 'paperMill'],
    楼亭: ['stars', 'fishing', 'shrine', 'gallery'],
  },
  田园: {
    田圃: gardens,
    设施: ['granary', 'mill', 'windmill'],
    乡里: ['well', 'oilPress', 'silkworm'],
  },
  花木: {
    林木: ['pine', 'cedar', 'elm', 'ginkgo', 'maple', 'willow'],
    花树: ['plum', 'peach', 'crabapple', 'osmanthus', 'camellia', 'loquat'],
    花卉: ['peony', 'chrysanthemum', 'narcissus', 'wisteria'],
    竹草: ['bamboo', 'banana', 'reeds'],
  },
}
export const categories = {
  宫城: ['palace', 'gate', 'sentry', 'wall', 'arch', 'courtHall', 'drum', 'bell', 'tower', 'hall'],
  市井: Object.values(sections.市井).flat(),
  山水: [
    'lodge',
    'temple',
    'pavilion',
    'garden',
    'rock',
    'kiln',
    'beacon',
    'shipyard',
    'customs',
    'fish',
    'dock',
  ],
  百业: Object.values(sections.百业).flat(),
  田园: Object.values(sections.田园).flat(),
  花木: Object.values(sections.花木).flat(),
}

// Lay streets first in the central district. The outskirts are less dense so
// that a large generated map leaves room for the player's own neighbourhoods.
export function district(rand, put, clear, { x: X, r: R, plots }) {
  const kind = land.kind
  const pick = (a) => a[Math.floor(rand() * a.length)]
  const city = kind === CAPITAL,
    hill = kind === CLIFF
  const road = (x, s, max) => {
    for (let j = 3; j <= max; j++) put(x, s * j, 'lane')
  }
  const court = (x, back, front, radius) => {
    for (let j = -radius; j <= radius; j++) {
      put(x + j, -front, j === 0 ? 'gate' : Math.abs(j) === radius ? 'sentry' : 'wall')
    }
    for (let i = front + 1; i <= back; i++) {
      put(x, -i, 'lane')
      for (const side of [-1, 1]) put(x + side * radius, -i, i === back ? 'sentry' : 'wall')
    }
    for (const k of [-1, 0, 1]) clear(x + k, -back)
    put(x, -back, 'palace')
    road(x, -1, front - 1)
  }
  if (kind >= SNOW) {
    const snow = kind === SNOW,
      fall = kind === AUTUMN
    const plants = snow
      ? ['cedar', 'cedar', 'plum', 'pine', 'plum', 'rock']
      : fall
        ? ['maple', 'maple', 'ginkgo', 'osmanthus', 'elm', 'pine', 'chrysanthemum']
        : ['banana', 'willow', 'reeds', 'wisteria', 'lotus', 'lotus', 'crabapple', 'narcissus', 'loquat']
    const houses = snow
      ? ['home', 'post', 'inn', 'shrine', 'wine', 'tower', 'granary']
      : fall
        ? ['inn', 'court', 'herbs', 'florist', 'shrine', 'windmill', 'mill', 'home']
        : ['gallery', 'garden', 'fish', 'dye', 'fishing', 'silk', 'home', 'lodge']
    for (const { x, r } of plots) {
      if (peak(x, r)) continue
      const near = Math.abs(r) === 3
      if (rand() < (near ? 0.87 : 0.61) * (X === 16 ? 0.8 : 1)) {
        const grove = rand() < (near ? 0.22 : 0.56)
        put(x, r, grove ? pick(plants) : pick(houses))
      }
    }
    for (const s of [-1, 1]) {
      road(s * 2, 1, R - 1)
      road(s * 3, -1, R - 1)
      put(s, -3, snow ? 'cedar' : fall ? 'maple' : 'willow')
      put(s, 3, snow ? 'inn' : fall ? 'post' : 'gallery')
      put(s * 3, 3, snow ? 'plum' : fall ? 'ginkgo' : 'fishing')
      put(s * 3, 4, snow ? 'cedar' : fall ? 'maple' : 'reeds')
      put(s * 6, -3, snow ? 'post' : fall ? 'mill' : 'dye')
      if (kind === MARSH) {
        put(s * 2, -1, 'pier', { level: 1 })
        for (const x of [1, 2]) put(s * x, -4, 'lotus')
      }
    }
    const back = snow ? R : Math.min(R, 7)
    court(0, back, back - 2, 2)
    if (snow)
      for (const s of [-1, 1]) {
        for (let x = 3; x <= X - 2; x++) put(s * x, -4, x % 4 ? 'wall' : 'sentry')
        put(3 * s, -4, 'gate')
        put(2 * s, 3, 'plum')
      }
    put(0, 4, snow ? 'stars' : fall ? 'shrine' : 'pavilion')
    put(0, 5, snow ? 'plum' : fall ? 'maple' : 'lotus')
    return
  }
  const green = hill
    ? ['pine', 'maple', 'bamboo', 'hedge', 'cedar', 'rock', 'plum', 'camellia']
    : city
      ? ['willow', 'peach', 'elm', 'crabapple', 'ginkgo', 'peony', 'chrysanthemum', 'lotus']
      : ['pine', 'elm', 'bamboo', 'banana', 'osmanthus', 'reeds', 'loquat', 'narcissus']
  const core = city
    ? [
        'court',
        'home',
        'silk',
        'home',
        'wine',
        'tea',
        'academy',
        'court',
        'inn',
        'florist',
        'herbs',
        'library',
      ]
    : hill
      ? ['lodge', 'home', 'hedge', 'pavilion', 'home', 'lodge', 'tea', 'kiln', 'post', 'shrine']
      : ['dye', 'pavilion', 'granary', 'dock', 'home', 'fish', 'silk', 'tea', 'home', 'lodge']
  for (const { x, r } of plots) {
    const n = Math.abs(r)
    if (peak(x, r)) continue
    if (n === 3 && rand() < 0.84) {
      put(
        x,
        r,
        pick(
          kind === PORT
            ? ['fish', 'dock', 'shipyard', 'willow', 'granary', 'fishing']
            : ['wine', 'tea', 'bun', 'silk', 'willow', 'fruit', 'home'],
        ),
      )
    } else if (rand() < (n <= 6 ? 0.63 : 0.39) * (X > 12 ? 0.75 : 1)) {
      put(x, r, pick(rand() < (n > 6 ? 0.52 : 0.28) ? green : core))
    }
  }
  if (city) {
    const back = R - 1,
      front = Math.max(3, back - 4),
      radius = Math.round(X * 0.47)
    for (const s of [-1, 1]) {
      for (const j of [-1, 1]) {
        road(j * (radius + 1), s, R - 1)
        for (let r = 4; r <= R; r += 3) put(j * (radius + 2), s * r, 'court')
      }
      for (let x = -X + 1; x < X; x++) put(x, s * (s < 0 ? front - 1 : 5), 'lane')
    }
    for (const s of [-1, 1]) {
      for (let i = front + 1; i <= back; i++) {
        for (let j = 1; j < radius; j++) {
          const rows = [
            ['courtHall', 'lane', 'drum', 'peach', 'court'],
            ['lotus', 'pavilion', 'lotus', 'pine', 'garden'],
            ['lotus', 'arch', 'lotus', 'elm', 'courtHall'],
            ['library', 'academy', 'library', 'pine', 'temple'],
          ]
          const t = j === 1 ? 'lane' : j === radius - 1 ? 'pine' : rows[(i - front - 1) % 4][(j - 2) % 5]
          put(s * j, -i, t)
        }
      }
      put(s * 2, -(front + 1), 'courtHall')
      put(s * 2, 3, s < 0 ? 'drum' : 'bell')
      put(s * 3, 4, 'academy')
      put(s * 4, 4, 'library')
      put(s * (radius + 2), -3, 'tower')
      put(s * 1, 4, 'peach')
      put(s * 1, 5, 'lane')
    }
    road(0, 1, R)
    put(0, 4, 'arch')
    if (R > 6) put(0, R - 1, 'arch')
    court(0, back, front, radius)
  } else if (hill) {
    for (const s of [-1, 1]) {
      road(s * 4, -1, R)
      for (let x = 3; x < X - 1; x++) if (x !== 4) put(x * s, -4, x % 4 === 0 ? 'pine' : 'lodge')
      put(s * 5, -3, 'mill')
      put(s * 3, -5, 'temple')
      put(s * 6, 4, 'kiln')
      put(s * 2, 5, 'pavilion')
      put(s * 2, 4, 'hedge')
      put(s * 3, 4, 'hedge')
      put(s * 4, 4, 'pine')
      road(s * 1, 1, R - 1)
    }
    for (let j = 5; j < R; j++) {
      const x = 5 + Math.floor(rand() * 2)
      for (const s of [-1, 1]) {
        put(s * x, -j, j % 2 ? 'temple' : 'pine')
        put(s * (x + 1), -j, 'pine')
      }
    }
    court(0, R, Math.max(4, R - 3), 2)
  } else {
    for (const s of [-1, 1]) {
      for (let i = -X + 1; i < X; i++) {
        if (Math.abs(i) < 2) continue
        if (Math.abs(i) % 5 < 3) put(i, s, 'pier', { level: Math.abs(i) % 5 === 2 ? 1 : 0 })
        if (Math.abs(i) % 5 === 4) put(i, s * 3, 'shipyard')
      }
      road(-s * 3, s, R - 2)
      put(s * (X - 1), s * 3, 'beacon')
      put(s * 2, s * 3, 'customs')
      put(s * 3, s * 3, 'fish')
      put(s * 5, s * 4, 'granary')
    }
    court(0, 6, 4, 2)
  }
}
