import { lakeMargin } from './qiantang.js'
import { capitalRelief } from './geography.js'
import { cleanName } from './mapIdentity.js'
import { capitals } from './capitals.js'
// Only seed drives the land. citySeed and style describe the chosen plan.
// Saved plots, including subsequent edits, remain the source of truth.
export const biomes = [
  ['汴河街市', '青瓦商铺、绸肆和虹桥'],
  ['青山叠翠', '石台木楼、苍松和佛塔'],
  ['烟波水乡', '湖湾沙洲、白墙黛瓦、水榭和船埠'],
  ['稻香村落', '梯田、谷仓、茅舍和竹篱'],
  ['金阙京城', '御街、宫墙与文武百官的衙署'],
  ['云栈山城', '层岩、山寺与临崖吊脚楼'],
  ['千帆海港', '帆樯、船坞与滨海市舶司'],
  ['雪岭关城', '古柏、梅林与覆雪石岭'],
  ['丹枫溪谷', '丹崖、红枫与溪畔驿站'],
  ['莲洲湿地', '曲折水网、芦苇滩与荷塘'],
]
export const CAPITAL = 4,
  CLIFF = 5,
  PORT = 6,
  SNOW = 7,
  AUTUMN = 8,
  MARSH = 9
export const mountainous = () => [1, CLIFF, SNOW, AUTUMN].includes(land.kind)
export const raised = () => mountainous() || land.kind === 3 || !!land.geography || !!land.terrain
export let pools = []
export function naturalMark(x, r) {
  return land.geography ? capitalRelief(land.city, x, r, land.estuary, land.survey) : undefined
}
export function terrainMark(x, r) {
  return land.terrain?.[x + ',' + r] ?? naturalMark(x, r)
}
export const isPool = (x, r) => terrainMark(x, r) === -1
export const channels = (s) =>
  land.kind === MARSH
    ? [-(4 + Math.floor(hash(s, 12) * 2)), 4 + Math.floor(hash(s, 34) * 2)]
    : land.kind === 2 && land.seed && !land.city
      ? [inlet(s)]
      : []
export const sizes = [17, 25, 33, 50]
export function dimensions(size = 0) {
  // Even boards gain the extra column and row on the east and south.
  // Keep the decorative border symmetric around the world origin.
  const count = sizes[size],
    max = Math.floor(count / 2),
    min = max + 1 - count,
    side = max * 2 + 6.38
  return {
    count,
    min,
    max,
    center: (min + max) / 2,
    x: max,
    r: max,
    width: side,
    depth: side,
    scale: count > 33 ? (1.86 * side) / 38.38 : 1 + size * 0.43,
  }
}
export const inBounds = (x, r, grid = bounds) =>
  x >= grid.min && x <= grid.max && r >= grid.min && r <= grid.max
export let bounds = dimensions(),
  plots = []
export let land = { kind: 0, seed: 0 }
// Legacy saves predate the hydrology field and keep their original crossing.
export const waterside = (kind) => [2, PORT, MARSH].includes(kind)
export const hasRiver = (spec = land) => spec.hydro !== 'inland' || waterside(spec.kind)
export function cityName(spec = land) {
  return cleanName(spec.name) || regionName(spec)
}
export function regionName(spec = land) {
  return capitals[spec.city]?.name ?? (spec.kind === 0 && !hasRiver(spec) ? '中原坊市' : biomes[spec.kind][0])
}
export function chooseWater(kind, seed) {
  if (waterside(kind)) return 'river'
  const chance = [0.55, 0.31, 1, 0.31, 0.44, 0.36, 1, 0.29, 0.57, 1][kind]
  return (Math.imul(seed, 0x9e3779b1) >>> 0) / 4294967296 < chance ? 'river' : 'inland'
}
export let crossings = []
// The first row is reserved for structures over the water. Keep the
// central span and both bridge approaches clear even on a slanted bridge.
export const isPier = (x, r) =>
  hasRiver() &&
  Number.isInteger(x) &&
  Math.abs(r) === 1 &&
  Math.abs(x - crossings[0].x) > 1 &&
  !(land.city === 'linan' && land.size >= 2 && Math.abs(x + 13) <= 1) &&
  inBounds(x, r)
