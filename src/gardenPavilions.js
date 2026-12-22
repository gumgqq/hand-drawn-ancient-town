// A bay, column and rafter share the same tangent plane. For the round roof
// the tiles curve through each bay, with no hip or upturn at a column.
import { TAU, tone } from './ink.js'
import { lantern } from './craft.js'
import { roofCrown } from './finishes.js'

const timber = '#95402a',
  umber = '#673626',
  blue = '#385b5a',
  brass = '#c79854'
const stone = '#c3b69c',
  hem = '#d5c7a6'
const paper = tone({ night: false }, '#b89061', '#ffe1a3')
const sides = [-1, 1]

function foot(b, n, r, y, h, end, hue) {
  const vertex = (i, d, v) => {
    const a = (TAU * (i - 0.5)) / n
    return [d * Math.sin(a), v, d * Math.cos(a)]
  }
  for (let i = 0; i < n; i++) {
    const l = vertex(i, end, y + h),
      u = vertex(i + 1, end, y + h)
    b.quad(vertex(i, r, y), vertex(i + 1, r, y), u, l, hue)
    b.tri(l, u, [0, y + h, 0], hue)
    b.line(l, u, '#827057')
  }
}

function canopy(b, n, round, tile, border, level, last) {
  const eave = 0.53 + level * 0.209
  const height = last ? (n === 4 ? 0.292 : 0.318) : 0.171
  const radius = ((n === 4 ? 0.421 : 0.476) - level * 0.055) * (round ? 1.04 : 1)
  const half = Math.PI / n
  const tiles = n === 8 ? 4 : 6
  const wash = [0.99, 1.055, 0.94, 1]
  const cap = last ? 0.026 : 0.196
  const p = (t, j, dy = 0) => {
    const u = (j * 2) / tiles - 1
    const r = cap + (radius - cap) * t
    const lift = round ? 0 : (n === 4 ? 0.078 : 0.055) * t * t * u ** 4
    const y = eave + height * (1 - t) ** 1.83 + dy + lift
    return round ? [r * Math.sin(half * u), y, r * Math.cos(half * u)] : [u * r * Math.tan(half), y, r]
  }
  b.finish(3, () => {
    for (let i = 0; i < n; i++)
      b.at(0, 0, 0, (TAU * i) / n, 1, () => {
        for (let j = 0; j < tiles; j++) {
          const tint = 0.98 + 0.051 * Math.sin(i * 8 + j * 14)
          // Each pan rolls up into its own narrow cap tile. Join the
          // surfaces so a grazing view sees no gaps or overlapping seams.
          const row = (t) => [
            p(t, j),
            p(t, j + 0.38),
            p(t, j + 0.5, 0.0005 + 0.0038 * t),
            p(t, j + 0.62),
            p(t, j + 1),
          ]
          let prev = row(0)
          for (const t of [0.19, 0.425, 0.7, 1]) {
            const next = row(t)
            for (let k = 0; k < 4; k++)
              b.quad(prev[k], next[k], next[k + 1], prev[k + 1], tile, tint * wash[k])
            prev = next
          }
          const l = prev[0],
            r = prev[4]
          const a = p(1, j, -0.013),
            c = p(1, j + 1, -0.013)
          b.tri(prev[1], prev[2], prev[3], border)
          b.quad(l, r, c, a, border)
          b.quad(a, c, p(1, j + 1, -0.027), p(1, j, -0.027), '#764331')
          b.line(l, r, border)
          b.line(p(1, j, -0.022), p(1, j + 1, -0.022), '#9f7951')
          if (n === 6 && !round) {
            // A shaded soffit and a short painted rafter under the tile.
            const tail = (j, h) => [((2 * j) / tiles - 1) * 0.26 * Math.tan(half), eave - h, 0.26]
            const u = p(1, j, -0.027),
              v = p(1, j + 1, -0.027)
            b.quad(u, v, tail(j + 1, 0.012), tail(j, 0.012), '#774633')
            b.line(u, tail(j, 0.013), '#986344')
          }
        }
        if (!round) {
          // A continuous hip rises gently past the corner of the roof.
          // The cross-section narrows at both the crown and the curved tip.
          const ridge = (t, over, dy, w) => {
            const [x, y, z] = p(t, 0)
            return [-Math.tan(half) * (z + over), y + dy, z + over, w]
          }
          const hip = [
            ridge(0, 0, 0, 0.005),
            ridge(0.19, 0, 0, 0.009),
            ridge(0.425, 0, 0, 0.011),
            ridge(0.7, 0, 0, 0.012),
            ridge(1, 0, 0, 0.014),
            ridge(1, 0.014, 0.009, 0.011),
            ridge(1, 0.021, 0.024, 0.006),
            ridge(1, 0.022, 0.032, 0.001),
          ]
          const lip = (i, s) => {
            const [x, y, z, w] = hip[i]
            return [x + s * w * Math.cos(half), y + w * (s ? -0.44 : 1.22), z + s * w * Math.sin(half)]
          }
          for (let k = 1; k < hip.length; k++) {
            for (const s of sides)
              b.quad(lip(k - 1, s), lip(k - 1, 0), lip(k, 0), lip(k, s), border, 1 + s * 0.08)
            if (k > 4) b.quad(lip(k - 1, -1), lip(k - 1, 1), lip(k, 1), lip(k, -1), border)
          }
          b.tri(lip(7, -1), lip(7, 0), lip(7, 1), border)
          const [x, y, z] = p(1, 0)
          b.beam([x * 0.73, y - 0.085, z * 0.73], [x, y - 0.021, z], 0.013, timber, 0.009, 4)
        }
      })
  })
  if (last) {
    roofCrown(b, eave + height, 0.89)
  } else {
    const y = eave + 0.116
    foot(b, n, 0.238 / Math.cos(half), y, 0.084, 0.234 / Math.cos(half), timber)
    for (let i = 0; i < n; i++)
      b.at(0, y, 0, (TAU * i) / n, 1, () => {
        const w = 0.452 * Math.tan(half)
        b.box(0, 0.018, 0.24, w, 0.042, 0.012, blue, false)
        b.line([-w / 2, 0.026, 0.248], [w / 2, 0.026, 0.248], brass)
        for (const side of sides) b.box(w * side * 0.41, 0.034, 0.248, 0.031, 0.05, 0.048, timber, false)
      })
  }
}

