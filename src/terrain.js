import { cutEstuary, shoreToe, tidalReach, waterLevel } from './tidalReach.js'
import { inEstuary, openEstuary } from './qiantang.js'
import { pierGoods } from './cargoHouse.js'
import { dykeDeck, dykeX } from './causeway.js'
import { willow } from './groves.js'
import { capitalBridge, deckPanel } from './songBridges.js'
import { seasonal } from './phenology.js'
import { paddy } from './paddy.js'
import { moat, outskirts, shoal, shrub, plinth } from './fringe.js'
import { mountain } from './relief.js'
import { LandscapeInk, groundTint, paintedPeak, terrace, terraceProfile, verge } from './terraces.js'
import { blossom } from './botany.js'
import * as T from 'three'
import { Ink, TAU } from './ink.js'
import { random, river, zAt, plots } from './world.js'
import { lantern, roof } from './craft.js'
import {
  land,
  hasRiver,
  isPier,
  crossings,
  extent,
  grade,
  peakHeight,
  pools,
  naturalMark,
  field,
  fieldParcel,
  hash,
  channels,
  shore,
  bounds,
  CAPITAL,
  CLIFF,
  PORT,
  SNOW,
  AUTUMN,
  MARSH,
} from './land.js'
import { valid, occupant, footprint } from './world.js'
const waterTints = [
  '#8bc6e2',
  '#83bbcb',
  '#79c3de',
  '#95c9bc',
  '#80bdcc',
  '#73bdb8',
  '#78bada',
  '#83b6ca',
  '#66b4b4',
  '#77c1ae',
]
const plank = '#c08c53',
  wood = '#854527'
