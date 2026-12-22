import { banks, rippleAt } from './qiantang.js'
import { hash } from './land.js'

// The river, the bay and the boats all use one level, including at the rim.
export const waterLevel = -0.163
export const shoreToe = waterLevel - 0.009

function margin(x, side) {
  return banks(x)[side === -1 ? 0 : 1] - side * rippleAt(x)
}

// Walk the *actual* perimeter, including its irregularities. From the
// east coast it passes through water twice before reaching the west.
// Join the four land endpoints to the river banks before triangulation.
export function cutEstuary(points) {
  const wet = ([x, , z]) => z > margin(x, -1) && z < margin(x, 1)
  const a = points.findIndex(wet) - 1
  const d = points.findLastIndex(wet) + 1
  const b = points.findIndex((p, i) => i > a && !wet(p))
  const c = points.findLastIndex((p, i) => i < d && !wet(p))
  const run = (start, end, side) => {
    const path = [points[start]]
    const from = points[start][0],
      to = points[end][0]
    const steps = Math.ceil((to - from) * 8)
    for (let j = 1; j < steps; j++) {
      const x = from + ((to - from) * j) / steps
      path.push([x, 0, margin(x, side)])
    }
    path.push(points[end])
    return path
  }
  const north = run(d, a, -1),
    south = run(c, b, 1)
  return {
    banks: [north, south],
    ground: [
      [...points.slice(0, a), ...north.slice().reverse(), ...points.slice(d + 1)],
      [...points.slice(b, c), ...south.slice(0, -1)],
    ],
    opening: (i) => (i >= a && i < b) || (i >= c && i < d),
  }
}

function reedBed(b, x, z, k) {
  const h = hash(k, 141)
  for (let j = 0; j < 9; j++) {
    const a = hash(k, j) * 6.283,
      length = (0.11 + 0.19 * h) * (0.38 + 0.62 * hash(j, k))
    const dx = length * 0.53 * Math.cos(a),
      dz = length * 0.58 * Math.sin(a)
    const foot = [x + dx * 0.4, -0.04, z + dz * 0.3],
      tip = [x + dx, length + 0.035, z + dz]
    const leaf = (s) => [
      foot[0] + dx * 0.26 + s * 0.013,
      0.035 + length * 0.6,
      foot[2] + dz * 0.25 + s * 0.009,
    ]
    b.quad(foot, leaf(-1), tip, leaf(1), j % 2 ? '#788452' : '#9a995b')
    if (j % 4 === 0)
      b.beam(tip, [tip[0] + dx * 0.15, tip[1] + 0.066, tip[2] + dz * 0.13], 0.009, '#d4c498', 0.004, 4)
  }
}

// The water itself is the continuous sea plane. Only the slopes, stones
// and grasses are modelled here. The last few sections taper into the
// same wet-sand skirt used around the rest of the board.
export function tidalReach(b, contours, paths, rim) {
  for (const [side, path] of [
    [-1, paths[0]],
    [1, paths[1]],
  ]) {
    // Match the end skirt to the exact vertex of the outer sand lip.
    const joins = [path[0], path.at(-1)].map((anchor) => [anchor, ...rim(anchor)])
    let last
    const contour = []
    for (let j = 0; j < path.length; j++) {
      const foot = path[j],
        [x, , z] = foot
      const i = Math.round(x * 8)
      const blend = Math.min(j, path.length - 1 - j, 5) / 5
      const rock = side < 0 && x > -0.3 && x < 12.6
      const w = rock ? 0.087 : 0.12 + 0.04 * Math.sin(0.923 * x + side)
      const crest = rock ? 0.09 : 0.018
      const delta = margin(x + 0.05, side) - margin(x - 0.05, side)
      const slope = delta * 10
      const scale = 1 / Math.hypot(1, slope)
      const [anchor, sand, edge] = joins[Number(j > path.length / 2)]
      const pt = (offset, y, end) => [
        x + side * slope * scale * offset * blend + (end[0] - anchor[0]) * (1 - blend),
        y * blend + end[1] * (1 - blend),
        z - side * scale * offset * blend + (end[2] - anchor[2]) * (1 - blend),
      ]
      const toe = pt(rock ? 0.052 : 0.15, shoreToe, edge)
      const mid = pt(rock ? 0.032 : 0.074, rock ? 0.047 : -0.038, sand)
      const back = [x, crest * blend, z]
      const heel = [x, -0.016, z + side * w * blend]
      const row = [toe, mid, back, heel]
      contour.push(toe)
      if (last) {
        const tint = hash(Math.floor(i / 3), 13)
        b.quad(last[0], toe, mid, last[1], rock ? '#807c65' : '#ada074', 0.83 + 0.13 * tint)
        b.quad(last[1], mid, back, last[2], rock ? '#b4ab91' : '#c4ab75', 0.92 + 0.08 * tint)
        b.quad(last[2], back, heel, last[3], rock ? '#a49880' : '#949963')
        if (rock && i % 3 === 0) b.path([toe, mid, back], '#827860')
      }
      if (!rock && blend === 1) {
        const n = hash(i, side * 16)
        if (n > 0.72) b.ball(x, 0.005, z - side * 0.02, 0.064 + n * 0.049, n * 0.057, 0.076, '#8e907b', 0.23)
        if (n > 0.49 && Math.sin(x * 0.93 + side) > 0.08) reedBed(b, x, z + side * 0.038, i)
      }
      last = row
    }
    contours?.push(contour)
  }
}
