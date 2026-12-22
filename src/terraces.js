import { Color } from 'three'
import { Ink } from './ink.js'
import { AUTUMN, SNOW, bounds, hasRiver, grade, land, terrainMark, peakHeight } from './land.js'
import { valid, zAt } from './world.js'

// The widest main street extends to row 2.535. Leave a narrow grass
// verge on both sides, including when the river bends across a plot.
export function verge(r, v) {
  if (Math.abs(r) === 3 && Math.sign(r) * v < -0.3) return Math.sign(v) * (0.3 + 0.67 * (Math.abs(v) - 0.3))
  return v
}

export const paintedPeak = (x, r) => terrainMark(x, r) <= -2

// A surveyed mountain has no recorded terrace of its own. Let the
// neighbouring plots set its foot, up to the height of the crag. A peak
// painted by a player keeps its recorded base, including a zero base.
const surveyedPeak = (x, r) => land.geography && land.terrain?.[x + ',' + r] == null && paintedPeak(x, r)

function level(x, r) {
  if (!valid(x, r)) return 0
  return surveyedPeak(x, r) ? peakHeight(x, r) : grade(x, r)
}

// A rim can only fall away from the flat plot. Its lowest possible
// corner is shared by four tiles, so include both diagonal neighbours.
export function terraceFoot(x, r) {
  let h = grade(x, r)
  for (let i = -1; i <= 1 && h; i++) for (let j = -1; j <= 1 && h; j++) h = Math.min(h, level(x + i, r + j))
  return h
}

const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const mix = (a, b, t) => a + (b - a) * t
// Start supporting the flank where the crest begins to thin. The extra
// lift fades to zero with a flat tangent at both ends of the transition.
const shoulder = (t) => ease(t) * (1 + 3 * (1 - t) ** 3)

function neighbourhood(x, r, height) {
  return Array.from({ length: 9 }, (_, i) => height(x + (i % 3) - 1, r + Math.floor(i / 3) - 1))
}

// The centre stays level for houses and paths. At a shared side both
// tiles return the same lower grade, even where four different slopes meet.
export function terraceProfile(x, r) {
  const h = neighbourhood(x, r, level)
  const peaks = surveyedPeak(x, r) && neighbourhood(x, r, (u, v) => surveyedPeak(u, v) && valid(u, v))
  return (u, v) => {
    const i = Math.sign(u),
      j = 3 * Math.sign(v)
    const hx = Math.min(h[4], h[4 + i]),
      hz = Math.min(h[4], h[4 + j])
    const corner = Math.min(hx, hz, h[4 + i + j])
    const a = ease((Math.abs(u) - 0.3) * 5)
    const c = ease((Math.abs(v) - 0.3) * 5)
    if (peaks) {
      // Carry the exact adjoining rim into the mountain over half a lot.
      // The centre and shared ridge lines retain the original crest.
      const xSide = !peaks[4 + i],
        zSide = !peaks[4 + j]
      if (!xSide && !zSide) {
        if (peaks[4 + i + j]) return 0
        return corner * shoulder(1 - Math.hypot(1 - 2 * Math.abs(u), 1 - 2 * Math.abs(v)))
      }
      const xWeight = shoulder(2 * Math.abs(u)),
        zWeight = shoulder(2 * Math.abs(v))
      const xRim = mix(hx, corner, c),
        zRim = mix(hz, corner, a)
      if (!zSide) return xRim * xWeight
      if (!xSide) return zRim * zWeight
      // At an outside corner favour the nearest bank without introducing
      // a diagonal crease where the two approach heights differ.
      const wx = xWeight * (1 - zWeight),
        wz = zWeight * (1 - xWeight)
      return wx + wz ? ((xRim * wx + zRim * wz) * Math.max(xWeight, zWeight)) / (wx + wz) : corner
    }
    return mix(mix(h[4], hx, a), mix(hz, corner, a), c)
  }
}

// Average only the new terrain faces. Keeping the normal samples until
// build() lets adjoining plots share the wash without welding other meshes.
export class LandscapeInk extends Ink {
  edges = new Map()
  patches = []

