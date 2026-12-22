import { grade, hash, land } from './land.js'

// Zero-based days of a 365-day garden year. Winter straddles 1 January.
const months = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]
export const quarters = {
  spring: [59, 92, 86],
  summer: [151, 92, 196],
  autumn: [243, 91, 280],
  winter: [334, 90, 35],
}
// Seeking an integer date via the season timer can land a few ulps
// before midnight. Keep fractional days for animation, round only for UI
// and the once-per-day simulation events.
export function dayIndex(day) {
  return Math.floor(day + 1e-8) % 365
}
export function dateLabel(day) {
  const d = dayIndex(day)
  let m = 11
  while (m > 0 && months[m] > d) m--
  return m + 1 + '月' + (d - months[m] + 1) + '日'
}
export function yearDay(season, progress) {
  const [first, length] = quarters[season]
  return (first + progress * length) % 365
}
export function seasonPosition(season, day = quarters[season][2]) {
  const [first, length, typical] = quarters[season]
  const elapsed = (day - first + 365) % 365
  return (
    (Number.isFinite(day) && day >= 0 && day < 365 && elapsed >= 0 && elapsed < length
      ? elapsed
      : (typical - first + 365) % 365) / length
  )
}

// Central flowering date, half-width including budding and senescence,
// and spread within a planting. Values are game parameters, not forecasts.
export const flowers = {
  plum: [51, 19, 5],
  camellia: [58, 44, 18],
  narcissus: [26, 26, 8],
  peach: [85, 13, 3],
  willow: [83, 17, 5],
  crabapple: [94, 14, 4],
  peony: [106, 13, 4],
  wisteria: [113, 15, 4],
  elm: [196, 23, 7],
  lotus: [199, 40, 17],
  banana: [209, 40, 9],
  reeds: [273, 51, 18],
  osmanthus: [277, 14, 4],
  chrysanthemum: [301, 24, 9],
  hedge: [322, 46, 16],
  loquat: [336, 34, 11],
}
// Individual and local heat differences are stable across saving, zoom,
// re-lighting and city expansion. Cool sites flower later in spring.
export function plantWindow(t, x, r) {
  const [peak, half, spread] = t === 'meadow' ? [148, 79, 45] : flowers[t]
  const delay = [0, 3, -3, -1, 1, 4, -5, 14, 4, -2][land.kind] + Math.min(12, grade(x, r) * 5)
  const local = delay * (peak > 240 && peak < 325 ? -0.55 : 1)
  const offset = (hash(113 * x + 7.1, 37 * r + peak) - 0.5) * Math.min(15, half * 0.76)
  return { peak: peak + local + offset, half: half * (0.86 + 0.25 * hash(x + peak, r - 131)), spread }
}
const difference = (day, peak) => ((day - peak + 547.5) % 365) - 182.5
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
export function opening(day, peak, half) {
  const t = difference(day, peak) / half
  return ease((1 - Math.abs(t)) / (t < 0 ? 0.74 : 0.56))
}
// Read the actual flower heads, including both stems of double plantings.
export function flowerStage(garden, day) {
  if (!garden) return ''
  let count = 0,
    open = 0,
    early = 0,
    late = 0,
    fruit = 0
  for (const s of garden.parts) {
    if (s.part === 'fruit') fruit = Math.max(fruit, opening(day, s.peak, s.half))
    if (s.part !== 'bloom') continue
    count++
    const a = opening(day, s.peak, s.half)
    open += a
    if (difference(day, s.peak) < 0) early += a
    else late += a
  }
  if (fruit > 0.12) return '挂果'
  if (!count) return ''
  if (open < 0.01 * count) return '花期外'
  if (garden.parts[0].t === 'reeds') return early > late ? '抽穗' : '扬穗'
  if (open / count >= 0.6) return '盛花'
  if (early < late) return '花谢'
  return open / count < 0.17 ? '含苞' : '初开'
}