// The landing at either end is level with the public street. Only the span
// between the edges of the streets has parapets and an arched walking deck.
export const deckT = (t) => 0.1 + 0.8 * t
export function bridgeHalfWidth(t = 0.5) {
  if (land.city === 'kaifeng') return 0.75
  if (land.city === 'henan') return 0.616
  // Old maps have a steeper diagonal. Tuck in the two ends so the posts
  // stay inside the three reserved cells, clear of neighbouring piers.
  const inset = Math.max(0, Math.abs(crossings[0]?.slant ?? 0) - 0.86)
  return 0.588 - inset * Math.min(1, Math.abs(t - 0.5) / 0.4) ** 4
}
export function bridgePoint(t, side = 0, pass = crossings[0]) {
  const u = Math.min(1, Math.max(0, (t - 0.1) / 0.8))
  // Long nearly level middle span on the supported beam bridges.
  const ramp = Math.min(1, Math.min(u, 1 - u) * 3)
  const k = land.city === 'kaifeng' || land.city === 'henan' ? ramp * (2 - ramp) : Math.sin(Math.PI * u)
  const x = pass.x + pass.slant * (1 - u * 2) + side
  const z =
    t < 0.1
      ? zAt(x, -2.1 + 4.2 * t)
      : t > 0.9
        ? zAt(x, 2.1 + 4.2 * (t - 1))
        : zAt(x, -1.68) * (1 - u) + zAt(x, 1.68) * u
  return [x, 0.021 + pass.rise * k, z]
}
export function spanPosition(x, z) {
  const a = zAt(x, -1.68),
    b = zAt(x, 1.68)
  return z < a ? 0.1 + (z - a) / 4.2 : z > b ? 0.9 + (z - b) / 4.2 : deckT((z - a) / (b - a))
}
function hongqiao(b) {
  const n = 32,
    imperial =
      land.kind === CAPITAL ||
      land.kind === SNOW ||
      (land.hydro && ![5, 6, 9].includes(land.kind) && hash(48, 9) > 0.54)
  const post = imperial ? '#ded3b4' : wood
  const sample = (i, side, h = 0) => {
    const [x, y, z] = bridgePoint(deckT(i / n), side)
    return [x, y + h, z]
  }
  if (land.city === 'kaifeng' || land.city === 'henan')
    return capitalBridge(b, land.city === 'kaifeng', sample, bridgeHalfWidth())
  // Lay out the entire arch from the same half-width pattern. Expand
  // lateral offsets only, keeping the arch, plank depth and rail heights.
  const p = (i, side, h) => sample(i, (side / 0.49) * bridgeHalfWidth(deckT(i / n)), h)
  const lamps = Math.abs(crossings[0].slant) > 0.86 ? [4, 28] : [2, 30]
  // Stone footings tie each landing into its own bank.
  for (const start of [0, 32]) {
    const dir = start ? -1 : 1
    for (let k = 0; k < 6; k++) {
      const left = -0.51 + k * 0.17,
        right = left + 0.168
      const stone = k % 2 ? '#aa9f84' : '#c2b99e'
      const A = p(start, left),
        B = p(start, right),
        C = p(start + dir * 1.4, right, -0.034),
        D = p(start + dir * 1.4, left, -0.034)
      b.quad(A, B, C, D, stone)
      for (const [u, v] of [
        [A, D],
        [D, C],
        [C, B],
      ])
        b.quad(u, v, [v[0], -0.17, v[2]], [u[0], -0.17, u[2]], stone, 0.85)
    }
  }
  // Continuous soffit, joined beams, pier caps and inset railing panels.
  for (let i = 0; i < n; i++) {
    b.quad(
      p(i, -0.49, -0.13),
      p(i + 1, -0.49, -0.13),
      p(i + 1, 0.49, -0.13),
      p(i, 0.49, -0.13),
      imperial ? '#b7a68d' : '#78442d',
    )
    if (i % 2 === 0) {
      const tip = i === 0 ? 0.495 : 0.56
      b.beam(p(i, -tip, -0.108), p(i, tip, -0.108), 0.032, imperial ? '#c6b297' : wood, 0.032, 6)
    }
    if (!imperial && i % 4 === 0)
      for (const u of [-0.26, 0, 0.26])
        b.beam(p(i, u, -0.145), p(i + 4, u, -0.145), 0.038, imperial ? '#b6a58c' : wood, 0.038, 5)
    for (const side of [-1, 1]) {
      const face = (j, h) => p(j, side * 0.507, h)
      const shade = imperial ? '#cbbb9a' : '#954722'
      b.beam(
        p(i, side * 0.411, 0.015),
        p(i + 1, side * 0.411, 0.015),
        0.012,
        imperial ? '#bb9761' : '#9a5938',
        0.012,
        5,
      )
      if (imperial) {
        const a = i + 0.028,
          e = i + 0.97
        b.quad(
          face(a, -0.016),
          face(e, -0.016),
          face(e, -0.182),
          face(a, -0.182),
          i % 3 ? '#d2c1a2' : '#e1cdad',
        )
        b.line(face(a, -0.179), face(e, -0.179), '#9c8868')
        const vault = (j) => -0.18 - 0.25 * Math.pow((2 * j) / n - 1, 4)
        b.quad(
          face(a, -0.18),
          face(e, -0.18),
          face(e, vault(e)),
          face(a, vault(a)),
          i % 2 ? '#9b9282' : '#ada496',
        )
        b.line(face(a, vault(a)), face(e, vault(e)), '#706b5b')
      } else {
        b.beam(face(i, -0.106), face(i + 1, -0.106), 0.022, '#70402b', 0.022, 5)
        if (i % 2 === 0) b.ball(...face(i, -0.106), 0.026, 0.026, 0.026, '#deb055')
      }
      if (i % 2 === 0) {
        b.beam(face(i, 0.015), face(i + 2, 0.015), 0.016, shade, 0.016, 4)
        b.beam(face(i, 0.219), face(i + 2, 0.219), 0.012, imperial ? '#f8eac3' : '#d18a44', 0.012, 4)
        for (const j of [0.52, 1.48]) b.beam(face(i + j, 0.018), face(i + j, 0.201), 0.009, shade, 0.009, 4)
        const medallion = [
          face(i + 0.55, 0.153),
          face(i + 1, 0.205),
          face(i + 1.45, 0.153),
          face(i + 1, 0.101),
        ]
        for (let k = 0; k < 4; k++)
          b.beam(medallion[k], medallion[(k + 1) % 4], 0.008, imperial ? '#a69269' : '#d58c4d', 0.008, 4)
        if (!imperial) b.ball(...face(i, 0.245), 0.026, 0.028, 0.026, '#dcad57')
      }
    }
  }
  for (const s of [-1, 1]) {
    b.beam(p(n, s * 0.49, -0.1), p(n, s * 0.49, 0.25), 0.033, post, 0.031, 6)
    b.ball(...p(n, s * 0.49, 0.268), 0.042, 0.043, 0.042, imperial ? '#fff0c3' : '#d4a052')
    for (const i of lamps) {
      b.beam(p(i, s * 0.49, 0.66), p(i, s * 0.49, 0.735), 0.078, '#456863', 0.015, 6)
      b.ball(...p(i, s * 0.49, 0.744), 0.019, 0.025, 0.019, '#edbd52')
    }
  }
  // Follow the bend across the width too. Inlets, ports and marshes
  // have sharper changes of shoreline right at the bridge landings.
  const strips = !land.city && [2, PORT, MARSH].includes(land.kind) ? 12 : 4
  for (let i = 0; i < n; i++) {
    const board = imperial ? (i % 2 ? '#dcd8bc' : '#efe7ce') : i % 2 ? '#deb57e' : '#e6bc86'
    for (let j = 0; j < strips; j++) {
      const left = 0.49 * ((2 * j) / strips - 1),
        right = 0.49 * ((2 * (j + 1)) / strips - 1)
      const a = p(i, left),
        f = p(i, right)
      deckPanel(b, a, f, p(i + 1, right), p(i + 1, left), board, imperial ? '#afa591' : '#9e643e')
    }
    for (const s of [-1, 1]) {
      if (imperial)
        b.quad(
          p(i + 0.07, s * 0.397, 0.005),
          p(i + 0.5, s * 0.371, 0.005),
          p(i + 0.93, s * 0.397, 0.005),
          p(i + 0.5, s * 0.425, 0.005),
          '#738c84',
        )
      else {
        const grain = i + 0.5 + 0.21 * Math.sin(i * 7.1 + s)
        b.tri(
          p(grain, s * 0.04, 0.002),
          p(grain + 0.07, s * 0.14, 0.002),
          p(grain, s * 0.3, 0.002),
          '#c89567',
        )
        b.ball(...p(i + 0.51, s * 0.367, 0.004), 0.012, 0.005, 0.012, '#76503d')
      }
    }
    for (let side of [-0.49, 0.49]) {
      let pt = (j, h) => p(j, side, h)
      b.quad(pt(i, 0), pt(i + 1, 0), pt(i + 1, -0.13), pt(i, -0.13), post)
      b.line(pt(i, 0), pt(i + 1, 0))
      b.line(pt(i, -0.13), pt(i + 1, -0.13))
      if (i % 2 === 0) {
        b.beam(pt(i, -0.06), pt(i + 2, -0.06), 0.048, plank)
        b.beam(pt(i, 0.012), pt(i, 0.241), imperial ? 0.037 : 0.021, post)
        if (imperial) b.ball(...pt(i, 0.265), 0.048, 0.054, 0.048, '#fff0c3')
        for (let h of [0.096, 0.202])
          b.beam(pt(i, h), pt(i + 2, h), imperial ? 0.028 : 0.018, imperial ? '#fff6df' : '#a6502b')
      }
      if (i % 4 === 0) {
        b.beam(pt(i, -0.164), pt(i + 4, -0.164), 0.044, wood)
        b.beam(pt(i, 0), pt(i + 4, -0.166), 0.025, plank)
        b.beam(pt(i, -0.166), pt(i + 4, 0), 0.022, plank)
      }
    }
  }
  if (land.kind === CLIFF) {
    for (const i of [8, 16, 24]) {
      const [x, h, z] = p(i, 0)
      const a = p(i - 3, 0),
        d = p(i + 3, 0)
      const yaw = Math.atan2(d[0] - a[0], d[2] - a[2])
      const stride = Math.hypot(d[0] - a[0], d[2] - a[2]) / 6
      // The roof is rigid, but the rail may skew beneath it. Project each
      // pair of posts onto its own edge so neither intrudes into the lane.
      for (const side of [-0.45, 0.45]) {
        const [u, , v] = p(i, side)
        const shift = (u - x) * Math.sin(yaw) + (v - z) * Math.cos(yaw)
        for (const dist of [-0.36, 0.36]) {
          const foot = p(i + (dist - shift) / stride, side, -0.1)
          b.beam(foot, [foot[0], h + 0.78, foot[2]], 0.035, '#993b27', 0.035, 4)
        }
      }
      b.at(x, h, z, yaw, 1, () => {
        const w = bridgeHalfWidth(deckT(i / n))
        roof(b, 0.734, 2 * (w + 0.15), 1.21, 0.318, 0.52, '#486870')
        if (i === 16) roof(b, 0.957, 2 * (w - 0.1), 0.8, 0.23, 0.45, '#598277')
        for (const s of [-1, 1]) lantern(b, s * (w + 0.055), 0.702, 0, 0.9)
      })
    }
  }
  for (let s of [-1, 1])
    for (const i of lamps) {
      b.beam(p(i, s * 0.49, -0.17), p(i, s * 0.49, 0.658), 0.028, wood)
      b.beam(p(i, s * 0.45, 0.601), p(i, s * 0.665, 0.601), 0.016, wood)
      lantern(b, ...p(i, s * 0.62, 0.583), 1.24)
    }
}
// Carry the paving along the curved bank in the same strip as the footpath.
function quay(b, start, end, i, light) {
  // An edge runs across the path. North-south streets vary in X, while
  // riverside streets can vary in both X and Z. Interpolate the whole edge.
  const pt = ([a, b], v, h = 0) => [a[0] + (b[0] - a[0]) * v, a[1] + h, a[2] + (b[2] - a[2]) * v]
  const band = (lo, hi, c, k = 1, h = 0) =>
    b.quad(pt(start, lo, h), pt(end, lo, h), pt(end, hi, h), pt(start, hi, h), c, k)
  // Narrow tinted mortar takes the same light as the stones at dusk.
  const joint = (lo, hi, c) => {
    const strip = (v) => {
      const last = pt(end, v, 0.0012)
      return pt(start, v, 0.0012).map((a, i) => a + 0.035 * (last[i] - a))
    }
    b.quad(pt(start, lo, 0.0012), strip(lo), strip(hi), pt(start, hi, 0.0012), c)
  }
  if (land.kind === 3) {
    band(0, 1, '#f3cd91', light)
    for (const u of [0.28, 0.7]) {
      const a = u + 0.012 * Math.sin(i * 0.52),
        d = u + 0.012 * Math.sin((i + 1) * 0.52)
      b.quad(
        pt(start, a, 0.001),
        pt(end, d, 0.001),
        pt(end, d + 0.026, 0.001),
        pt(start, a + 0.026, 0.001),
        '#ca965d',
        light,
      )
      if (i % 4 === 2) joint(u + 0.05, u + 0.097, '#bd905b')
    }
    return
  }
  if (land.kind === MARSH || land.kind === PORT) {
    band(0, 1, i % 2 ? '#d9a46b' : '#dcad78', light)
    joint(0, 1, '#996a43')
    for (const k of [0.075, 0.925]) {
      band(k, k + 0.009, '#a9794d', 1, 0.001)
      if (i % 2) joint(k - 0.014, k + 0.014, '#805532')
    }
    b.quad(
      pt(start, 0.29, 0.001),
      pt(end, 0.33, 0.001),
      pt(end, 0.335, 0.001),
      pt(start, 0.296, 0.001),
      '#c9925d',
    )
    return
  }
  const c =
    land.kind === SNOW
      ? '#d0ccbf'
      : land.kind === CAPITAL
        ? '#e7d3ae'
        : land.kind === AUTUMN
          ? '#ecc48c'
          : [1, 2, CLIFF].includes(land.kind)
            ? '#cdcab4'
            : '#f0d6a3'
  const seam = land.kind === SNOW ? '#a9a89f' : '#bc9e77'
  for (let j = 0; j < 3; j++) {
    const lo = 0.07 + j * 0.286,
      hi = lo + 0.286
    band(lo, hi, c, light * (0.93 + 0.093 * hash(Math.floor((i + (j % 2)) / 2), j + 9)))
    if ((i + j) % 2 === 0) joint(lo, hi, seam)
    if (j > 0) band(lo, lo + 0.008, seam, 1, 0.0008)
  }
  for (const u of [0, 0.928]) {
    band(u, u + 0.072, c, i % 2 ? 0.86 : 0.89, 0.0006)
    band(u + 0.052, u + 0.063, c, 0.91, 0.001)
    joint(u, u + 0.07, seam)
  }
}
function path(b, x1, r1, x2, r2, w, h) {
  const d = Math.hypot(x2 - x1, r2 - r1),
    n = Math.max(2, Math.ceil(d * 5))
  let last
  for (let i = 0; i <= n; i++) {
    const x = x1 + ((x2 - x1) * i) / n,
      r = r1 + ((r2 - r1) * i) / n
    const edge = (s) => {
      const half = w > 0.65 ? 0.5 + 0.006 * Math.sin(i * 0.37 + s) : 0.46 + 0.075 * b.rand()
      const f = (s * w * half) / d,
        u = x + (r2 - r1) * f
      return [u, h, zAt(u, r - (x2 - x1) * f)]
    }
    const a = edge(1),
      c = edge(-1)
    const here = Math.abs(r) < 2.8 || valid(Math.round(x), Math.round(r))
    if (!here) {
      last = null
      continue
    }
    if (last) {
      const light = 0.97 + 0.055 * b.rand()
      if (w > 0.65) quay(b, last, [a, c], i, light)
      else
        b.quad(
          last[0],
          a,
          c,
          last[1],
          land.kind === SNOW ? '#cbbaac' : land.kind === AUTUMN ? '#f5ca88' : '#f6dda7',
          light,
        )
    }
    last = [a, c]
  }
}
// Floating leaves catch a little light on the folded rim. A fan with
// a shallow notch keeps the silhouette clear without a second underside.
function lilyPad(b, x, y, z, w, d, tint) {
  const angle = TAU * hash(x * 9, z * 11)
  const root = [x, y, z]
  let last
  for (let i = 0; i <= 14; i++) {
    const a = angle + (TAU * i) / 14
    const reach = i === 0 || i === 14 ? 0.42 : 0.97 + 0.06 * Math.sin(a * 5)
    const p = [x + w * reach * Math.cos(a), y + 0.007 + 0.006 * Math.sin(a * 3), z + d * reach * Math.sin(a)]
    if (last) {
      let edge = p
      if (i % 3 === 0) {
        edge = p.map((v, k) => v + (last[k] - v) * 0.08)
        b.tri(root, p, edge, tint, 1.19)
      }
      b.tri(root, edge, last, tint, 0.94 + 0.087 * Math.sin(2.3 * i + angle))
    }
    last = p
  }
}

