import {
  hasRiver,
  waterside,
  isPier,
  isPool,
  land,
  hash,
  grade,
  peak,
  plots,
  pools,
  bounds,
  inBounds,
  channels,
  extent,
  biomes,
  CAPITAL,
  CLIFF,
  PORT,
  SNOW,
  AUTUMN,
  MARSH,
} from './land.js'

// Planted lots, including the three crops. Ornamental rocks are unrestricted.
// The catalogue, automatic plans and the brush all use these same palettes.
const floras = [
  'willow elm peach pine bamboo maple ginkgo osmanthus crabapple wisteria peony plum reeds lotus rice hedge chrysanthemum',
  'willow pine bamboo cedar maple ginkgo plum peach osmanthus hedge camellia chrysanthemum',
  'willow elm bamboo peach osmanthus crabapple wisteria banana reeds lotus rice loquat camellia chrysanthemum narcissus',
  'willow elm bamboo peach plum osmanthus crabapple ginkgo peony reeds rice lotus hedge loquat camellia chrysanthemum',
  'willow elm pine bamboo peach plum ginkgo osmanthus crabapple wisteria peony lotus maple chrysanthemum',
  'willow pine cedar bamboo plum maple ginkgo osmanthus hedge camellia chrysanthemum',
  'willow pine elm bamboo osmanthus banana reeds loquat camellia narcissus',
  'cedar pine plum',
  'maple ginkgo pine osmanthus elm reeds hedge chrysanthemum',
  'willow elm bamboo crabapple wisteria banana reeds lotus rice loquat narcissus',
].map((line) => line.split(' '))
const bankside = (t) => ['willow', 'reeds', 'lotus', 'narcissus'].includes(t)
const planted = new Set(floras.flat())
const flowers = floras.map((row) => row.filter((t) => t !== 'rice' && t !== 'hedge' && t !== 'lotus'))
export const isPlanting = (t) => planted.has(t)
export function inSeason(t, kind = land.kind) {
  if (kind === land.kind) {
    if (!hasRiver() && (t === 'fishing' || (kind === 0 && t === 'rice'))) return false
    if (bankside(t) && !hasRiver() && !pools.length) return false
    // On legacy, unseeded green hills only the unbuildable peaks have relief.
    if (kind === 1 && !land.seed && (t === 'cedar' || t === 'hedge')) return false
  }
  return !isPlanting(t) || floras[kind].includes(t)
}
// configure() replaces the plots after a brush stroke or a change of map.
// Index the actual land cells once. A pool or the estuary must share an
// edge with a planting, and the edge itself must be on dry land.
const ground = 1,
  pondBank = 2
const indexOf = (x, r) => (x - bounds.min) * bounds.count + r - bounds.min
let indexed, soil
function plotAt(x, r) {
  if (!Number.isInteger(x) || !Number.isInteger(r) || !inBounds(x, r) || peak(x, r)) return 0
  if (indexed !== plots) {
    indexed = plots
    soil = new Uint8Array(bounds.count ** 2)
    for (const { x, r } of plots) soil[indexOf(x, r)] = ground
    const edge = (x, r) => {
      if (inBounds(x, r) && soil[indexOf(x, r)]) soil[indexOf(x, r)] = pondBank
    }
    for (const { x, r } of pools) {
      edge(x + 1, r)
      edge(x - 1, r)
      edge(x, r + 1)
      edge(x, r - 1)
    }
  }
  return soil[indexOf(x, r)]
}
function nearRiver(x, r) {
  const n = Math.abs(r),
    side = Math.sign(r)
  if (!hasRiver() || n < 3) return false
  if (n <= 4) return true
  // Follow the same stepped shore as the terrain mesh. An island's tip,
  // a cove and the sides of a cut channel all have water across one edge.
  if (!waterside(land.kind)) return false
  const end = extent(x, side)
  return n <= end && (n === end || extent(x - 1, side) < n || extent(x + 1, side) < n)
}
export function bankSite(x, r) {
  const site = plotAt(x, r)
  return site === pondBank || (site === ground && nearRiver(x, r))
}
// A former shoreline may become inland after an expansion. Existing
// plantings retain water in a small pool. New lots still obey suitable().
export function needsPool(t, x, r) {
  return t !== 'lotus' && bankside(t) && !bankSite(x, r)
}