// Folding screens inside the colonnade, with a solid skirt below the lattice.
function screen(b, w, z) {
  b.box(0, 0.084, z, w + 0.005, 0.373, 0.016, '#7d3824', false)
  const count = w < 0.24 ? 2 : 4
  const d = w / count
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * d - w / 2
    b.finish(2, () => b.box(x, 0.195, z + 0.009, d - 0.016, 0.204, 0.006, paper, false))
    b.line([x, 0.196, z + 0.014], [x, 0.396, z + 0.014], umber)
    for (const y of [0.226, 0.362]) b.line([x - d * 0.43, y, z + 0.014], [x + d * 0.43, y, z + 0.014], umber)
    b.box(x, 0.109, z + 0.008, d - 0.018, 0.059, 0.009, timber, '#643424')
  }
}

// Successive courses share one circular profile. Stone stools have a
// rounded belly; the column foot and table pedestal have a narrow waist.
function carved(b, x, z, rows, n) {
  const point = (i, j) => {
    const [h, r] = rows[i],
      a = (TAU * j) / n
    return [x + r * Math.sin(a), h, z + r * Math.cos(a)]
  }
  for (let i = 1; i < rows.length; i++) {
    const [, r, color] = rows[i]
    for (let j = 0; j < n; j++) {
      const a = point(i - 1, j),
        c = point(i - 1, j + 1),
        d = point(i, j)
      if (r) b.quad(a, c, point(i, j + 1), d, color)
      else b.tri(a, c, d, color)
    }
  }
}

function bay(b, halfWidth, depth, closed, entry) {
  const w = 2 * halfWidth,
    x = -halfWidth,
    z = depth
  const post = b.v.length
  b.beam([x, 0.11, z], [x, 0.467, z], 0.022, timber, 0.019, 8)
  b.round(post, x, 0.28, z, 0.022, 0.59, 0.022, 0.85)
  if (!closed)
    carved(
      b,
      x,
      z,
      [
        [0.083, 0.036],
        [0.097, 0.036, '#938571'],
        [0.101, 0.028, stone],
        [0.113, 0.032, '#ad9e85'],
        [0.121, 0.025, stone],
        [0.121, 0, '#938571'],
      ],
      8,
    )
  else b.beam([x, 0.081, z], [x, 0.122, z], 0.036, '#948774', 0.03, 8)
  b.box(x, 0.413, z, 0.072, 0.039, 0.07, '#99462f', false)
  b.box(x, 0.45, z, 0.111, 0.028, 0.101, blue, false)
  b.box(0, 0.464, z, w + 0.016, 0.055, 0.046, blue, false)
  b.box(0, 0.448, z, w, 0.018, 0.053, '#713625', false)
  b.line([x, 0.474, z + 0.025], [-x, 0.474, z + 0.025], brass)
  b.box(0, 0.513, z, w, 0.021, 0.092, '#85432c', false)
  for (const s of sides) {
    // Concave brackets return to the column rather than ending in a blade.
    const curve = [
      [s * (halfWidth - 0.013), 0.364, z + 0.008],
      [s * (halfWidth - 0.033), 0.376, z + 0.008],
      [s * (halfWidth - 0.036), 0.402, z + 0.008],
      [s * (halfWidth - 0.058), 0.421, z + 0.008],
      [s * (halfWidth - 0.082), 0.425, z + 0.008],
      [s * (halfWidth - 0.094), 0.45, z + 0.008],
    ]
    for (let j = 1; j < curve.length; j++)
      b.tri([s * halfWidth, 0.45, z + 0.008], curve[j - 1], curve[j], timber)
    b.path(curve, '#ad7240')
  }
  if (closed) screen(b, w * 0.691, depth * 0.69)
  if (entry) return
  b.box(0, 0.161, z, w, 0.019, 0.045, '#85442c', false)
  b.beam([x, 0.181, z], [-x, 0.181, z], 0.012, '#a45934', 0.012, 6)
  b.line([x, 0.164, z + 0.023], [-x, 0.164, z + 0.023], '#73432e')
  b.box(0, 0.102, z, w, 0.013, 0.027, umber, false)
  const count = w > 0.4 ? 5 : 3
  for (let i = 1; i < count; i++) b.box(w * (i / count - 0.5), 0.091, z, 0.012, 0.072, 0.016, timber, false)
}