function bank(b, s, contours) {
  const { min, max } = bounds
  const channel = s > 0 && openEstuary(land)
  const pass = crossings[0]
  const landing = pass.x - s * pass.slant
  const half = bridgeHalfWidth(s < 0 ? 0.1 : 0.9)
  const atFoot = (x) => Math.abs(x - landing) < half + 0.22
  // A single irregular, concave shoreline, with a thin ledge of wet sand.
  function piece(start, end) {
    const loop = []
    for (let i = start * 10 - 4; i <= end * 10 + 4; i++) {
      const x = i / 10,
        z = river(x) + shore(x, s) + s * (1.493 + 0.066 * Math.sin(x * 3) + 0.078 * b.rand())
      loop.push([x, z])
    }
    const face = loop.length
    const side = (x, d) => {
      const u = x + d * (x === min || x === max ? 0.86 : 0.61)
      return [u, zAt(u, s * 2.687)]
    }
    const outer = []
    // A marsh can drop several rows in a single column. Turn the shore
    // outside the taller plot's corner, leaving the whole lot on dry land.
    for (let j = end; j >= start; j--) {
      const row = extent(j, s)
      for (const d of [1, -1]) {
        const next = extent(j + d, s)
        const u = j + d * (row > next ? 0.635 : row < next ? 0.216 : 0.384)
        outer.push([u, zAt(u, (row + 0.715) * s)])
      }
    }
    let turns = [loop.at(-1), side(end, 1), ...outer, side(start, -1), loop[0]]
    if (land.kind === CAPITAL && (land.city || land.hydro !== 'river'))
      turns = [
        loop.at(-1),
        [end + 0.72, zAt(end + 0.72, s * 2.45)],
        [end + 0.72, zAt(end + 0.72, s * (extent(end, s) + 0.74))],
        [start - 0.72, zAt(start - 0.72, s * (extent(start, s) + 0.74))],
        [start - 0.72, zAt(start - 0.72, s * 2.45)],
        loop[0],
      ]
    for (let i = 1; i < turns.length; i++) {
      let [x, z] = turns[i - 1],
        [u, v] = turns[i],
        n = Math.ceil(Math.hypot(x - u, z - v) * 6)
      for (let j = 0; j < n; j++)
        loop.push([
          x + ((u - x) * j) / n + 0.129 * (b.rand() - 0.5),
          z + ((v - z) * j) / n + 0.129 * (b.rand() - 0.5),
        ])
    }
    const pts = loop.map(([x, z]) => [x, 0, z])
    const estuary = channel ? cutEstuary(pts) : null
    const ground = groundTint()
    for (const part of estuary?.ground ?? [pts]) {
      const triangles = T.ShapeUtils.triangulateShape(
        part.map(([x, , z]) => new T.Vector2(x, z)),
        [],
      )
      for (const [i, j, k] of triangles) b.tri(part[i], part[j], part[k], ground)
    }
    contours?.push(estuary ? pts.filter((_, i) => !estuary.opening(i)) : pts)
    const ring = (h, f) =>
      loop.map(([x, z], i) => {
        const u = i < face ? 0 : (x - (start + end) / 2) / (end - start + 1),
          v = i < face ? -s : s * Math.max(0.25, Math.min(1.09, (Math.abs(z) - 3.58) / 3))
        return [x + u * f, h, z + v * f]
      })
    const foamHeight = -0.153,
      sand = ring(-0.148, 0.122),
      foam = ring(foamHeight, 0.219),
      pale = ring(-0.156, 0.396),
      deep = ring(-0.161, 0.702)
    if (estuary) {
      // The tidal shader paints its own shallows. Sink the old blue
      // ribbons under the sea before they reach either mouth, joining
      // the sand and the submerged edge to the two river-bank strips.
      for (let i = face; i < pts.length; i++) {
        const [x, , z] = pts[i]
        const blend = Math.max(0, Math.min(1, z - 6, x + 20))
        for (const band of [foam, pale, deep]) band[i][1] -= (foamHeight - shoreToe) * blend
      }
      tidalReach(b, contours, estuary.banks, (p) => {
        const i = pts.indexOf(p)
        return [sand[i], foam[i]]
      })
    }
    for (let i = 0; i < pts.length; i++) {
      if (estuary?.opening(i)) continue
      const j = (i + 1) % pts.length
      for (let [a, c, col] of [
        [
          pts,
          sand,
          land.kind === SNOW
            ? '#ccdce4'
            : land.kind === AUTUMN
              ? '#c78458'
              : land.kind === MARSH
                ? '#a9ac65'
                : '#f3d292',
        ],
        [sand, foam, land.kind === SNOW ? '#f6fbfd' : '#fae1a4'],
        [foam, pale, waterTints[land.kind]],
        [pale, deep, waterTints[land.kind]],
      ])
        if (a === pale || a === foam) {
          if (a[i][1] > waterLevel || a[j][1] > waterLevel)
            b.finish(4, () => b.quad(a[i], c[i], c[j], a[j], col))
        } else b.quad(a[i], c[i], c[j], a[j], col)
      b.line(pts[i], pts[j], '#88704e')
      if (i % 9 < 3) b.line(foam[i], foam[j], '#a6c8bc')
      const [x, y, z] = pts[i]
      if (i > face && i % 4 === 0) shoal(b, x, z, s)
      const paved = i < face && (atFoot(x) || land.kind === PORT)
      const first = b.v.length
      if (b.rand() < 0.135)
        b.ball(x, paved ? -0.133 : -0.062, z, 0.112 + b.rand() * 0.104, 0.12, 0.113, '#acac8c', 0.25)
      if (b.rand() < 0.14 && land.kind !== SNOW) {
        for (let j = 0; j < 5; j++) {
          // Sample even beneath the abutment to preserve the rest of the bank.
          const tip = [x + b.rand() * 0.12 - 0.06, 0.074 + 0.178 * b.rand(), z + b.rand() * 0.135]
          if (!paved) b.beam([x, y, z], tip, 0.012, land.kind === AUTUMN ? '#af7a40' : '#779754', 0.001, 3)
        }
      }
      if (i < face && !paved) trackBank(b, first, s)
    }
  }
  let start = min
  for (const gx of channels(s)) {
    piece(start, gx - 1)
    start = gx + 1
    const plank = (x, d, h) => [gx + x, h, zAt(gx + x, s * 2.1) + d]
    for (let i = 0; i < 14; i++) {
      const j = i * 0.106 - 0.742
      b.quad(
        plank(j, -0.401, 0.027),
        plank(j, 0.401, 0.027),
        plank(j + 0.107, 0.401, 0.027),
        plank(j + 0.107, -0.401, 0.027),
        '#c89b67',
      )
      b.line(plank(j, -0.401, 0.028), plank(j, 0.401, 0.028))
      for (let d of [-0.397, 0.397]) {
        if (i % 3 === 0) {
          b.beam(plank(j, d, -0.169), plank(j, d, 0.176), 0.023, wood)
          b.ball(...plank(j, d, 0.184), 0.028, 0.022, 0.028, '#eabe7c')
        }
        b.beam(plank(j, d, -0.018), plank(j + 0.107, d, -0.018), 0.031, wood)
        b.line(plank(j, d, 0.087), plank(j + 0.107, d, 0.087), '#ba754a')
        b.beam(plank(j, d, 0.14), plank(j + 0.107, d, 0.14), 0.016, wood)
      }
    }
    for (let i = 0; i < 67; i++) {
      const x = land.kind === MARSH ? gx + (b.rand() - 0.5) * 0.68 : -gx + 1.89 * (b.rand() - 0.5),
        z =
          land.kind === MARSH
            ? zAt(x, s * (2.9 + b.rand() * ((s > 0 ? max : -min) - 3)))
            : zAt(x, s * (0.78 + 0.342 * b.rand()))
      lilyPad(b, x, -0.139, z, 0.094, 0.09, i % 3 ? '#64a56f' : '#94be73')
      if (i % 6 === 0) seasonal(b, 'lotus', [x, -0.104, z], () => blossom(b, x, -0.104, z, 0.071, '#ffb2ba'))
    }
  }
  piece(start, max)
  if (land.kind === MARSH) {
    for (let i = 0; i < (max - min) * 9; i++) {
      const x = max - b.rand() * (max - min),
        z = zAt(x, s * (1.18 + b.rand() * 0.28))
      if (Math.abs(x) < 2.4) continue
      lilyPad(b, x, -0.135, z, 0.084, 0.067, i % 2 ? '#85ad45' : '#529059')
      if (i % 7 === 0) seasonal(b, 'lotus', [x, -0.105, z], () => blossom(b, x, -0.105, z, 0.063, '#ff94a2'))
      if (i % 4 === 0) {
        const first = b.v.length
        b.beam([x, -0.154, z], [x + 0.057, 0.18, z + 0.02], 0.009, '#789155', 0.003)
        trackBank(b, first, s)
      }
    }
  }
  path(b, min - 0.37, 2.1 * s, max + 0.37, 2.1 * s, land.kind === CAPITAL ? 0.86 : 0.704, 0.012)
  // Stone thresholds join the bridge to the curved paving. The port's
  // wooden quay already extends beneath the foot of the arch.
  if (land.kind !== PORT) {
    const sill = (j, r, y) => {
      const x = landing + half * (j / 3 - 1)
      return [x, y, zAt(x, s * r)]
    }
    for (let j = 0; j < 6; j++)
      b.quad(
        sill(j, 1.68, 0.021),
        sill(j + 1, 1.68, 0.021),
        sill(j + 1, 1.8, 0.015),
        sill(j, 1.8, 0.015),
        j % 2 ? '#d2c2a6' : '#c7b698',
      )
  }
  if (land.kind === PORT)
    for (let x = min; x < max; x++) {
      const at = (u, v, h) => [u, h, zAt(u, s * v)]
      for (let i = 0; i < 8; i++) {
        const u = x + i / 8
        b.quad(
          at(u, 1.43, 0.02),
          at(u, 1.88, 0.02),
          at(u + 0.122, 1.88, 0.02),
          at(u + 0.122, 1.43, 0.02),
          i % 2 ? '#ad7844' : '#c28f55',
        )
        if (i % 4 === 0 && !atFoot(u)) b.beam(at(u, 1.5, -0.19), at(u, 1.5, 0.145), 0.033, wood)
      }
    }
}
function countryside(b, w, d) {
  b.box(0, -0.194, 0, w, 0.194, d, groundTint(), '#92744c')
  if (['shuntian', 'daming'].includes(land.city)) moat(b)
  // Soft, uneven margins of rock, brush and rising ground. The middle stays
  // level for construction, including the newly available town centre.
  for (const s of [-1, 1]) {
    path(
      b,
      bounds.min - 0.45,
      2.1 * s,
      bounds.max + 0.45,
      2.1 * s,
      land.kind === CAPITAL ? 0.86 : 0.716,
      0.012,
    )
    for (const across of [false, true]) outskirts(b, s, across)
  }
  for (const { x } of crossings) {
    path(b, x, -2.1, x, 2.1, land.kind === CAPITAL ? 0.85 : 0.69, 0.009)
    for (const a of [-1, 1])
      for (const s of [-1, 1]) {
        const z = zAt(x + 0.41 * a, 1.54 * s)
        b.beam([x + 0.41 * a, 0.006, z], [x + 0.41 * a, 0.083, z], 0.046, '#a5987d', 0.041, 8)
        b.ball(x + 0.41 * a, 0.091, z, 0.046, 0.037, 0.046, '#c1b395')
      }
  }
}
// A scenic dyke in the western lake. The middle opening clears the
// navigation lanes, the northern and southern ends meet the towpaths.
function lakeDyke(b) {
  const end = zAt(dykeX, 1.62),
    n = 72
  const deck = (u, s, offset = 0) => {
    const p = dykeDeck(u * end, 0.458 * s)
    p[1] += offset
    return p
  }
  for (let j = -n; j < n; j++) {
    const z = ((j + 0.5) * end) / n
    const bridge = Math.abs(z) < 1.52 || Math.abs(Math.abs(z) - 3.24) < 0.52
    const pt = (d, s, h = 0) => deck((j + d) / n, s, h)
    b.quad(pt(0, -1), pt(1, -1), pt(1, 1), pt(0, 1), bridge ? '#d9ccad' : '#88a36f')
    b.quad(pt(0, -0.54, 0.009), pt(1, -0.54, 0.009), pt(1, 0.54, 0.009), pt(0, 0.54, 0.009), '#e0c58f')
    for (const s of [-1, 1]) {
      const h = bridge ? -0.142 : -0.396
      b.quad(pt(0, s), pt(1, s), pt(1, s, h), pt(0, s, h), bridge ? '#aaa08b' : '#8d9674')
      if (bridge) {
        b.line(pt(0, s), pt(0, s, h), '#776e58')
        b.beam(pt(0, s, 0.145), pt(1, s, 0.145), 0.016, '#cec0a7')
        b.beam(pt(0, s, 0.043), pt(1, s, 0.043), 0.015, '#bdb294')
        if (j % 3 === 0) b.ball(...pt(0, s, 0.198), 0.028, 0.032, 0.028, '#d9caa9')
        if (j % 3 === 0) b.beam(pt(0, s), pt(0, s, 0.185), 0.022, '#e5ddc8')
      } else if ((j + (s > 0 ? 6 : 0)) % 13 === 0 && Math.abs(z) > 1.99 && Math.abs(z) < end - 0.3) {
        b.at(...pt(0, s * 0.87), j, 0.79, () => willow(b))
      }
    }
  }
}
// A tuft or a boulder can straddle two berths. Track both by the actual
// extent of its triangles, without changing the sequence of random strokes.
function trackBank(b, first, side) {
  const end = b.v.length
  if (first === end) return
  let min = Infinity,
    max = -Infinity
  for (let i = first; i < end; i += 3) {
    min = Math.min(min, b.v[i])
    max = Math.max(max, b.v[i])
  }
  const keys = []
  for (let x = Math.ceil(min - 0.49); x <= Math.floor(max + 0.49); x++)
    if (isPier(x, side)) keys.push([x + ',' + side, x + ',' + 3 * side])
  if (keys.length) b.bankDetails.push({ first, end, keys })
}