// Record only changing vertex ranges. Their anchors undergo the same
// transforms as the branch, including leaning trunks and curved shores.
export function seasonal(b, t, base, draw, part = 'bloom') {
  const first = b.v.length,
    line = b.l.length
  draw()
  const anchor = b.point(...base)
  const [u, , v] = b.origin
  const x = b.site?.x ?? anchor[0],
    r = b.site?.r ?? anchor[2]
  const sub = b.site ? Math.sin(u * 17 + v * 5) : 0
  // A clump has a common local season and individual offsets for each stem.
  const win = plantWindow(t, x, r)
  win.peak += sub * 2.8
  const seed = hash(anchor[0] * 61 + x, anchor[1] * 33 + anchor[2] * 11 + r) - 0.5
  let peak = win.peak + seed * 2 * win.spread,
    half = win.half
  if (part === 'leaves') {
    // Expand after flowering, retain a crown through late autumn.
    const start = win.peak + win.half * 0.09 + seed * 6,
      end = 318 + seed * 16
    peak = (start + end) / 2
    half = (end - start) / 2
  } else if (part === 'fruit') {
    peak = win.peak - 188 + seed * 9
    half = 25
  } else if (part === 'fallen') {
    peak = win.peak + win.half * 0.75 + seed * 4
    half = 8
  }
  ;(b.blooms ??= []).push({ first, end: b.v.length, line, last: b.l.length, anchor, t, part, peak, half })
}
export function bindBlooms(group, parts) {
  const buffers = group.children.map((child) => {
    const g = child.geometry
    // The full-size crown bounds all stages, even if the tree starts bare.
    g.computeBoundingSphere()
    return g.getAttribute('position')
  })
  for (const s of parts) {
    s.face = buffers[0].array.slice(s.first, s.end)
    if (s.last > s.line) s.ink = buffers[1].array.slice(s.line, s.last)
  }
  group.userData.garden = { parts, buffers }
}
function pose(attr, first, rest, anchor, scale, fold) {
  const p = attr.array
  const [x, y, z] = anchor
  for (let i = 0; i < rest.length; i += 3) {
    const dx = rest[i] - x,
      dy = rest[i + 1] - y,
      dz = rest[i + 2] - z
    p[first + i] = x + dx * scale
    p[first + i + 1] = y + dy * scale + (fold ? fold * Math.sqrt(dx * dx + dz * dz) : 0)
    p[first + i + 2] = z + dz * scale
  }
  // A plant may have hundreds of small flowers. Merge the dirty span, including
  // changes still waiting for upload while the object is outside the camera.
  const pending = attr.updateRanges[0]
  if (pending) {
    const end = Math.max(pending.start + pending.count, first + rest.length)
    pending.start = Math.min(pending.start, first)
    pending.count = end - pending.start
  } else attr.addUpdateRange(first, rest.length)
}
export function advanceFlowers(o, day, transition = null, blend = 1) {
  const garden = o?.userData.garden
  if (!garden) return 0
  const { parts, buffers } = garden
  if (!transition && !garden.transition && garden.day != null && Math.abs(day - garden.day) < 0.06)
    return garden.petals
  const start = transition && garden.transition !== transition
  garden.transition = transition
  garden.day = day
  let petals = 0,
    dirty = false,
    ink = false
  for (const s of parts) {
    const delta = difference(day, s.peak)
    const leaf = s.part === 'leaves'
    if (!transition && s.scale === 0 && Math.abs(delta) >= s.half) continue
    const amount = leaf
      ? ease((s.half - Math.abs(delta)) / (delta < 0 ? 17 : 26))
      : opening(day, s.peak, s.half)
    const fold =
      s.part === 'bloom' && !['reeds', 'wisteria', 'banana', 'willow'].includes(s.t)
        ? amount * (1 - amount) * (delta < 0 ? 1.85 : -0.9)
        : 0
    if (start) {
      s.source = s.scale ?? amount
      s.curl = s.fold ?? fold
    }
    const k = transition ? s.source + (amount - s.source) * blend : amount
    const bend = transition ? s.curl + (fold - s.curl) * blend : fold
    if (s.part === 'bloom' && ['peach', 'plum', 'crabapple'].includes(s.t)) petals = Math.max(petals, k)
    if (k === s.scale && bend === s.fold) continue
    s.scale = k
    s.fold = bend
    dirty = true
    pose(buffers[0], s.first, s.face, s.anchor, k, bend)
    if (s.ink) {
      ink = true
      pose(buffers[1], s.line, s.ink, s.anchor, k, bend)
    }
  }
  if (dirty) buffers[0].needsUpdate = true
  if (ink) buffers[1].needsUpdate = true
  garden.petals = petals
  return petals
}