export function pavilion(b, { n, tile, border, tiers = 1, round = false, closed = false, tea = false }) {
  const half = Math.PI / n,
    depth = n === 4 ? 0.228 : 0.275
  const steps = round ? n * 3 : n
  const base = (depth + 0.052) / Math.cos(half)
  foot(b, steps, base, 0, 0.052, base - 0.008, '#a29279')
  foot(b, steps, base + 0.006, 0.052, 0.032, base + 0.009, stone)
  foot(b, steps, base - 0.026, 0.084, 0.004, base - 0.026, hem)
  for (let i = 0; i < n; i++) {
    b.at(0, 0, 0, (TAU * i) / n, 1, () => bay(b, depth * Math.tan(half), depth, closed, i % (n / 2) === 0))
  }
  if (closed) b.lamp(0, 0.305, 0, 0.56 * b.scale)
  else {
    b.beam([0, 0.433, 0], [0, 0.83, 0], 0.003, '#67422f', 0.003, 4)
    lantern(b, 0, 0.435, 0, 0.55)
  }
  if (tea) {
    carved(
      b,
      0,
      0,
      [
        [0.088, 0.049],
        [0.1, 0.048, '#938774'],
        [0.111, 0.031, stone],
        [0.148, 0.029, '#90816f'],
        [0.171, 0.046, '#aa9e89'],
        [0.171, 0.086, '#82715f'],
        [0.185, 0.092, '#aa9e89'],
        [0.193, 0.086, stone],
        [0.193, 0, hem],
      ],
      12,
    )
    for (const s of sides) footSeat(b, s)
    const clay = '#854833'
    b.ball(0, 0.211, 0, 0.024, 0.019, 0.024, '#75402b')
    b.beam([0.013, 0.207, 0], [0.031, 0.219, 0], 0.01, clay, 0.006)
    b.beam([0.031, 0.218, 0], [0.036, 0.23, 0], 0.006, clay, 0.005)
    b.beam([0, 0.226, 0], [0, 0.231, 0], 0.018, clay, 0.012, 7)
    b.ball(0, 0.234, 0, 0.006, 0.005, 0.006, '#693d28')
    const handle = [
      [-0.016, 0.222, 0],
      [-0.031, 0.221, 0],
      [-0.032, 0.21, 0],
      [-0.018, 0.202, 0],
    ]
    for (let i = 1; i < handle.length; i++) b.beam(handle[i - 1], handle[i], 0.003, clay, 0.003, 4)
  }
  for (let level = 0; level < tiers; level++) {
    b.part('roof', () => canopy(b, n, round, tile, border, level, level === tiers - 1))
  }
}

function footSeat(b, s) {
  carved(
    b,
    s * 0.152,
    0,
    [
      [0.088, 0.035],
      [0.096, 0.036, '#877962'],
      [0.102, 0.031, stone],
      [0.123, 0.042, '#9e9078'],
      [0.146, 0.037, '#b5aa92'],
      [0.15, 0.031, '#978775'],
      [0.157, 0.045, '#c1b499'],
      [0.166, 0.044, stone],
      [0.169, 0, hem],
    ],
    9,
  )
  carved(
    b,
    s * 0.051,
    0.019,
    [
      [0.193, 0.008],
      [0.198, 0.008, '#699388'],
      [0.21, 0.015, '#a3b8a1'],
      [0.21, 0.012, '#e4dfb7'],
      [0.209, 0, '#926036'],
    ],
    7,
  )
}