// Keep the bank in one draw call. Collapse covered triangles in place so
// picking and shadow geometry agree, then restore the original strokes exactly.
export function refreshBank(ground, town) {
  const details = ground.userData.bankDetails
  if (!details.length) return
  const position = ground.children[0].geometry.attributes.position
  const coords = position.array
  for (const span of details) {
    const { first, end, keys } = span
    const covered = keys.some(([water, shore]) => town[water] || town[shore]?.t === 'dock')
    if (covered === !!span.rest) continue
    if (covered) {
      span.rest = coords.slice(first, end)
      for (let i = first + 3; i < end; i++) coords[i] = coords[i - 3]
    } else {
      coords.set(span.rest, first)
      span.rest = null
    }
    position.addUpdateRange(first, end - first)
    position.needsUpdate = true
  }
}

function baseInk(contours) {
  const b = new LandscapeInk(246 + land.seed)
  b.bankDetails = []
  b.snow = land.kind === SNOW
  const { width: w, depth: d } = bounds
  plinth(b, w, d)
  const channel = openEstuary(land)
  if (!hasRiver()) countryside(b, w, d)
  else {
    b.finish(channel ? 6 : 4, () => b.box(0, waterLevel - 0.03, 0, w, 0.03, d, waterTints[land.kind], false))
    for (let s of [-1, 1]) bank(b, s, contours)
  }
  if (hasRiver()) hongqiao(b)
  if (land.city === 'linan' && land.size >= 2) lakeDyke(b)
  return b
}

