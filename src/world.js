import { streetAngle, furnishStreets } from './streetside.js'
import { shopFronts, streetPartner, wardLife } from './wardLife.js'
import { gardenHamlet } from './gardenHamlet.js'
import { planCapital } from './cityPlan.js'
import { neighbourhood } from './neighbourhoods.js'
import { centre, outskirts } from './outskirts.js'
import {
  acclimate,
  fishingBank,
  suitable,
  localPlant,
  plantChoices,
  habitatHint,
  plantingAccent,
} from './habitat.js'
import { roadEdges, localRoad, stairShift, courtStair } from './roads.js'
import { isBotanical, isLook, form, forms } from './looks.js'
import { additions, gardens, categories, district } from './districts.js'
import { isPier, modular, height, plan, pigments } from './blocks.js'
import {
  bend,
  grade,
  levelCourt,
  extent,
  shore,
  field,
  peak,
  land,
  bounds,
  inBounds,
  plots,
  CAPITAL,
  innerLot,
  isPool,
  hasRiver,
  crossings,
} from './land.js'
// Signed rows identify the bank. A continuous towpath occupies row ±2.
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export const river = bend
// At the west end of the enlarged lake, following the shore indefinitely
// would shear an entire hillside by almost one plot per column. Keep the
// towpath and outer contour fixed, fanning the next rows towards a common
// inland grid. Only Lin'an has this survey, with zero river offset.
function lakeRow(x, row, margin, inverse) {
  if (row <= 2.75 || row >= 22.5) return row
  // Ease out before Lingyin's three-lot plinth. The wider columns at
  // the western rim have a longer run back to the unchanged boundary.
  const u = clamp((-x - 12.5) / 5, 0, 1)
  const delta = (3 - margin) * u * u * (3 - 2 * u)
  const end = 18 + Math.max(0, delta) * 1.5
  if (row >= end) return row
  // Each section is linear in depth. Swap its two breakpoints to undo
  // the projection exactly for picking, road sampling and terrain tools.
  const from = inverse ? delta : 0
  const to = inverse ? 0 : delta
  if (row < 9.5 + from) return 2.75 + ((row - 2.75) * (6.75 + to)) / (6.75 + from)
  if (row <= 13.5 + from) return row + (to - from)
  const run = end - 13.5
  return end - ((end - row) * (run - to)) / (run - from)
}
const westLake = (x) => x < -12.5 && land.city === 'linan' && bounds.count > 33
// The lot fitter caches the shore and river samples per column. Both
// paths project the vertex itself, even where the terrain fans inland.
export function bankDepth(r, bank, offset, x) {
  const depth = Math.abs(r)
  if (westLake(x)) return bank + Math.sign(r) * lakeRow(x, depth, Math.abs(bank), false)
  if (depth >= 6) return r + bank
  return r + bank + offset * Math.min(1, (6 - depth) / 3)
}
export const zAt = (x, r) => bankDepth(r, shore(x, Math.sign(r)), Math.abs(r) >= 6 ? 0 : river(x), x)
export const rowAt = (x, z) => {
  // Invert the three linear sections of zAt exactly, including tight
  // bends of the Qinhuai. Open lake water has no bank-side plot.
  const offset = river(x),
    side = Math.sign(z - offset) || 1
  const bank = shore(x, side)
  const depth = side * (z - bank)
  if (westLake(x)) return side * lakeRow(x, Math.max(0, depth), Math.abs(bank), true)
  const inner = depth - side * offset
  if (inner <= 3) return side * Math.max(0, inner)
  if (depth >= 6) return side * depth
  return side * (3 + (inner - 3) / (1 - (side * offset) / 3))
}
export const id = (x, r) => x + ',' + r
export function valid(x, r) {
  return terrainLot(x, r) && !isPool(x, r)
}
export function terrainLot(x, r) {
  return (
    Number.isInteger(x) &&
    Number.isInteger(r) &&
    (Math.abs(r) >= 3 || innerLot(x, r)) &&
    inBounds(x, r) &&
    Math.abs(r) <= extent(x, Math.sign(r))
  )
}
export { plots }
// The bounding grid also contains roads, peaks and open water.
export function capacity() {
  let total = 0
  for (const { x, r } of plots) if (!peak(x, r)) total++
  for (let x = bounds.min; x <= bounds.max; x++) if (isPier(x, 1)) total += 2
  return total
}
export const types = {
  ...additions,
  auto: ['自动营建', 0, 'houses', 8, 54, 610, 327],
  lane: ['道路', 0],
  pier: ['木埠', 0, 'bazaar', 19, 970, 558, 230],
  home: ['民居', 5, 'houses', 8, 54, 610, 327],
  silk: ['绸铺', 3, 'houses', 635, 60, 619, 330],
  wine: ['酒楼', 8, 'houses', 6, 423, 612, 403],
  tea: ['茶坊', 4, 'houses', 628, 455, 626, 356],
  court: ['庭院', 9, 'houses', 7, 840, 618, 406],
  garden: ['水榭', 2, 'houses', 700, 831, 500, 415],
  willow: ['垂柳', 0, 'grove', 8, 0, 487, 474],
  pine: ['古松', 0, 'grove', 510, 8, 515, 455],
  peach: ['桃花', 0, 'grove', 1027, 0, 509, 480],
  elm: ['春槐', 0, 'grove', 2, 490, 508, 508],
  bamboo: ['修竹', 0, 'grove', 553, 475, 446, 526],
  rock: ['湖石', 0, 'grove', 1020, 510, 516, 480],
  fruit: ['果摊', 2, 'bazaar', 36, 22, 568, 459],
  bun: ['食摊', 2, 'bazaar', 644, 51, 565, 437],
  dock: ['货栈', 4, 'bazaar', 618, 490, 627, 367],
  tower: ['佛塔', 6, 'landmarks', 151, 0, 293, 613],
  stage: ['戏台', 6, 'landmarks', 470, 25, 784, 571],
  palace: ['皇宫', 22, 'royal', 0, 26, 724, 489],
  wall: ['城墙', 0, 'royal', 739, 181, 559, 308],
  sentry: ['角楼', 5, 'royal', 31, 551, 552, 638],
  gate: ['城门', 8, 'landmarks', 0, 632, 612, 587],
  hall: ['高阁', 12, 'landmarks', 615, 617, 639, 610],
}
export const catalogue = Object.values(categories).flat()
export const upgrade = {
  home: 'court',
  court: 'hall',
  silk: 'wine',
  tea: 'wine',
  wine: 'hall',
  fruit: 'bun',
  bun: 'stage',
  garden: 'tower',
  wall: 'gate',
  gate: 'sentry',
  sentry: 'wall',
  rock: 'garden',
}
export const plant = (t) => isBotanical(t) || t === 'rock' || gardens.includes(t)
export const market = (t) => t === 'fruit' || t === 'bun'
export const neighbors = (m, x, r) =>
  [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]
    .map(([a, b]) => m[id(x + a, r + b)])
    .filter(Boolean)