// Row two is the public avenue. On the main channel only the water lot
// in front of that avenue touches the river. A tributary has its own banks.
export function fishingBank(x, r) {
  if (!hasRiver() || !Number.isInteger(x) || !Number.isInteger(r)) return null
  const side = Math.sign(r)
  if (isPier(x, r)) return extent(x, side) >= 3 ? 'main' : null
  // A sculptable cell may have become open water or a peak. The main
  // channel's purpose-built decks above are the only exception.
  if (!inBounds(x, r) || Math.abs(r) < 3 || Math.abs(r) > extent(x, side) || isPool(x, r) || peak(x, r))
    return null
  const branch = channels(side).find((c) => Math.abs(c - x) === 1 && !extent(c, side))
  return branch == null ? null : branch > x ? 'east' : 'west'
}
export function habitatHint(t) {
  if (t === 'fishing') return hasRiver() ? '选主街外侧的浅水格或支流岸边' : '钓亭须建在有河的地图上'
  if (!hasRiver() && t === 'rice' && land.kind === 0) return '宜种在有河的低田'
  if (!hasRiver() && !pools.length && bankside(t) && floras[land.kind].includes(t))
    return '宜栽于临水低地，可先挖湖'
  if (land.kind === 1 && !land.seed && (t === 'cedar' || t === 'hedge')) return '宜在有坡地的山城'
  if (!inSeason(t)) return '宜栽于' + biomes[floras.findIndex((row) => row.includes(t))][0]
  if (t === 'narcissus') return '宜在临水低岸'
  if (t === 'loquat') return '宜在温暖低地'
  if (t === 'camellia') return '宜在低地或山麓缓坡'
  if (bankside(t)) {
    if (!hasRiver()) return '宜在临水的湖岸低地'
    if (t === 'lotus' && land.kind === CAPITAL) return '可营造园池'
    if (pools.length) return '宜在临水两排或湖岸低地'
    if (waterside(land.kind)) return '宜在临水两排或洲岸'
    return '宜在临水两排'
  }
  if (t === 'plum' && land.kind === SNOW) return '宜在背风山麓'
  if (t === 'cedar' && land.kind !== SNOW) return '宜在山腰以上'
  if (t === 'rice' && land.kind === 0) return '宜在近水低田'
  if (t === 'rice' && land.kind === 3) return '宜在主街外的田垄'
  if (t === 'hedge' && [1, CLIFF, AUTUMN].includes(land.kind)) return '宜在低缓坡地'
  if (
    isPlanting(t) &&
    ![SNOW, 0, 2, 3, CAPITAL, MARSH, PORT].includes(land.kind) &&
    !['cedar', 'pine', 'maple'].includes(t)
  )
    return '宜在山麓'
  return ''
}
function grows(t, r, altitude, bank) {
  const kind = land.kind
  if (t === 'narcissus') return bank && altitude <= 0.5
  if (t === 'loquat') return altitude <= 0.7
  if (t === 'camellia' || (t === 'plum' && kind === SNOW)) return altitude <= 1.15
  if (bankside(t)) return altitude <= 0.7 && (bank || (kind === CAPITAL && t === 'lotus' && hasRiver()))
  if (t === 'rice')
    return Math.abs(r) >= 3 && (kind !== 0 || Math.abs(r) <= 5) && (kind === 3 || altitude <= 0.7)
  // Players may raise a terrace even in a marsh or water town. Keep
  // bamboo there, as in the upland fields, instead of importing conifers.
  if (t === 'bamboo' && (kind === 3 || kind === 2 || kind === MARSH)) return true
  if (t === 'cedar') return kind === SNOW || altitude >= 0.65
  if (t === 'hedge' && [1, CLIFF, AUTUMN].includes(kind)) return altitude > 0 && altitude < 1.65
  return altitude < 1.68 || ['pine', 'cedar', 'maple'].includes(t)
}
export function suitable(t, x, r) {
  if (t === 'fishing') return !!fishingBank(x, r)
  if (!isPlanting(t)) return true
  if (!inSeason(t)) return false
  const site = plotAt(x, r)
  return !!site && grows(t, r, grade(x, r), bankside(t) && (site === pondBank || nearRiver(x, r)))
}

const nativeTree = ['peach', 'pine', 'elm', 'bamboo', 'elm', 'pine', 'bamboo', 'cedar', 'maple', 'bamboo']
// Lead with the selected species, then offer all other suitable flowers
// and trees exactly once. The three crops belong to their own tools.
export function plantChoices(x, r) {
  const site = plotAt(x, r)
  if (!site) return []
  const kind = land.kind,
    alt = grade(x, r),
    bank = site === pondBank || nearRiver(x, r)
  const choices = flowers[kind].filter((t) => inSeason(t) && grows(t, r, alt, bank))
  if (choices.length < 2) return choices
  let dominant = nativeTree[kind]
  if (kind === 1 || kind === CLIFF) dominant = alt > 0.94 ? 'cedar' : 'pine'
  if (bank && (kind === MARSH || Math.abs(r) !== 4 || site === pondBank)) {
    const wet = kind === MARSH || kind === PORT ? 'reeds' : 'willow'
    if (choices.includes(wet)) dominant = wet
  }
  // Most neighbours share a two-by-two grove. Scatter a few seedlings
  // from the same palette, leaving the traditional central avenue intact.
  const patch = hash(x, r) < 0.72
  const u = patch ? Math.floor(x / 2) : x + 41,
    v = patch ? Math.floor(r / 2) : r - 31
  const avenue = Math.abs(x) <= 1 && Math.abs(r) <= 4
  let index = choices.indexOf(dominant)
  if (index < 0 || (!avenue && hash(u + 28, v - 13) < 0.57)) index = Math.floor(hash(u, v) * choices.length)
  if (index) choices.unshift(...choices.splice(index, 1))
  return choices
}
export function localPlant(x, r) {
  return plantChoices(x, r)[0] ?? nativeTree[land.kind]
}
// Allow several compatible species to form small groves away from the river.
export function acclimate(t, x, r) {
  if (suitable(t, x, r)) return t
  if (t === 'fishing') return 'pavilion'
  return localPlant(x, r)
}

// Built-in planting at the back of a court or beside a hall follows
// the same altitude constraints as free-standing trees.
const accents = {
  court: ['elm', 'pine', 'willow', 'bamboo'],
  academy: ['bamboo', 'pine', 'elm'],
  florist: [
    'peony',
    'camellia',
    'chrysanthemum',
    'narcissus',
    'plum',
    'osmanthus',
    'crabapple',
    'ginkgo',
    'cedar',
    'maple',
    'banana',
    'bamboo',
  ],
  gallery: ['reeds'],
}
export function plantingAccent(t, x, r) {
  return accents[t]?.find((species) => suitable(species, x, r)) ?? (t === 'gallery' ? 'rock' : undefined)
}