function finishGround(b) {
  const group = b.build(false, true, 1)
  if (b.bankDetails) group.userData.bankDetails = b.bankDetails
  if (bounds.count > 33 && group.children.length) partitionSurface(group.children[0])
  return group
}

// Keep the river, plinth, bridges and their animation buffers intact when
// sculpting. The single-batch builder uses the same strokes for full renders.
export function terrainBase(contours) {
  return finishGround(baseInk(contours))
}
export function terrain(contours, island) {
  const b = baseInk(contours)
  for (const { x, r } of plots) if (valid(x, r)) bench(b, x, r)
  if (pools.length || island) lakeEdges(b, contours, openEstuary(land), island)
  return finishGround(b)
}

export function terrainPools(contours, island) {
  const b = new Ink()
  if (pools.length || island) lakeEdges(b, contours, openEstuary(land), island)
  return finishGround(b)
}

// Terrain normals are shared by all plots meeting at a corner. Sample the
// neighbouring ring in the same order as the unpartitioned mesh. Its faces
// contribute to edge normals but are never uploaded, drawn or hit twice.
export function terrainRelief(nearby, inside) {
  const b = new LandscapeInk()
  b.snow = land.kind === SNOW
  const rim = new LandscapeInk()
  rim.edges = b.edges
  for (const { x, r } of nearby) {
    if (inside(x, r)) bench(b, x, r)
    else if (paintedPeak(x, r)) terrace(rim, x, r, true)
    else if (grade(x, r)) terrace(rim, x, r)
  }
  if (b.patches.length && rim.patches.length) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(rim.v, 3))
    g.computeVertexNormals()
    rim.shapeNormals(g)
    g.dispose()
  }
  return finishGround(b)
}