function fishingView(x, r) {
  const bank = fishingBank(x, r)
  if (bank === 'east' || bank === 'west')
    return { yaw: ((bank === 'east' ? 1 : -1) * Math.PI) / 2, reach: 0.94 }
  // The deck follows the bank. Keep both the steps and angler inside
  // the strip between the navigation channel and the public avenue.
  return { yaw: r > 0 ? Math.PI : 0, reach: 0.52, scale: 0.78 }
}

export function fishingSite(m, x, r) {
  const bank = fishingBank(x, r)
  return !!bank && (bank !== 'main' || m[id(x, 3 * r)]?.t !== 'dock')
}

// Preserve the old plot's chosen variant and never displace a water house.
// This also settles generated plans once all wharves have been placed.
export function alignFishing(m) {
  let next = m
  for (const p of Object.values(m)) {
    const { x, r, t } = p
    if (t !== 'fishing' || fishingSite(m, x, r)) continue
    if (next === m) next = { ...m }
    const side = Math.sign(r)
    if (Math.abs(r) === 3 && !next[id(x, side)] && fishingSite(next, x, side)) {
      delete next[id(x, r)]
      next[id(x, side)] = { ...p, r: side, look: form(p) }
    } else next[id(x, r)] = { ...p, t: 'pavilion', look: form(p) }
  }
  return next
}
export function qualities(m, plot) {
  const { x, r, t } = plot
  const near = neighbors(m, x, r).map((p) => p.t)
  return {
    accent: plantingAccent(t, x, r),
    streetAngle: !plot.landmark && shopFronts.has(t) ? streetAngle(m, x, r) : undefined,
    angling: t === 'fishing' ? fishingView(x, r) : undefined,
    roads: ['lane', 'gate', 'arch'].includes(t) ? roadEdges(m, plot) : undefined,
    lampSide: t === 'lane' ? Math.abs(x + r) % 2 : undefined,
    approach: t === 'lane' ? stairShift(m, plot) : undefined,
    courtStair: courtStair(m, plot),
    edges: gardens.includes(t)
      ? [
          [0, 1],
          [1, 0],
          [0, -1],
          [-1, 0],
        ].map(([a, b]) => m[id(x + a, r + b)]?.t === t)
      : undefined,
    quay: hasRiver() && t === 'dock' && Math.abs(r) === 3,
    fair: market(t) && near.some(market),
    tea: t === 'tea' && near.includes('willow'),
    opera: t === 'stage' && near.some(market),
    flowers: t === 'court' && near.includes('peach') && suitable('peach', x, r),
    temple: t === 'tower' && near.includes('pine'),
    books: t === 'academy' && near.includes('library'),
    mist: t === 'temple' && near.includes('pine'),
    landing: t === 'customs' && near.includes('fish'),
  }
}
export const book = [
  ['quay', '汴河漕运', '把货栈建在紧挨河街的一排。', '码头伸进水面，船工卸下成捆的货。', 'dock'],
  ['fair', '早市开张', '相邻摆下两座果摊或食摊。', '灯笼高挂，挑担的脚夫也来赶集。', 'fruit'],
  ['flowers', '桃花深院', '让庭院与桃花树相邻。', '粉白的花瓣落进院里，满地都是春色。', 'peach'],
  ['tea', '柳下点茶', '在垂柳旁开一家茶坊。', '沿街添了茶座，过桥的人歇脚吃茶。', 'tea'],
  ['opera', '勾栏听戏', '在市摊旁搭起戏台。', '开锣唱戏，街坊在台前围成一圈。', 'stage'],
  ['temple', '松间梵音', '在佛塔旁种一棵古松。', '塔边经幡随风，山门前多了一盏石灯。', 'pine'],
  ['books', '书院晨读', '让书院与藏书阁相邻。', '窗下摊着经卷，庭前传来琅琅书声。', 'academy'],
  ['mist', '古刹听松', '在山寺旁种一棵古松。', '松涛入殿，檐下的风铃也响了。', 'temple'],
  ['landing', '海市开埠', '把鱼市设在市舶司旁。', '海船归港，鲜鱼装进竹篓，沿街叫卖。', 'customs'],
]
// A warehouse can serve carts even where a bridge or a water house
// occupies its berth. Describe the same landing list that the model uses.
export function fieldNote(key, entry, groups) {
  if (key !== 'quay') return entry
  for (const group of groups.values()) if (group.landings?.length) return entry
  return '货栈临街，牛车沿河运送货物。'
}
export function stats(m, groups = plan(m)) {
  const events = new Set(),
    all = Object.values(m)
  let people = 0,
    count = 0
  for (const p of all) {
    const q = qualities(m, p)
    const g = groups.get(id(p.x, p.r))
    people += p.t === 'pier' ? height(p) * 4 : types[p.t][1] + (p.level ? Math.max(0, p.level - 1) * 3 : 0)
    if (p.t !== 'lane' && !plant(p.t) && (!g || g.key === id(p.x, p.r))) count++
    for (let k in q) if (q[k] === true) events.add(k)
  }
  return { people, count, events }
}
export function town(seed = land.citySeed ?? 0, style = land.style) {
  // A historical capital has a fixed plan, including its shop frontages.
  const key = land.city ? land.seed : seed
  const m = furnishStreets(layoutTown(seed, style), key, style)
  if (bounds.r > 16) {
    if (!land.city && (land.kind === 3 || style === 'hamlet')) gardenHamlet(m, key, style)
    else wardLife(m, key, land.city ? undefined : style)
  }
  return m
}
function layoutTown(seed, style) {
  const m = {},
    core = land.city ? null : centre(),
    rand = random(seed)
  function put(x, r, t, extra = {}) {
    if (!hasRiver())
      t =
        {
          dock: 'granary',
          fish: 'fruit',
          shipyard: 'kiln',
          beacon: 'tower',
          customs: 'post',
          mill: 'windmill',
        }[t] ?? t
    // Goods move from wharves to inland warehouses. A water wheel needs
    // the main bank or a tributary rather than a dry hillside.
    if ((t === 'dock' || t === 'mill') && (Math.abs(r) !== 3 || grade(x, r) > 0)) {
      if (t === 'dock') t = 'granary'
      else if (!fishingBank(x, r)) t = 'windmill'
    }
    if (t === 'palace' && !levelCourt(x, r)) return
    if (t === 'palace' && [-1, 1].some((dx) => !valid(x + dx, r) || peak(x + dx, r))) return
    if (t && (t === 'pier' ? isPier(x, r) : valid(x, r) && !peak(x, r)))
      m[id(x, r)] = {
        x,
        r,
        t: t === 'fishing' && hasRiver() ? t : acclimate(t, x, r),
        ...(t === 'lane' ? { look: localRoad(x, r) } : {}),
        ...extra,
      }
  }
  if (land.city) return planCapital(m, put)
  function finish() {
    if (core.extended) outskirts(m, put, rand, style)
    if (hasRiver()) return alignFishing(m)
    const civic = style === 'capital' || (!style && land.kind === CAPITAL)
    const family = style === 'hamlet' || land.kind === 3
    const quiet = style === 'garden' || (style === 'native' && [1, 5, 7, 8].includes(land.kind))
    const mix = civic
      ? ['court', 'court', 'post', 'wine', 'home', 'drum', 'elm']
      : family
        ? ['home', 'home', 'granary', 'rice', 'rice', 'hedge', 'windmill']
        : quiet
          ? ['garden', 'academy', 'pavilion', 'pine', 'library', 'tea']
          : ['home', 'silk', 'home', 'wine', 'tea', 'bun', 'fruit', 'inn']
    const axis = crossings[0].x
    for (const { x, r } of core.plots) {
      if (Math.abs(r) > 1) continue
      delete m[id(x, r)]
      const distance = Math.abs(x - axis)
      if (distance === 1 && r === 0) {
        put(
          x,
          r,
          civic
            ? x > axis
              ? 'bell'
              : 'drum'
            : quiet
              ? 'pavilion'
              : family
                ? 'granary'
                : x > axis
                  ? 'stage'
                  : 'tea',
        )
        continue
      }
      const park = rand() < 0.17 || (quiet && rand() < 0.34)
      if (park) {
        put(x, r, localPlant(x, r))
        continue
      }
      if (r === 0 && distance > 1 && rand() < 0.62) {
        put(x, r, 'lane')
        continue
      }
      if (rand() < 0.84) put(x, r, mix[Math.floor(rand() * mix.length)])
    }
    if (core.extended) {
      // Give each paved court an entrance onto a public street.
      for (const { x, r, t } of Object.values(m))
        if (!r && t === 'lane' && ![-1, 1].some((s) => m[id(x, s)]?.t === 'lane')) {
          const side = x % 2 ? 1 : -1
          if (!m[id(x, side)] && valid(x, side) && !peak(x, side)) put(x, side, 'lane')
          else if (!m[id(x, -side)] && valid(x, -side) && !peak(x, -side)) put(x, -side, 'lane')
          else put(x, 0, 'court')
        }
    }
    return m
  }
  if (style && style !== 'native') {
    neighbourhood(rand, put, style, core)
    return finish()
  }
  if (land.kind >= CAPITAL) {
    district(rand, put, (x, r) => delete m[id(x, r)], core)
    return finish()
  }
  // The first village deliberately leaves gaps along both streets for building.
  if (!seed) {
    const rows = {
      '-6': '- - - pine home - willow elm - pine gate home elm - - - -',
      '-5': '- - elm home peach - tower home - home court silk - pine elm - -',
      '-4': '- willow court - pine home bamboo peach - home elm - wine silk - willow -',
      '-3': 'elm home tea fruit bun wine silk - willow - tea fruit - dock willow - pine',
      3: 'willow - dock - elm tea - fruit - - peach garden - willow home - elm',
      4: '- pine - home peach court - - home silk elm - home - bamboo home -',
      5: '- - home willow - - bamboo - peach - - - home pine - - -',
      6: '- - - - elm - - - - - - willow - - - - -',
    }
    for (const [r, row] of Object.entries(rows))
      row.split(' ').forEach((t, i) => put(i - 8, +r, t === '-' ? null : t))
    // Frame the original waterfront with outlying orchards, homes and
    // a temple on the full board. Never fill a player's existing save.
    if (core.x === 16 && land.kind === 0 && land.seed === 0) {
      for (const s of [-1, 1]) {
        for (const bank of [-1, 1]) {
          for (let i = 3; i <= 11; i++) put(10 * s, i * bank, 'lane', { look: bank > 0 ? 1 : 4 })
          for (const i of [9, 11, 12, 14])
            put(s * i, bank * 3, i === 11 ? 'tea' : i === 12 ? 'dock' : 'willow')
          for (const r of [5, 6, 8, 10]) put(11 * s, r * bank, r === 8 ? 'elm' : 'home')
          for (const x of [7, 8, 9, 12]) put(s * x, bank * 9, x === 7 ? 'pine' : x === 8 ? 'court' : 'peach')
          for (const r of [11, 12, 13])
            for (let x = 2; x <= 12; x++)
              if ((r + x) % 3 === 1) put(x * s, bank * r, bank < 0 ? 'pine' : x > 8 ? 'bamboo' : 'plum')
        }
        for (const r of [7, 8, 9]) put(4 * s, r, 'lane', { look: 4 })
        for (let x = 1; x <= 3; x++) put(x * s, 9, 'peony')
      }
      // Four small wards, each opening onto the river via its own side
      // street. Keep the quays and the central empty lots for the player.
      const streets = [
        [-1, -1, 'dye silk silk home elm inn home', 'bun wine tea herbs court home'],
        [1, -1, 'court home home bamboo tea post inn', 'fruit tea florist elm gallery home'],
        [-1, 1, 'herbs library home home pine court tea', 'wine bun silk plum tea court'],
        [1, 1, 'tea home home gallery elm wine inn', 'home court silk dye tea bamboo'],
      ]
      for (const [s, bank, north, south] of streets) {
        for (let x = 3; x <= 12; x++) put(s * x, bank * 7, 'lane', { look: bank < 0 ? 2 : 4 })
        for (const [r, line] of [
          [6, north],
          [8, south],
        ]) {
          line.split(' ').forEach((t, i) => {
            const x = s * (3 + i)
            if (!m[id(x, r * bank)]) put(x, r * bank, t)
          })
        }
        for (const [x, r, t] of [
          [9, 4, 'home'],
          [9, 5, 'herbs'],
          [12, 5, 'home'],
          [12, 6, 'court'],
          [12, 8, 'wine'],
          [11, 9, 'tea'],
        ])
          put(s * x, bank * r, t)
      }
      for (let r = 9; r <= 11; r++) put(1, -r, 'lane', { look: 2 })
      for (let x = -3; x <= 5; x++) {
        if (x === 1) continue
        put(x, -9, Math.abs(x - 1) === 2 ? 'drum' : 'pine')
        put(x, -11, Math.abs(x - 1) < 3 ? 'court' : 'ginkgo')
      }
      put(7, -10, 'temple')
      put(8, -10, 'tower')
      put(-8, 8, 'academy')
      put(-7, 8, 'library')
      put(0, 9, 'pavilion')
      for (let x = -3; x <= 5; x++) put(x, -8, x === 1 ? 'gate' : 'wall', { look: 2 })
    }
    // A few built examples on the south bank show how neighbouring tiles join.
    for (const [x, r, look] of [
      [-1, 4, 2],
      [-2, 4, 2],
      [-2, 3, 7],
      [4, 3, 0],
      [5, 4, 4],
    ])
      put(x, r, 'lane', { look })
    put(-5, 4, 'silk')
    put(-4, 5, 'hall')
    put(2, 5, 'tea')
    put(3, 5, 'peach')
    put(6, 5, 'garden')
    put(-7, -4, 'court')
    for (const [x, r, shade] of [
      [-6, 5, 'jade'],
      [-5, 5, 'jade'],
      [0, 4, 'vermilion'],
      [4, 4, 'ink'],
      [4, 5, 'ink'],
      [7, 4, 'ochre'],
      [-7, -3, 'ochre'],
    ]) {
      if (valid(x, r) && !peak(x, r)) m[id(x, r)] = { x, r, t: 'home', shade }
    }
    for (const x of [5, 6]) put(x, 1, 'pier', { level: x === 6 ? 1 : 0, shade: 'jade' })
    if (core.extended && !land.seed && land.kind === 0) {
      // Complete the silk street entrance and connect the peony garden
      // to the two side streets. Keep the central quays available to build.
      put(5, 3, 'lane', { look: 4 })
      put(5, 5, 'peach')
      for (const side of [-1, 1]) {
        for (const r of [10, 11, 12]) put(side * 4, r, 'lane', { look: 4 })
        for (let x = 1; x <= 3; x++) {
          put(x * side, 10, x === 1 ? 'wisteria' : 'bamboo')
          put(x * side, 12, 'lane', { look: 4 })
          put(x * side, 13, x === 1 ? 'gallery' : x === 2 ? 'court' : 'plum')
        }
        put(side * 5, 10, side < 0 ? 'florist' : 'tea')
        put(side * 6, 11, 'osmanthus')
      }
      put(0, 12, 'lane', { look: 4 })
      put(0, 13, 'shrine')
      put(-5, -1, 'pier', { level: 1, shade: 'ink' })
      put(-6, -1, 'pier', { level: 0, shade: 'ink' })
    }
  } else {
    const pick = (a) => a[Math.floor(rand() * a.length)]
    const grove = [
      'willow',
      'pine',
      'willow',
      'peach',
      'elm',
      'bamboo',
      'rock',
      'osmanthus',
      'wisteria',
      'crabapple',
      'chrysanthemum',
      'loquat',
      'camellia',
      'narcissus',
    ]
    const mix = [
      'court',
      'silk',
      'home',
      'home',
      'wine',
      'tea',
      'home',
      'garden',
      'home',
      'fruit',
      'bun',
      'inn',
      'herbs',
      'florist',
    ]
    for (const { x, r } of core.plots) {
      if (!valid(x, r) || field(x, r) || peak(x, r)) continue
      if ((Math.abs(x) > 8 || Math.abs(r) > 6) && rand() > 0.47) continue
      if (land.kind === 1 && Math.abs(r) >= 5) {
        put(
          x,
          r,
          pick([
            'pine',
            'bamboo',
            'tower',
            'pavilion',
            'pine',
            'temple',
            'lodge',
            'rock',
            'cedar',
            'post',
            'maple',
          ]),
        )
        continue
      }
      if (land.kind === 2 && Math.abs(r) === 3) {
        put(
          x,
          r,
          pick([
            'willow',
            'garden',
            'mill',
            'fish',
            'home',
            'tea',
            'willow',
            'dock',
            'fishing',
            'gallery',
            'reeds',
            'narcissus',
            'dye',
          ]),
        )
        continue
      }
      if (land.kind === 3 && Math.abs(x) > 2) {
        if (rand() < 0.59)
          put(
            x,
            r,
            pick([
              'home',
              'tea',
              'elm',
              'granary',
              'fruit',
              'hedge',
              'bamboo',
              'kiln',
              'windmill',
              'ginkgo',
              'peony',
              'loquat',
              'chrysanthemum',
            ]),
          )
        continue
      }
      if (rand() < (r < 0 ? 0.79 : 0.65))
        put(x, r, rand() < (Math.abs(r) === 6 ? 0.66 : 0.3) ? pick(grove) : pick(mix))
    }
    put(-2, -5, 'tower')
    put(3, -5, 'elm')
    put(-2, -3, 'wine')
    put(5, -3, 'dock')
    put(-5, 3, 'dock')
    put(0, 3, 'fruit')
    put(1, 3, 'bun')
    put(2, 3, 'stage')
    put(0, -3, 'willow')
    // Keep the first streets close to the quays. Follow usable ground
    // through the countryside rather than jumping an inlet or ridge.
    for (const s of [-1, 1]) {
      const x = s > 0 ? -3 : 4
      for (let d = 3; d < core.r; d++) {
        if (!valid(x, d * s) || peak(x, d * s)) break
        put(x, d * s, 'lane')
        if (d === 5) for (const j of [-1, 1]) put(x + j, d * s, 'lane')
      }
    }
  }
  const center = seed ? (seed % 3) - 1 : 1,
    len = land.kind === 3 ? 1 : land.kind === 2 ? 2 : 3
  for (let x = center - 1; x <= center + 1; x++) delete m[id(x, -6)]
  put(center, -6, 'palace')
  for (let x = center - len; x <= center + len; x++)
    put(x, -4, x === center ? 'gate' : Math.abs(x - center) === len ? 'sentry' : 'wall')
  for (const r of [-3, -5]) {
    if (seed) put(center, r, 'lane')
    else delete m[id(center, r)]
  }
  return finish()
}
const broadSites = new Set([
  'wumen',
  'gulou',
  'danfeng',
  'lingyin',
  'xishi',
  'chaotian',
  'jiming',
  'fanlou',
  'xiangguo',
])
export function wideFront(p) {
  return p?.t === 'palace' || !!p?.wings || broadSites.has(p?.landmark)
}
export function footprint(p) {
  const { x, r, plaza } = p
  const cells = []
  const w = plaza || wideFront(p) ? 1 : 0,
    d = plaza ? 1 : 0
  for (let i = x - w; i <= x + w; i++) for (let j = r - d; j <= r + d; j++) cells.push([i, j])
  return cells
}
// Use one level for the whole foundation, including the outer rows of a
// nine-lot court. Gates and their approach steps share this datum.
export function buildingGrade(p) {
  if (!p.plaza && !wideFront(p)) return grade(p.x, p.r)
  return Math.max(...footprint(p).map(([x, r]) => grade(x, r)))
}
// A palace or a broad gate reserves a row of three plots. Each wing selects
// the same building even when the player taps the ground beside the roof.
export function occupant(m, x, r) {
  if (m[id(x, r)]) return m[id(x, r)]
  if (land.city)
    for (let i = x - 1; i <= x + 1; i++)
      for (let j = r - 1; j <= r + 1; j++) {
        const near = m[id(i, j)]
        if (near?.plaza) return near
      }
  for (let d of [-1, 1]) if (wideFront(m[id(x + d, r)])) return m[id(x + d, r)]
}
const gardenPairs = {
  tea: 'willow',
  court: 'peach',
  tower: 'pine',
  temple: 'pine',
  academy: 'bamboo',
  library: 'bamboo',
  pavilion: 'osmanthus',
}
function choosePlant(m, x, r, old) {
  const choices = plantChoices(x, r)
  if (old && isBotanical(old.t)) return choices[(choices.indexOf(old.t) + 1) % choices.length]
  const near = neighbors(m, x, r)
  for (const p of near) {
    const t = gardenPairs[p.t]
    if (choices.includes(t) && !neighbors(m, p.x, p.r).some((q) => q.t === t)) return t
  }
  return choices[0]
}