  shapeNormals(g) {
    super.shapeNormals(g)
    const n = g.attributes.normal.array
    for (const { start, points } of this.patches) {
      let i = start
      for (const p of points) {
        p.x += n[i++]
        p.y += n[i++] * p.lift
        p.z += n[i++]
      }
    }
    for (const { start, points } of this.patches) {
      let i = start
      for (const p of points) {
        const k = p.pos[1] > 0 ? 1 / (Math.sqrt(p.x * p.x + p.y * p.y + p.z * p.z) || 1) : 0
        n[i++] = p.x * k
        n[i++] = k ? p.y * k : 1
        n[i++] = p.z * k
      }
    }
  }
}

// Quadratic B-splines give a continuous ridge and first derivative on
// shared edges. The mass of neighbouring high ground controls how far
// the mountain shoulders descend before the last half-plot of grass.
function crest(x, r) {
  const peaks = neighbourhood(x, r, (u, v) => (paintedPeak(u, v) && valid(u, v) ? peakHeight(u, v) : 0))
  const isolated = !peaks[1] && !peaks[3] && !peaks[5] && !peaks[7]
  const weight = (u, i) => (i ? 0.5 * (0.5 + i * u) ** 2 : 0.75 - u * u)
  return (u, v, fold) => {
    let mass = 0,
      height = 0,
      margin = 0.5
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const peak = peaks[4 + i + 3 * j]
        if (peak) {
          const w = weight(u, i) * weight(v, j)
          mass += w
          height += peak * w
        } else {
          const a = i ? 0.5 - i * u : 0,
            c = j ? 0.5 - j * v : 0
          margin = Math.min(margin, Math.sqrt(a * a + c * c))
        }
      }
    const cover = isolated ? 0.84 : 0.46 + 0.54 * ease((mass - 0.736) * 3.8)
    const t = 2 * margin
    return (height / mass) * cover * ease(t + fold * t * (1 - t) * 0.7)
  }
}

const bankTints = [
  '#aac588',
  '#8baf7f',
  '#b6cd8b',
  '#cede88',
  '#c2d28a',
  '#94b77b',
  '#d2d48e',
  '#eaf3f7',
  '#dec174',
  '#b5d084',
]
export function groundTint() {
  if (hasRiver()) return bankTints[land.kind]
  return land.kind === SNOW
    ? '#e5e5df'
    : land.kind === AUTUMN
      ? '#d7bd81'
      : land.kind === 3
        ? '#d5cd86'
        : '#b3bf8d'
}

function palette() {
  const [turf, rock, wood] =
    land.kind === SNOW
      ? ['#e5ebea', '#8b9dab', '#b6c6cb']
      : land.kind === AUTUMN
        ? ['#d8b57a', '#ae7459', '#ae8859']
        : land.kind === 3
          ? ['#cec488', '#ab9969', '#809361']
          : ['#aabc8a', '#778a7b', '#52806c']
  return {
    lowland: new Color(groundTint()),
    grass: new Color(turf),
    stone: new Color(rock),
    forest: new Color(wood),
  }
}