// Keep a single draw call for the landscape. Raycast only strips whose
// bounds the pointer crosses, preserving the original triangle numbers.
function partitionSurface(mesh) {
  const g = mesh.geometry,
    positions = g.attributes.position
  const boxes = [],
    stride = 3 * 192,
    point = new T.Vector3()
  for (let start = 0; start < positions.count; start += stride) {
    const box = new T.Box3()
    const end = Math.min(positions.count, start + stride)
    for (let i = start; i < end; i++) box.expandByPoint(point.fromBufferAttribute(positions, i))
    // Allow for the motion of lotus flowers and catkins inside a strip.
    boxes.push(box.expandByScalar(0.15))
  }
  const ray = new T.Ray(),
    inverse = new T.Matrix4(),
    intersect = mesh.raycast
  mesh.raycast = function (caster, hits) {
    ray.copy(caster.ray).applyMatrix4(inverse.copy(this.matrixWorld).invert())
    const { start, count } = g.drawRange
    try {
      for (let i = 0; i < boxes.length; i++) {
        if (!ray.intersectsBox(boxes[i])) continue
        const first = Math.max(start, i * stride)
        while (i + 1 < boxes.length && ray.intersectsBox(boxes[i + 1])) i++
        const end = Math.min(start + count, (i + 1) * stride)
        if (first >= end) continue
        g.setDrawRange(first, end - first)
        intersect.call(this, caster, hits)
      }
    } finally {
      g.setDrawRange(start, count)
    }
  }
}

export function dock(b, x, r) {
  const s = Math.sign(r)
  // Walkable slats follow the same curve as the bank so no deck floats.
  const pt = (u, t, h) => [x + u, h, zAt(x + u, s * t)]
  for (let i = -4; i < 5; i++) {
    const a = 0.106 * i
    b.quad(
      pt(a - 0.051, 1.671, 0.021),
      pt(a + 0.051, 1.671, 0.021),
      pt(a + 0.051, 0.918, 0.021),
      pt(a - 0.051, 0.918, 0.021),
      i % 2 ? plank : '#b6824d',
    )
    b.line(pt(a - 0.051, 1.67, 0.022), pt(a - 0.051, 0.92, 0.022), wood)
    for (const n of [0.957, 1.512])
      b.beam(pt(a - 0.054, n, -0.004), pt(a + 0.054, n, -0.004), 0.028, wood, 0.028, 4)
  }
  for (let d of [-0.451, 0.451])
    for (let n of [1.51, 0.953]) {
      b.beam(pt(d, n, -0.22), pt(d, n, 0.181), 0.039, wood, 0.033, 8)
      b.beam(pt(d, n, 0.137), pt(d, n, 0.163), 0.038, '#b89157', 0.038, 8)
      b.beam(pt(d, n, -0.148), pt(d * 0.62, n, 0), 0.023, '#784228', 0.023, 4)
    }
  pierGoods(b, pt, s)
}
// Strips of woven mat between three bent hoops. The narrow bindings are
// shaded faces, so they darken with the canopy instead of glowing at night.
function awning(b, h, mat, binding) {
  const hoops = [-0.26, -0.044, 0.193]
  const rib = (x, i, lift = 0) => {
    const t = (Math.PI * i) / 16
    return [x, h + (h * 1.46 + lift) * Math.sin(t), (h * 1.367 + lift) * Math.cos(t)]
  }
  for (let i = 0; i < 16; i++) {
    const strip = (a, c, offset, hue, gain) =>
      b.quad(rib(a, i, offset), rib(a, i + 1, offset), rib(c, i + 1, offset), rib(c, i, offset), hue, gain)
    strip(hoops[0], hoops[2], 0, mat, 1 + 0.036 * Math.sin(4.37 * i))
    for (const x of hoops) {
      strip(x - 0.007, x + 0.007, 0.0015, binding, 0.91)
      strip(x - 0.003, x + 0.003, 0.0024, binding, 1.16)
    }
  }
}
export function boat(b, big, style = 0) {
  const [cover, binding, canvas, flag] = [
    ['#cf9f65', '#ac7748', '#f8deb1', '#db4525'],
    ['#597676', '#425b5d', '#d7b68a', '#3c7371'],
    ['#a26448', '#7e4832', '#f2dfbe', '#bf7f2f'],
  ][style]
  const h = big ? 0.16 : 0.097,
    l = big ? 0.91 : 0.638
  for (let i = 0; i < 10; i++) {
    const p = (j, s) => {
      const u = (j - 5) / 5
      return [u * l, h * (1 + u ** 6 * 0.95), s * h * (1.44 - 0.79 * u ** 4)]
    }
    b.quad(p(i, 1), p(i, -1), p(i + 1, -1), p(i + 1, 1), plank)
    for (let s of [-1, 1]) {
      let a = p(i, s),
        c = p(i + 1, s)
      b.quad(a, c, [c[0], -0.02, c[2] * 0.7], [a[0], -0.02, a[2] * 0.7], wood)
      b.beam(a, c, 0.008, '#e4b67b', 0.008, 4)
      const batten = (p) => [p[0], p[1] * 0.62, p[2] * 0.9]
      b.line(batten(a), batten(c), '#be7944')
      const strake = (p, t) => [p[0], p[1] * (1 - t) - 0.02 * t, p[2] * (1 - 0.3 * t) * 1.013]
      for (const t of [0.27, 0.62, 0.75])
        b.line(strake(a, t), strake(c, t), t === 0.62 ? '#633422' : '#ce9157')
      if (i % 2 === 0) b.line(strake(a, 0.27), strake(a, 0.62), '#653b2d')
    }
  }
  awning(b, h, cover, binding)
  for (let s of [-1, 1]) {
    const w = h * 0.65
    b.quad(
      [s * l, h * 1.95, -w],
      [s * l, h * 1.95, w],
      [s * l, -0.02, w * 0.7],
      [s * l, -0.02, -w * 0.7],
      wood,
    )
    b.line([s * l, h * 1.95, -w], [s * l, h * 1.95, w])
    for (let i of [-1, 1]) b.line([s * l, h * 1.95, i * w], [s * l, 0, i * w * 0.7])
    for (let i = 0; i < 5; i++) {
      const x = 0.232 + i * 0.069
      b.line([s * x, h, h * 1.1], [s * x, h, -h * 1.1], '#99613e')
    }
    b.line([-0.26, h, h * 1.35 * s], [0.193, h, h * 1.35 * s], wood)
  }
  for (let j = 0; j < 3; j++) {
    const p = (i) => [
      (big ? 0.513 : l * 0.61) + Math.cos((TAU * i) / 14) * (0.044 + j * 0.007),
      (big ? h + 0.105 : h * 1.05) + 0.008 * j,
      Math.sin((TAU * i) / 14) * (0.035 + j * 0.006),
    ]
    for (let i = 0; i < 14; i++) b.beam(p(i), p(i + 1), 0.005, '#d6b073', 0.005, 4)
  }
  if (big) {
    b.beam([0.312, h, 0], [0.312, 1.32, 0], 0.02, wood, 0.014)
    for (let i = 0; i < 5; i++) {
      const f = (j, s) => [
        0.34 + 0.126 * Math.sin(j * 0.628),
        0.433 + j * 0.152,
        s * (0.311 - 0.032 * j) + 0.083,
      ]
      b.quad(f(i, 1), f(i, -1), f(i + 1, -1), f(i + 1, 1), canvas)
      b.beam(f(i, 1), f(i, -1), 0.007, '#9c6736', 0.007, 5)
      for (const s of [-0.81, -0.45, 0, 0.45, 0.81]) b.line(f(i, s), f(i + 1, s), '#d8ae79')
      b.line(f(i, 1), f(i + 1, 1))
      b.line(f(i, -1), f(i + 1, -1))
    }
    b.tri([0.31, 1.32, 0], [0.31, 1.203, 0], [0.013, 1.26, 0], flag)
    b.line([0.312, 1.26, 0], [l, 0.275, 0])
    b.line([0.312, 1.26, 0], [-l, 0.275, 0])
    for (let i = 0; i < 3; i++) b.box(0.393 + i * 0.12, h, 0, 0.109, 0.1, 0.138, '#e5bd73')
  }
}