export function edit(m, p, tool, look = null, draft) {
  if (tool === 'fishing' && (!p || !fishingSite(m, p.x, p.r)))
    return { error: hasRiver() ? '钓亭须选主街外侧的空浅水格或支流岸边，避开桥头和货栈' : habitatHint(tool) }
  if (!p || (!valid(p.x, p.r) && !isPier(p.x, p.r)))
    return { error: hasRiver() ? '点河岸空地营建，或在近岸水面落埠' : '请选择街道旁的空地' }
  const { x, r } = p,
    key = id(x, r),
    old = occupant(m, x, r),
    next = draft ?? { ...m }
  if (
    !['erase', 'trees', 'restyle'].includes(tool) &&
    !Object.hasOwn(types, tool) &&
    !Object.hasOwn(pigments, tool)
  )
    return { error: '请选择营造工具' }
  if (peak(x, r)) return { error: '这里是山峰，请在山麓的台地营建' }
  if (tool === 'erase') {
    if (!old) return { error: '点选要移除的建筑或花木' }
    if (modular(old.t) && height(old) > (old.t === 'pier' ? 0 : 1)) {
      next[key] = { ...old, level: height(old) - 1 }
      return { next }
    }
    delete next[id(old.x, old.r)]
    return { next }
  }
  if (old?.landmark) return { error: '名城古迹保留原貌，可移除后在「历史名城」原址复建' }
  if (tool === 'restyle' || (old && tool === old.t && isLook(look, tool))) {
    if (!old) return { error: '点建筑、道路或花木切换外观' }
    const g = modular(old.t) ? plan(m).get(key) : null
    const current = g?.look ?? form(old)
    if (tool === 'restyle' || current !== look) {
      const picked = tool === 'restyle' ? (current + 1) % forms(old.t).length : look
      for (const c of g?.cells ?? [old]) next[id(c.x, c.r)] = { ...c, look: picked }
      return { next, t: old.t, restyled: picked }
    }
    if (!g) return { error: '已是这款外观，按 F 可切换' }
  }
  const shade = Object.hasOwn(pigments, tool) ? tool : null
  const coat = { ...(shade ? { shade } : {}), ...(isLook(look, tool) ? { look } : {}) }
  if (shade) {
    if (old && !['home', 'pier'].includes(old.t)) return { error: '彩瓦只用于民居和水上人家' }
    if (old && old.shade !== shade) {
      next[key] = { ...old, shade }
      return { next, t: old.t }
    }
    tool = 'auto'
  }
  if (old && modular(old.t) && (tool === 'auto' || tool === old.t || (tool === 'home' && old.t === 'pier'))) {
    if (height(old) >= 4) return { error: '此格已有四层，可在相邻空地扩建' }
    next[key] = { ...old, level: height(old) + 1 }
    return { next, t: old.t }
  }
  if (isPier(x, r)) {
    if (tool === 'fishing') {
      if (old) return { error: '此处已有' + types[old.t][0] + '，请另选空浅水格' }
      next[key] = { x, r, t: tool, ...coat }
      return { next, t: tool }
    }
    if (tool === 'lane') return { error: '请在陆地上铺路，水面可建木埠' }
    if (!['auto', 'home', 'dock'].includes(tool) || old) return { error: '选自动，在近岸水面营造木埠' }
    next[key] = { x, r, t: 'pier', level: 0, ...coat }
    return { next, t: 'pier' }
  }
  if (tool === 'trees') {
    tool = choosePlant(m, x, r, old)
    if (!tool) return { error: '这里没有适生花木，请另选地块' }
  }
  let t = tool
  if (old && isBotanical(old.t) && (tool === 'auto' || isBotanical(tool))) {
    if (tool === 'auto' || tool === old.t) return edit(m, p, 'restyle', null, next)
    // A requested replacement must still pass the habitat check below.
  } else if (old) {
    if (tool === old.t || tool === 'auto') {
      t = upgrade[old.t]
      if (!t) return { error: types[old.t][0] + '已建成，可用移除工具腾出地块' }
    } else return { error: '此处已有' + types[old.t][0] + '，换块空地试试' }
  } else if (tool === 'auto') {
    t = 'home'
    if (!draft && !shade && streetAngle(m, x, r) != null) {
      const near = neighbors(m, x, r)
      if (!near.some((p) => modular(p.t) || p.landmark)) t = streetPartner(m, x, r, near) ?? t
    }
  }
  if (t === 'dock' && hasRiver() && Math.abs(r) === 3 && m[id(x, Math.sign(r))]?.t === 'fishing')
    return { error: '此处的卸货栈桥会与钓亭重叠' }
  if (!suitable(t, x, r)) {
    return { error: types[t][0] + habitatHint(t) + '，此处可种' + types[localPlant(x, r)][0] }
  }
  if (t === 'palace' && [-1, 1].some((dx) => !valid(x + dx, r) || peak(x + dx, r) || occupant(m, x + dx, r)))
    return { error: '皇宫横占三格，请点三块相连空地的中间' }
  if (t === 'palace' && !levelCourt(x, r)) return { error: '皇宫三格地势相差过大，请先平整地基' }
  next[key] = { x, r, t, ...coat }
  return { next, t }
}