// Grid points on a common rim are generated just once. They share
// world-space position, pigment and the smoothed lighting normal.
const rim = [-0.5, -0.4, -0.3, 0, 0.3, 0.4, 0.5]
const summit = [-0.5, -0.4, -0.3, -0.15, 0, 0.15, 0.3, 0.4, 0.5]
export function terrace(b, x, r, ridge = false) {
  const sample = terraceProfile(x, r)

  const rise = ridge && crest(x, r)
  const axis = ridge ? summit : rim
  // Samples are multiples of 1/20 plot. Include both outer boundaries
  // so a southern corner can never alias the next column's northern rim.
  const stride = bounds.count * 20 + 1
  const { lowland, grass, stone, forest } = (b.terrainColors ??= palette())
  function vertex(u, v) {
    const px = x + u,
      row = r + verge(r, v)
    const shared = Math.abs(u) === 0.5 || Math.abs(v) === 0.5
    const key = Math.round(px * 20) * stride + Math.round((r + v) * 20)
    if (shared && b.edges.has(key)) return b.edges.get(key)
    const wave = Math.sin(px * 2.27 + row * 1.67)
    const fold = 0.53 * wave + 0.47 * Math.sin(px * 1.24 - row * 3.19)
    const base = sample(u, v)
    const vein = ridge ? Math.sin(px * 5.1 + row * 3 + 0.6 * wave) : 0
    const relief = ridge ? rise(u, v, fold) * (0.93 + 0.13 * fold + 0.052 * vein) : 0
    const col = lowland.clone().lerp(grass, ease((base + relief) * 1.6))
    if (relief > 0) {
      col.lerp(forest, ease(relief * 1.8))
      col.lerp(
        stone,
        ease(relief * 1.55) * (0.42 + 0.26 * fold + 0.22 * Math.sin(relief * 8 + 2 * row + px) + 0.09 * vein),
      )
      if (land.kind === SNOW) col.lerp(grass, ease(relief - 0.5))
    }
    col.multiplyScalar(0.98 + 0.05 * wave + 0.04 * fold + relief * 0.047 * vein)
    const point = {
      pos: [px, base + relief, zAt(px, row)],
      col,
      lift: relief ? 1.12 : 1.64,
      x: 0,
      y: 0,
      z: 0,
    }
    if (shared) b.edges.set(key, point)
    return point
  }
  const rows = axis.map(() => [])
  const point = (i, j) => (rows[i][j] ??= vertex(axis[i], axis[j]))
  const patch = { start: b.v.length, points: [] }
  b.patches.push(patch)
  const emit = (p) => {
    b.v.push(p.pos[0], p.pos[1], p.pos[2])
    b.c.push(p.col.r, p.col.g, p.col.b)
    patch.points.push(p)
  }
  const tri = (a, c, d) => {
    if (a === c || c === d || d === a) return
    emit(a)
    emit(c)
    emit(d)
  }
  const quad = (a, c, d, e) => {
    if (Math.abs(a.pos[1] - d.pos[1]) < Math.abs(c.pos[1] - e.pos[1])) {
      tri(a, c, d)
      tri(a, d, e)
    } else {
      tri(a, c, e)
      tri(c, d, e)
    }
  }
  if (ridge) {
    // The summit grid has extra samples. Collapse only the surplus rim
    // vertices where a raised mountain meets an adaptive terrace. This
    // avoids cracks along the non-linear banks on either side of a bend.
    function join(edge) {
      const center = edge(4)
      if (!center.pos[1]) return
      for (const direction of [-1, 1]) {
        const corner = edge(4 + 4 * direction)
        edge(4 + direction, center)
        if (corner.pos[1] === center.pos[1]) {
          edge(4 + 2 * direction, corner)
          edge(4 + 3 * direction, corner)
        }
      }
    }
    for (const s of [-1, 1]) {
      const i = 4 + 4 * s
      if (!paintedPeak(x + s, r)) join((j, p) => (p ? (rows[i][j] = p) : point(i, j)))
      if (!paintedPeak(x, r + s)) join((j, p) => (p ? (rows[j][i] = p) : point(j, i)))
    }
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) quad(point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j))
    return rows
  }
  // Split only the exposed slopes. A flat quadrant takes two triangles
  // and a one-way slope just three strips. The other quadrants meet the
  // same rim vertices even when one side spans two different heights.
  function quarter(i, j) {
    const at = (u, v) => point(i + u, j + v)
    const outside = [at(0, 0), at(0, 3), at(3, 3), at(3, 0)]
    const split = outside.map((p, k) => p.pos[1] !== outside[(k + 1) % 4].pos[1])
    const width = split[1] || split[3] ? 1 : 3
    const depth = split[0] || split[2] ? 1 : 3
    if (width === 3 || depth === 3) {
      for (let u = 0; u < 3; u += width)
        for (let v = 0; v < 3; v += depth)
          quad(at(u, v), at(u, v + depth), at(u + width, v + depth), at(u + width, v))
      return
    }
    const inside = [at(1, 1), at(1, 2), at(2, 2), at(2, 1)]
    quad(...inside)
    const side = [(t) => at(0, t), (t) => at(t, 3), (t) => at(3, 3 - t), (t) => at(3 - t, 0)]
    for (let k = 0; k < 4; k++) {
      const next = (k + 1) % 4
      if (!split[k]) quad(outside[k], outside[next], inside[next], inside[k])
      else {
        const a = side[k](1),
          c = side[k](2)
        tri(outside[k], a, inside[k])
        quad(a, c, inside[next], inside[k])
        tri(c, outside[next], inside[next])
      }
    }
  }
  for (let i = 0; i <= 3; i += 3) for (let j = 0; j <= 3; j += 3) quarter(i, j)
}