export { oxCart } from './oxCart.js'

// Row depth follows the same bank curvature as the paved routes.
export function depth(x, r) {
  return Math.abs(zAt(x, r + 0.5) - zAt(x, r - 0.5))
}
function bench(b, x, r) {
  const h = grade(x, r),
    height = peakHeight(x, r)
  if (h && !paintedPeak(x, r)) terrace(b, x, r)
  if (height) {
    // Nearby edits must not reseed the pine trees on distant ridges.
    b.rand = random(land.seed + 1337 * x + 7169 * r)
    mountain(b, x, r, height)
  }
}

// Low kitchen gardens and dryland crops outside the city walls. Beds
// follow the same bands as the farmers' paths, with unplanted margins.
// They share the meadow's index buffer, so placing a house clears all
// its furrows and demolition restores them without changing the save.
function smallholding(b, x, r) {
  if (
    bounds.count <= 33 ||
    land.terrain?.[x + ',' + r] != null ||
    ![0, CAPITAL].includes(land.kind) ||
    Math.abs(r) < 7 ||
    Math.max(Math.abs(x), Math.abs(r)) < 18
  )
    return false
  const [u, v] = fieldParcel(x, r)
  const fertility = hash(u * 11 + 203, v + 53)
  if (fertility > 0.28 || hash(x - 91, r) < 0.074) return false
  const wheat = hash(u - 24, v * 5) < 0.34
  const hue = wheat ? '#baac63' : fertility > 0.13 ? '#91a357' : '#819650'
  const turn = hash(u + 29, v - 63) < 0.34
  const pt = (a, h, c) => {
    const u = x + (turn ? c : a)
    return [u, h, zAt(u, r + (turn ? a : c))]
  }
  b.quad(
    pt(-0.482, 0.012, -0.482),
    pt(-0.482, 0.012, 0.482),
    pt(0.482, 0.012, 0.482),
    pt(0.482, 0.012, -0.482),
    '#a88a55',
  )
  for (let j = -3; j <= 3; j++) {
    const a = j * 0.13
    const top = (wheat ? 0.071 : 0.048) + 0.016 * b.rand()
    for (const side of [-1, 1]) {
      const foot = a + 0.059 * side
      b.quad(
        pt(foot, 0.012, -0.449),
        pt(foot, 0.012, 0.449),
        pt(a, top, 0.438),
        pt(a, top, -0.438),
        hue,
        side > 0 ? 0.89 : 1,
      )
    }
    for (let i = 0; i < 13; i++) {
      const c = (i - 6) * 0.067 + 0.019 * (b.rand() - 0.5)
      const h = top + 0.029 + b.rand() * 0.046
      const lean = 0.054 * Math.sin(i + j)
      b.tri(
        pt(a - 0.014, top - 0.006, c),
        pt(a + lean, h, c + 0.02),
        pt(a + 0.012, top, c + 0.026),
        wheat ? '#e4ca74' : '#b4bf69',
      )
    }
  }
  return true
}

export function crops(m, cells = plots) {
  const b = new Ink(land.seed)
  const spans = []
  for (const { x, r } of cells) {
    if (!valid(x, r) || peakHeight(x, r)) continue
    b.rand = random(land.seed + 577 * x + 1597 * r)
    const start = b.v.length / 3
    const y = grade(x, r),
      z = zAt(x, r)
    if (field(x, r)) {
      const d = Math.min(depth(x, r), 1)
      const top = y && terraceProfile(x, r)
      const wide = !top || (top(-0.5, 0) === y && top(0.5, 0) === y)
      const scale = wide ? (bounds.count > 33 ? 1 : 0.86) : 0.57
      b.at(x, y, z, 0, scale, () => {
        b.box(0, 0, 0, 0.998, 0.032, 0.998, '#927c4c', false)
        // Neighbouring beds ripen in bands along the contour. These are
        // the background crops only. Player-planted rice keeps every stalk.
        if (bounds.count > 33) {
          const [parcel, band] = fieldParcel(x, r)
          const gold = hash(parcel, band) + (hash(x, r * 6) - 0.5) * 0.22
          paddy(b, gold > 0.42 ? 0 : 1, 4, 4)
        } else paddy(b, hash(x, 6 * r) > 0.42 ? 0 : 1, 5, 6)
      })
      // Place each lip on its own terrace. The uphill side can meet
      // the next riser, but keep the downhill bank on level ground.
      const reach = (s) => {
        if (bounds.count <= 33) return (y ? 0.53 : 0.84) * d
        return !top || [-0.5, 0, 0.5].every((u) => top(u, s * 0.5) === y) ? 0.997 : 0.59
      }
      const north = reach(-1) / scale,
        south = reach(1) / scale
      for (let i = start * 3; i < b.v.length; i += 3) {
        const delta = b.v[i + 2] - z
        const offset = delta * (delta > 0 ? south : north)
        b.v[i + 2] = zAt(b.v[i], r + offset)
      }
    } else if (land.kind !== SNOW && (y || !smallholding(b, x, r))) {
      // Vacant lots are low meadow. A new building or road removes the
      // plants on its footprint, including both wings of a palace.
      const n = hash(x + 3, r * 19)
      const dry = land.kind === 3 || land.kind === AUTUMN
      const edge = Math.max(Math.abs(x), Math.abs(r))
      const windbreak =
        bounds.count > 33 &&
        edge >= 18 &&
        Math.abs(Math.sin(0.43 * x + 0.32 * r + 1.64 * Math.sin(0.31 * r))) < 0.23
      if (n > 0.79 && Math.abs(r) > 4 && (land.kind !== CAPITAL || edge >= 18)) {
        b.at(x + 0.12, y - 0.015, z, n * 3, 0.48 + 0.32 * hash(x, r), () => shrub(b, dry))
      }
      if (windbreak && !y && [0, CAPITAL].includes(land.kind) && Math.abs(r) > 4 && n < 0.78) {
        b.at(x - 0.082, y - 0.011, z + 0.08, n * 4, 0.79 + 0.42 * n, () => shrub(b, dry))
      }
      for (let i = 0; i < 7; i++) {
        const u = x + (y ? 0.53 : 0.84) * (hash(x + i, r * 6) - 0.5),
          v = zAt(u, r + (y ? 0.53 : 0.82) * (hash(x, r * 14 + i) - 0.5))
        const height = 0.036 + 0.06 * hash(x + 11 * i, r)
        for (let j = -1; j <= 1; j++)
          b.tri(
            [u - 0.018, y + 0.003, v],
            [u + j * 0.064, y + height * (1 - 0.24 * Math.abs(j)), v + 0.04 * j],
            [u + 0.012, y + 0.002, v + 0.021],
            j === 1 ? '#c6c976' : dry ? '#989f4c' : '#709353',
          )
        if (i % 4 === 0 && n > 0.42) {
          seasonal(b, 'meadow', [u, y + height - 0.008, v], () => {
            const color = i ? '#edbb5e' : '#fff0c8'
            for (let k = 0; k < 4; k++) {
              const petal = (j) => [
                u + Math.cos(j * 1.571) * 0.026,
                y + height + 0.013,
                v + Math.sin(j * 1.571) * 0.026,
              ]
              b.tri([u, y + height - 0.008, v], petal(k), petal(k + 1), color)
            }
          })
        }
      }
    }
    const end = b.v.length / 3
    if (end > start) spans.push({ x, r, start, end, shown: null })
  }
  const group = b.build(false, true, 2)
  group.userData.spans = spans
  if (spans.length) {
    const g = group.children[0].geometry,
      n = g.attributes.position.count
    const indices = n < 65535 ? new Uint16Array(n) : new Uint32Array(n)
    g.setIndex(new T.BufferAttribute(indices, 1).setUsage(T.DynamicDrawUsage))
    refreshCrops(group, m)
  }
  return group
}