export const innerLot = (x, r) =>
  !hasRiver() && Math.abs(r) <= 1 && inBounds(x, r) && !crossings.some((c) => c.x === x)
function passes() {
  if (land.city && hasRiver())
    return [{ x: 0, slant: 0, rise: land.city === 'linan' ? 0.71 : land.city === 'kaifeng' ? 0.49 : 0.52 }]
  if (!hasRiver()) {
    const offset = land.kind === CAPITAL ? 0 : Math.floor(hash(13) * 5) - 2
    const list = [{ x: offset, slant: 0, rise: 0 }]
    for (const s of [-1, 1]) {
      for (let x = offset + s * (4 + Math.floor(hash(s) * 3)); inBounds(x, 0); x += s * 5)
        list.push({ x, slant: 0, rise: 0 })
    }
    return list
  }
  if (!land.hydro) return [{ x: 0, slant: 0.93, rise: 0.712 }]
  // Prefer a reach with two usable banks and room for an approach.
  // Keep the reach stable when expanding the outskirts of the map.
  const options = []
  for (let x = -5; x <= 5; x++) {
    if ([-1, 1].some((s) => channels(s).some((c) => Math.abs(c - x) < 2) || Math.abs(shore(x, s)) > 0.39))
      continue
    const slope = (bend(x + 0.65) - bend(x - 0.65)) / 1.3
    const curve = Math.abs(bend(x - 1) + bend(x + 1) - 2 * bend(x))
    options.push({
      x,
      slant: Math.max(-0.76, Math.min(0.76, slope * 1.55 + (hash(x, 16) - 0.5) * 0.66)),
      score:
        hash(x, 92) -
        Math.abs(shore(x, 1) - shore(x, -1)) * 0.63 -
        curve * 0.62 -
        Math.abs(x) * (land.kind === CAPITAL ? 0.16 : 0.021),
      rise: 0.633 + hash(x, 36) * 0.166,
    })
  }
  return [options.sort((a, b) => b.score - a.score)[0] ?? { x: 0, slant: 0, rise: 0.69 }]
}
export function configure(spec) {
  if (spec === land && plots.length) return
  const size = Number.isInteger(spec.size) && sizes[spec.size] ? spec.size : 0
  land = size === spec.size || spec.size === undefined ? spec : { ...spec, size }
  bounds = dimensions(size)
  crossings = passes()
  const cells = []
  if (!hasRiver())
    for (let x = bounds.min; x <= bounds.max; x++)
      for (let r = -1; r <= 1; r++) if (innerLot(x, r)) cells.push({ x, r })
  for (let x = bounds.min; x <= bounds.max; x++)
    for (const sign of [-1, 1]) {
      const end = extent(x, sign)
      for (let j = 3; j <= end; j++) cells.push({ x, r: sign * j })
    }
  pools = cells.filter(({ x, r }) => isPool(x, r))
  plots = pools.length ? cells.filter(({ x, r }) => !isPool(x, r)) : cells
}
export const hash = (x, r = 0) => {
  let n = Math.sin(134.721 * x + 57.132 * r + (land.seed % 79281) * 0.1471) * 46832.385
  return n - Math.floor(n)
}
export function bend(x) {
  if (land.geography && land.city === 'kaifeng') return 0.049 * x + 0.135 * Math.sin(0.38 * x)
  if (land.city === 'nanjing') return 1.08 * Math.sin(x * 0.32) + 0.255 * Math.sin(0.64 * x)
  if (land.city === 'henan') return 0.32 * Math.sin(x * 0.34)
  if (land.city) return 0
  if (!hasRiver())
    return land.kind === CAPITAL
      ? 0
      : (0.22 + 0.19 * hash(61)) * Math.sin(x * 0.47 + hash(68) * 6) +
          0.086 * Math.sin(x * 0.83 + hash(99) * 5)
  if (land.kind === SNOW) return 0.38 * Math.sin(x * 0.43 + hash(21) * 4)
  if (land.kind === AUTUMN) return 0.86 * Math.sin(x * 0.55 + hash(19) * 4) + 0.19 * Math.cos(x * 0.96)
  if (land.kind === MARSH) return 0.35 * Math.sin(x * 0.53 + hash(17) * 6)
  if (land.kind === CAPITAL)
    return land.wild ? (0.23 + 0.35 * hash(63)) * Math.sin(x * 0.32 + hash(48) * 6) : 0
  if (land.kind === PORT) return 0.18 * Math.sin(x * 0.6 + hash(8) * 5)
  if (!land.seed) return 0.6 * Math.sin(x * 0.56 + 0.3) - x * 0.068
  return (
    (0.42 + hash(3) * 0.36) * Math.sin(x * (0.37 + 0.28 * hash(2)) + hash(1) * 6) +
    (0.46 * hash(4) - 0.23) * Math.sin(x * 1.2)
  )
}
export function inlet(s) {
  return (hash(57) > 0.5 ? 1 : -1) * s * (4 + Math.floor(hash(s + 101) * 3))
}
export function shore(x, s) {
  // The lake opens westward. Use this same curve for streets, quays,
  // water, hit testing and the two banks of the navigable channel.
  if (land.city === 'linan') return s * lakeMargin(x, bounds.count)
  if (land.city) return 0
  if (!hasRiver()) return 0
  if (land.kind === MARSH)
    return (
      s *
      Math.min(1.52, Math.max(0, (Math.abs(x) - 1.8) * 0.4)) *
      (0.75 + 0.25 * Math.cos(x * 0.66 + hash(4, s) * 6))
    )
  if (land.kind === PORT) return s * Math.min(1.14, Math.max(0, (Math.abs(x) - 2) * 0.25))
  if (land.hydro === 'river' && land.kind !== 2) {
    const swell = 0.5 + 0.5 * Math.sin(0.38 * x + hash(72, s) * 6.28)
    return (
      s *
      ((land.kind === CAPITAL ? 0.24 : 0.56) * swell * swell +
        0.046 * Math.sin(0.73 * x + hash(14, s) * 6.28))
    )
  }
  if (land.kind !== 2 || !land.seed) return 0
  return s * Math.max(0, 1.36 - Math.abs(x + inlet(s)) * 0.356)
}
export function extent(x, s) {
  if (!inBounds(x, 0)) return 0
  const depth = s < 0 ? -bounds.min : bounds.max
  const margin = Math.min(x - bounds.min, bounds.max - x)
  if (land.city === 'linan') return depth - Math.ceil(Math.abs(shore(x, s))) - (margin === 0 ? 1 : 0)
  if (land.city === 'nanjing') {
    const u = Math.abs(x)
    if (land.geography) {
      // Leave a rim of land north of Xuanwu and carry Zhongshan
      // beyond the palace wall. The western bank recedes more sharply.
      if (s < 0) return depth - (x < 0 ? Math.max(0, u - 8) : Math.max(0, Math.ceil((u - 11) * 0.78)))
      return depth - Math.max(0, u - 10) - Math.max(0, Math.round((-x - 5) * 0.36))
    }
    return Math.max(
      5,
      depth -
        Math.max(0, u - 8) -
        (s < 0 ? Math.round(1 + Math.cos(x * 0.57)) : Math.max(0, Math.floor((-x - 4) * 0.4))),
    )
  }
  if (land.city || land.kind === CAPITAL) return depth
  let n = depth - Math.max(0, 2 - margin)
  if (land.kind === MARSH && Math.abs(x) > 2) {
    if (channels(s).includes(x)) return 0
    return Math.max(3, n - Math.floor((0.5 + 0.5 * Math.sin(x * 0.9 + s * hash(2) * 7)) * depth * 0.53))
  }
  if ((land.kind === SNOW || land.kind === AUTUMN) && Math.abs(x) > 2) {
    const width = land.kind === SNOW ? 1.42 : 2
    return Math.max(4, n - Math.floor((1 + Math.sin(x * 0.517 + s * hash(12) * 5)) * width))
  }
  if (land.kind === CLIFF && Math.abs(x) > 2) {
    const scallop = Math.floor(1.24 + 1.15 * Math.cos(x * 0.69 + s * hash(6) * 7))
    return Math.max(4, n - scallop)
  }
  if (land.kind === PORT && Math.abs(x) > 2) {
    const inlet = Math.max(0, Math.floor(2.47 - Math.abs(x - s * (4 + Math.floor(hash(7) * 3)))))
    return Math.max(3, n - inlet - (hash(x, s) > 0.86 ? 1 : 0))
  }
  if (!land.seed || Math.abs(x) <= 2) return n
  const dir = hash(57) > 0.5 ? 1 : -1
  if (land.kind === 2) {
    const channel = inlet(s)
    if (channel === x) return 0
    const d = Math.abs(x + channel)
    if (d < 3) n -= d < 1.5 ? 3 : 2
    if (Math.abs(x - channel) === 1) n--
  }
  if (land.kind === 1 && s > 0 && Math.abs(x - 5 * dir) < 2) n--
  if (land.kind === 3 && s < 0 && Math.abs(x + 4 * dir) < 2) n--
  return Math.max(3, n - (hash(x, 43 * s) > 0.79 ? 1 : 0))
}
export function grade(x, r) {
  const mark = terrainMark(x, r)
  if (mark <= -2) return (land.ridgeBase?.[x + ',' + r] ?? 0) / 8
  if (mark != null) return Math.max(0, mark) / 8
  // Flatten the outer shoulders gradually. A linear extension of the old
  // slopes would rise above the cloud layer and the terrain brush's limit.
  const distance = Math.abs(r)
  const n = distance <= 16 ? distance : 16 + 3.4 * (1 - Math.exp(-(distance - 16) / 3.4))
  if (n <= 3) return 0
  if (land.kind === SNOW) {
    const slope = (r < 0 ? 0.29 : 0.086) * (n - 3)
    return Math.round((slope + (Math.abs(x) < 2 ? 0 : 0.17 * (1 + Math.cos(x * 0.82 + hash(3) * 4)))) * 8) / 8
  }
  if (land.kind === AUTUMN) {
    const fold = Math.abs(x) < 2 ? 0 : 0.22 * Math.cos(x * 0.55 + hash(9) * 4)
    return Math.max(0, Math.round(((n - 3) * (r < 0 ? 0.22 : 0.125) + fold) * 4)) * 0.25
  }
  if (land.kind === CLIFF) {
    const step = n - 3
    const ridge =
      Math.abs(x) < 2 ? 0 : Math.round(0.72 * Math.sin(x * 0.62 + hash(17) * 5) + 0.45 * Math.cos(x * 0.3))
    return Math.max(0, Math.round(step * (r < 0 ? 1.48 : 0.62) + ridge)) * 0.234
  }
  if (!land.seed) return 0
  if (land.kind === 1) {
    const slope = 0.18 + hash(60) * 0.135
    const step = slope * (r < 0 ? 1.16 : 0.46) * (0.97 + 0.31 * Math.sin(x * 0.67 + hash(11) * 5))
    // Keep the old contour through row 16, then ease each spur towards
    // the highest base that the ridge brush and the save format accept.
    const headroom = Math.max(0.001, 6 - 13 * step)
    const rise = n <= 16 ? (n - 3) * step : 6 - headroom * Math.exp((-(n - 16) * step) / headroom)
    return Math.min(60, Math.round(rise * 10)) * 0.1
  }
  if (land.kind === 3) return Math.max(0, n - 4) * (r > 0 ? 0.096 : 0.144)
  return 0
}
// A three-lot court can bridge at most two raises with its stone plinth.
export function levelCourt(x, r) {
  const heights = [grade(x - 1, r), grade(x, r), grade(x + 1, r)]
  return Math.max(...heights) - Math.min(...heights) <= 0.5 + 1e-6
}
export function vernacular(p) {
  if (land.kind === MARSH) return Math.abs(p.r) === 3 ? 'pier' : 'lake'
  if (land.kind === SNOW) return 'snow'
  if (land.kind === AUTUMN) return 'valley'
  if (land.kind === CLIFF) return 'mountain'
  if (land.kind === PORT) return Math.abs(p.r) === 3 ? 'pier' : 'port'
  if (land.kind === 1 && grade(p.x, p.r) > 0.12) return 'mountain'
  if (land.kind === 2) return Math.abs(p.r) === 3 ? 'pier' : 'lake'
  if (land.kind === 3) return 'farm'
  return 'capital'
}
export function fieldParcel(x, r) {
  // Rice follows a terrace in long strips, with occasional uncultivated
  // margins. Adjacent paddies share the same decision, even after edits.
  const band = Math.floor((Math.abs(r) - 4) / 3) * Math.sign(r)
  const parcel = Math.floor((x + 2 * hash(band, 25)) / 4)
  return [parcel, band]
}
export function field(x, r) {
  if (land.kind !== 3 || Math.abs(r) <= 3) return false
  if ((land.size ?? 0) < 3) return hash(x, r) < 0.49
  const [parcel, band] = fieldParcel(x, r)
  return hash(parcel + 43, band + 17) < 0.34 && hash(x, r) < 0.93
}
export function peak(x, r) {
  const mark = terrainMark(x, r)
  if (mark != null) return mark <= -2
  if (land.city === 'nanjing') return !land.geography && r < 0 && (x >= 9 || x <= -11) && -r === extent(x, -1)
  if (land.city === 'linan') return r > 0 && x >= -3 && x <= 3 && r === extent(x, 1)
  if (land.kind === SNOW || land.kind === AUTUMN)
    return (
      Math.abs(x) >= 3 && r < 0 && Math.abs(r) === extent(x, -1) && (land.kind === SNOW || hash(x, 6) > 0.44)
    )
  if (land.kind === CLIFF)
    return Math.abs(x) >= 3 && Math.abs(r) === extent(x, Math.sign(r)) && (r < 0 || hash(x, 77) > 0.86)
  return (
    land.kind === 1 &&
    Math.abs(x) >= 3 &&
    Math.abs(r) === extent(x, Math.sign(r)) &&
    (r < 0 || hash(x, 88) > 0.67)
  )
}

// Correlated crests and saddles along each bank, with shorter foothills
// on the near bank. Use the world coordinate so expanding a map keeps
// the existing skyline profile when the shoreline recedes.
export const ridgeStep = (x, r) => 0.53 + 0.18 * hash(x, r)
export function peakHeight(x, r) {
  const mark = terrainMark(x, r)
  if (mark <= -2) return (-mark - 1) * ridgeStep(x, r)
  if (!peak(x, r)) return 0
  const side = Math.sign(r),
    kind = land.kind,
    n = Math.abs(x)
  const phase = Math.sign(x) * 13 + side * 7 + kind * 17
  const wave = Math.cos(n * (1.025 + 0.248 * hash(phase, 84)) + hash(phase, 79) * Math.PI * 2)
  const crest = (0.5 + 0.5 * wave) ** 1.32
  const spur = hash(x, side * 48)
  const limit = kind === SNOW ? 4.52 : kind === CLIFF ? 4.05 : kind === AUTUMN ? 3.48 : 3.22
  return (side < 0 ? 1 : 0.48) * (0.39 + (limit - 0.39) * (0.72 * crest + 0.28 * spur))
}

configure(land)
