import { capitals } from './capitals.js'
import {
  land,
  grade,
  levelCourt,
  isPier,
  peak,
  extent,
  channels,
  CLIFF,
  PORT,
  SNOW,
  AUTUMN,
  MARSH,
} from './land.js'
import { localPlant, suitable } from './habitat.js'
import { directions, localRoad } from './roads.js'

export const styles = {
  native: ['乡土风物', '依当地山水安排建筑和街巷'],
  market: ['灯市商街', '灯市沿街，酒肆与戏台相望'],
  garden: ['书院园林', '曲径通幽，书院旁设藏书阁'],
  wharf: ['漕运埠镇', '沿水建仓，码头连着船坞和鱼市'],
  capital: ['宫城御街', '宫墙围合，钟鼓楼分列御街两侧'],
  hamlet: ['田园村舍', '小路串起村舍、谷仓和成片田园'],
}
export const styleName = (spec) => capitals[spec.city]?.title ?? styles[spec.style]?.[0] ?? ''
export function rollStyle(kind, previous, rng = Math.random, wet = true) {
  const local = [
    'market',
    'garden',
    'wharf',
    'hamlet',
    'capital',
    'hamlet',
    'wharf',
    'capital',
    'garden',
    'wharf',
  ][kind]
  const pool = [...Object.keys(styles), local, local].filter((k) => k !== previous && (wet || k !== 'wharf'))
  return pool[Math.floor(rng() * pool.length)]
}
export function newSeed(previous, rng = Math.random) {
  const next = 1 + Math.floor(rng() * 9999999)
  return next === previous ? (next % 9999999) + 1 : next
}
// Each plan starts with public rights of way. The fill pass may occupy only
// the remaining buildable land. Channels and the palace wings stay clear.
export function neighbourhood(rand, put, style, { x: X, r: R, plots, extended }) {
  const kind = land.kind
  const court = style === 'capital',
    market = style === 'market',
    wharf = style === 'wharf',
    garden = style === 'garden',
    farm = style === 'hamlet'
  const highland = [1, CLIFF, SNOW, AUTUMN].includes(kind)
  const lakeside = [2, MARSH, PORT].includes(kind)
  const pick = (a) => a[Math.floor(rand() * a.length)]
  const free = new Set(plots.filter((p) => !peak(p.x, p.r)).map((p) => p.x + ',' + p.r))
  const has = (x, r) => free.has(x + ',' + r)
  const reserve = (x, r) => free.delete(x + ',' + r)
  const paint = (x, r, t, extras = {}) => {
    if (!reserve(x, r)) return false
    put(x, r, t, extras)
    return true
  }
  const dir = pick([-1, 1]),
    axis = court ? 0 : pick([-1, 0, 1])
  let back = court ? R : Math.min(R, 6 + Math.floor(rand() * (R - 5)))
  // Keep the palace on its axis but find a shorter, stable terrace if a
  // hand-painted hill or a lake occupies one of its wings.
  const courtFits = (row) => [-1, 0, 1].every((dx) => has(axis + dx, -row)) && levelCourt(axis, -row)
  for (let i = back; i >= 6; i--)
    if (courtFits(i)) {
      back = i
      break
    }
  const gate = court ? Math.max(4, back - 4) : back - 2
  const radius = court ? Math.min(Math.round(X * 0.43), ...channels(-1).map((x) => Math.abs(x) - 1)) : 2
  const streets = new Set()
  const lane = (x, r, look) => {
    const steep = grade(x, r) > 0.56
    if (!paint(x, r, 'lane', { look: steep ? 8 : (look ?? localRoad(x, r)) })) return false
    if (extended) streets.add(x + ',' + r)
    return true
  }
  if (courtFits(back)) {
    for (const dx of [-1, 1]) reserve(axis + dx, -back)
    paint(axis, -back, 'palace', { look: court ? 1 : pick([0, 1, 2]) })
  }
  for (let i = 3; i < back; i++) {
    if (i === gate) paint(axis, -i, 'gate')
    else lane(axis, -i, 6)
  }
  for (const s of [-1, 1]) {
    for (let i = 1; i <= radius; i++) paint(axis + s * i, -gate, i === radius ? 'sentry' : 'wall')
    if (court) {
      for (let j = gate + 1; j <= back; j++) paint(s * radius, -j, j === back ? 'sentry' : 'wall')
      for (let i = 2; i < radius; i++) paint(i * s, -back, 'wall')
      paint(s * 2, -(gate + 1), 'courtHall')
      paint(s, 3, s < 0 ? 'bell' : 'drum')
      paint(s, 4, 'arch')
      for (let j = 5; j <= R; j++) paint(s, j, j % 3 ? 'court' : 'pine')
    }
  }
  // Different street networks: a ceremonial axis, commercial cross streets,
  // working jetties, crooked garden paths and short lanes between hamlets.
  const quays = []
  for (const side of [-1, 1]) {
    if (court) {
      if (side > 0) for (let n = 3; n <= R; n++) lane(0, n, 6)
      for (const s of [-1, 1]) {
        const x = s * (radius + 1)
        for (let j = 3; j < R; j++) if (!lane(x, side * j, 1)) break
        for (let j = 1; j <= X - 1; j++) lane(s * j, side * (side > 0 ? 5 : gate - 1), side > 0 ? 2 : 1)
      }
    } else if (market) {
      const cross = side > 0 ? pick([4, 5]) : Math.max(3, gate - 1)
      for (let x = 1 - X; x < X; x++) {
        if (side < 0 && Math.abs(x - axis) <= 2) continue
        lane(x, side * cross, 7)
      }
      const interval = pick([3, 4, 5])
      for (let x = -X + 1 + Math.floor(rand() * 3); x < X; x += interval)
        for (let j = 3; j <= R - 1; j++) if (!lane(x, side * j, j === cross ? 7 : 1) && j !== cross) break
    } else if (wharf) {
      const gap = pick([3, 4])
      for (let x = -X + 1; x < X; x++) {
        if (Math.abs(x) < 2 || !has(x, 3 * side)) continue
        if ((x + X) % gap === 0) {
          for (let j = 3; j <= Math.min(R, 6); j++) if (!lane(x, side * j, j === 3 ? 5 : 0)) break
        } else {
          const pier = { level: rand() < 0.64 ? 0 : 1, look: pick([0, 0, 1, 2]) }
          const t = pick(['shipyard', 'dock', 'dock', 'fish', 'fishing', 'dye'])
          quays.push({ x, side, pier, t })
        }
      }
    } else {
      const spacing = garden ? 5 : 7
      for (let x = 1 - X + Math.floor(rand() * 3); x < X; x += spacing) {
        let u = x
        for (let j = 3; j <= Math.min(R, extent(x, side), farm ? 5 + Math.floor(rand() * 3) : R); j++) {
          if (!lane(u, j * side, garden ? 4 : 3)) break
          if (rand() < 0.43) {
            const next = u + pick([-1, 1])
            if (lane(next, j * side, garden ? 4 : 3)) u = next
          }
        }
      }
    }
  }
  if (wharf) {
    // Keep the streets above, then reserve real berths before filling
    // the quay. A raised bank or the bridge approach cannot launch boats.
    const shore = plots.filter(
      ({ x, r }) => Math.abs(r) === 3 && isPier(x, Math.sign(r)) && grade(x, r) === 0 && has(x, r),
    )
    const berth = (t, side, target) => {
      const rank = ({ x, r }) => (r === side * 3 ? 0 : 2 * X + 1) + Math.abs(x - target)
      const p = shore.filter(({ x, r }) => has(x, r)).sort((a, b) => rank(a) - rank(b))[0]
      if (p) paint(p.x, p.r, t)
      return p
    }
    const yard = berth('shipyard', -dir, -dir * Math.round(X / 2))
    if (yard) {
      const side = Math.sign(yard.r)
      put(yard.x, side, 'pier', { level: 0 })
      berth('beacon', -side, dir * (X - 1))
      // The warehouse supplies its own landing on the adjacent water lot.
      berth('dock', side, yard.x)
    }
    for (const { x, side, pier, t } of quays) {
      const r = side * 3
      if (!has(x, r) || grade(x, r) > 0) continue
      put(x, side, 'pier', pier)
      paint(x, r, t === 'shipyard' && !isPier(x, side) ? 'dye' : t)
    }
  }
  // A recognisable public square anchors each neighbourhood. Pick a free
  // run on the south bank; short islands can split the secondary buildings.
  const landmarks = {
    market: ['fruit', 'bun', 'stage', 'wine', 'silk', 'tea'],
    garden: ['academy', 'library', 'pavilion', 'garden', 'florist', 'shrine'],
    wharf: ['customs', 'fish'],
    capital: ['academy', 'library', 'courtHall', 'tower'],
    hamlet: ['granary', 'windmill', 'home', 'kiln', 'post'],
  }[style]
  const candidates = plots
    .filter((p) => p.r > 0 && has(p.x, p.r))
    .sort((a, b) => (a.r - b.r) * 3 + Math.abs(a.x - dir * 2) - Math.abs(b.x - dir * 2))
  const pair = candidates.find((p) => has(p.x + dir, p.r))
  if (pair) {
    paint(pair.x, pair.r, landmarks[0])
    paint(pair.x + dir, pair.r, landmarks[1])
  }
  for (const t of landmarks.slice(pair ? 2 : 0)) {
    const p = candidates.find((p) => has(p.x, p.r))
    if (p) paint(p.x, p.r, t)
  }
  const local = [
    ['tea', 'inn', 'silk'],
    ['temple', 'lodge', 'tower'],
    ['garden', 'gallery', 'dye'],
    ['granary', 'kiln', 'windmill'],
    ['courtHall', 'shrine', 'arch'],
    ['lodge', 'temple', 'pavilion'],
    ['granary', 'post', 'silk'],
    ['shrine', 'inn', 'post'],
    ['pavilion', 'herbs', 'inn'],
    ['gallery', 'garden', 'silk'],
  ][kind]
  const homes = {
    market: ['silk', 'home', 'home', 'wine', 'tea', 'inn', 'fruit', 'bun', 'herbs', 'dye', 'florist'],
    garden: ['court', 'home', 'tea', 'pavilion', 'shrine', 'academy', 'library', 'garden'],
    wharf: ['home', 'home', 'dock', 'inn', 'granary', 'silk', 'wine', 'post'],
    capital: ['court', 'home', 'home', 'hall', 'shrine', 'tea', 'silk', 'courtHall', 'wine'],
    hamlet: ['home', 'home', 'home', 'court', 'tea', 'lodge', 'herbs', 'granary'],
  }[style]
  const palette = market
    ? ['vermilion', 'ochre']
    : garden
      ? ['ink', 'jade']
      : court
        ? ['vermilion', 'jade']
        : wharf
          ? ['ink', 'ink']
          : ['ochre', 'jade']
  const [width, offset] = [pick([3, 4, 5]), Math.floor(rand() * 8)]
  const greens = [
    'lotus',
    'willow',
    'bamboo',
    'peach',
    'maple',
    'elm',
    'plum',
    'cedar',
    'pine',
    'ginkgo',
    'osmanthus',
    'wisteria',
    'banana',
    'reeds',
    'peony',
    'chrysanthemum',
    'camellia',
    'narcissus',
    'loquat',
  ]
  const groves = Array.from({ length: 30 }, () => rand())
  for (const { x, r } of plots) {
    if (!has(x, r)) continue
    const near = Math.abs(r) === 3,
      high = grade(x, r) > 0.65
    const patch = Math.abs(Math.floor((x + offset + X) / width) * 3 + Math.floor((r + R) / 3)) % groves.length
    const region = groves[patch]
    const dense = market ? 0.87 : court ? 0.77 : wharf ? 0.69 : garden ? 0.72 : 0.59
    const outskirts = Math.abs(r) > 6 || Math.abs(x) > 8
    const frontage = near || directions.some(([dx, dr]) => streets.has(x + dx + ',' + (r + dr)))
    const density = !outskirts ? 1 : !extended ? 0.79 : frontage ? 0.88 : 0.7
    if (rand() > (near ? 0.89 : dense) * density) continue
    if (farm && region < 0.55 && !near) {
      const crop = ['rice', 'hedge', 'lotus'].find((t) => suitable(t, x, r))
      paint(x, r, crop ?? localPlant(x, r))
      continue
    }
    if (rand() < (garden ? 0.55 : farm ? 0.31 : market ? 0.13 : 0.24)) {
      const flora = greens.filter((t) => suitable(t, x, r))
      const grove = flora[Math.floor(region * flora.length)]
      paint(x, r, rand() < 0.47 ? localPlant(x, r) : (grove ?? 'rock'))
      continue
    }
    let t = rand() < 0.19 ? pick(local) : pick(homes)
    // Concentrate stalls on the streets, with workshops and housing behind.
    if (extended && !frontage && ['bun', 'fruit', 'wine', 'inn', 'florist', 'herbs'].includes(t))
      t = region < 0.62 ? 'home' : 'court'
    if (near && lakeside && rand() < 0.42) t = pick(['fishing', 'gallery', 'mill', 'garden'])
    if (highland && high && rand() < 0.39) t = pick(['temple', 'lodge', 'pavilion', 'post'])
    const detail = { look: Math.floor(region * 3) }
    if (t === 'home') {
      if (rand() < 0.67) detail.shade = palette[patch % 2]
      if (rand() < (market ? 0.62 : court ? 0.42 : 0.12)) detail.level = market && rand() < 0.22 ? 3 : 2
    }
    paint(x, r, t, detail)
  }
}