// Keep the planted geometry fixed for the life of this map. Only the index
// buffer changes when a plot is filled or cleared. Shadows use the same range.
export function refreshCrops(group, m) {
  const { spans } = group.userData
  let dirty = false
  for (const span of spans) {
    const shown = !occupant(m, span.x, span.r)
    if (shown !== span.shown) dirty = true
    span.shown = shown
  }
  if (!dirty) return
  const g = group.children[0].geometry
  let count = 0
  for (const { start, end, shown } of spans) {
    if (shown) for (let i = start; i < end; i++) g.index.array[count++] = i
  }
  g.index.needsUpdate = true
  g.setDrawRange(0, count)
  group.visible = count > 0
}

// Sample the shoreline in world coordinates so adjoining halves of a
// bank have exactly the same water level, sandy lip and grass margin.
function radius(x, r) {
  return 0.334 + 0.041 * Math.sin(x * 2.72 + r) + 0.028 * Math.cos(x - r * 2.33)
}

function lakeEdges(b, contours, channel, island) {
  if (island && contours) {
    const rim = Array.from({ length: 36 }, (_, j) => {
      const a = (j * TAU) / 36
      return [island.x + Math.cos(a), 0.016, island.r - 0.05 + 0.92 * Math.sin(a)]
    })
    contours.push(rim)
  }
  const waterLots = island ? pools.concat(footprint(island).map(([x, r]) => ({ x, r }))) : pools
  const keys = new Set(waterLots.map(({ x, r }) => x + ',' + r))
  const wet = (x, r) => keys.has(x + ',' + r)
  const water = waterTints[land.kind]
  const snow = land.kind === SNOW
  const turf = snow ? '#dce7eb' : land.kind === AUTUMN ? '#c8ac69' : '#98aa74'
  for (const { x, r } of waterLots) {
    b.rand = random(land.seed + 2671 * x + 8863 * r)
    const river =
      land.city === 'linan' && land.geography && (land.estuary ? inEstuary(x, r) : naturalMark(x, r) === -1)
    if (channel && river) continue
    const finish = river ? 6 : 4
    const center = [x, 0.016, zAt(x, r)]
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const across = wet(x + sx, r),
          along = wet(x, r + sz)
        const px = x + sx * 0.5,
          row = r + sz * 0.5
        const pos = (u, v, h = 0.016) => [x + sx * u, h, zAt(x + sx * u, r + verge(r, sz * v))]
        const a = pos(across ? 0.5 : radius(px, r), 0)
        const d = pos(0, along ? 0.5 : radius(x, row))
        const forward = sx * sz < 0
        const diagonal = wet(x + sx, r + sz)
        if (across && along && diagonal) {
          const c = pos(0.5, 0.5)
          b.finish(finish, () => (forward ? b.quad(center, a, c, d, water) : b.quad(center, d, c, a, water)))
          continue
        }
        // Only the outer arc has a beach. The other edges meet a wet
        // neighbour or another quadrant of this cell, including inlets.
        const bank = [],
          lip = [],
          toe = []
        const steps = across && along ? 3 : across || along ? 4 : 6
        const corner = radius(px, row) - 0.059
        const fringe = hash(5 * x + sx, 11 * r + sz)
        for (let i = 0; i <= steps; i++) {
          const t = i / steps
          let u, v, du, dv
          if (across && along) {
            // Concave shore around the one dry corner of a 2x2 square.
            u = corner + (0.5 - corner) * (1 - t) ** 2
            v = corner + (0.5 - corner) * t * t
            du = t
            dv = 1 - t
          } else if (across) {
            u = 0.5 * (1 - t)
            v = radius(x + sx * u, row) - (diagonal ? 0.059 * (1 - t) ** 2 : 0)
            du = 0
            dv = 1
          } else if (along) {
            v = 0.5 * t
            u = radius(px, r + sz * v) - (diagonal ? 0.059 * t * t : 0)
            du = 1
            dv = 0
          } else {
            // A quarter oval with a slightly fuller shoulder than a circle.
            du = Math.cos(t * Math.PI * 0.5)
            dv = Math.sin(t * Math.PI * 0.5)
            u = radius(px, r) * du * (1 + 0.065 * dv * dv)
            v = radius(x, row) * dv * (1 + 0.065 * du * du)
          }
          const h = 0.035 + 0.006 * Math.sin((x + sx * u) * 9 + (r + sz * v) * 4)
          bank.push(pos(u, v))
          lip.push(pos(u + 0.031 * du, v + 0.031 * dv, h))
          toe.push(pos(u + 0.085 * du, v + 0.085 * dv, -0.004))
          if (i === steps / 2 && fringe > 0.66) {
            const [cx, cy, cz] = pos(u, v)
            const size = 0.031 + 0.026 * hash(x - sx, r + sz)
            b.ball(cx, cy + 0.003, cz, size, size * 0.78, size * 0.91, '#808576')
            if (!snow)
              for (let n = -2; n <= 2; n++) {
                const q = n * 0.014
                b.tri(
                  pos(u + q - 0.008, v - q),
                  pos(u + q + 0.008, v - q),
                  pos(u + q * 1.76, v - q * 1.25, 0.116 + 0.11 * hash(n + sx, r + x)),
                  '#778757',
                )
              }
          }
        }
        b.finish(finish, () => {
          const fan = (p, q) => (forward ? b.tri(center, p, q, water) : b.tri(center, q, p, water))
          if (across) fan(a, bank[0])
          for (let i = 1; i <= steps; i++) fan(bank[i - 1], bank[i])
          if (along) fan(bank[steps], d)
        })
        for (let i = 1; i <= steps; i++) {
          const p = forward ? i - 1 : i,
            q = forward ? i : i - 1
          b.quad(bank[p], lip[p], lip[q], bank[q], snow ? '#bbbbb0' : '#bda970')
          b.quad(lip[p], toe[p], toe[q], lip[q], turf)
        }
        contours?.push(bank)
      }
  }
}
