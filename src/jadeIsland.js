// Qionghua Island and the White Dagoba. Distances are local to the nine-lot
// court. The lake has the same water finish as the surrounding Taiye pool.
import { ancientCypress } from './groves.js'
import { TAU, tone } from './ink.js'
import { land, isPool, grade } from './land.js'

const sides = [-1, 1]
const ivory = '#f2edde',
  limestone = '#dfd7c6',
  shade = '#b9af96',
  bronze = '#866039',
  gold = '#cea354'

// Turn a continuous profile. Draw only exposed surfaces, including the
// undersides of projecting drip edges, instead of capping every ring.
function turn(b, rows, n = 24) {
  const point = ([y, r], j) => [r * Math.sin((TAU * j) / n), y, r * Math.cos((TAU * j) / n)]
  for (let k = 1; k < rows.length; k++) {
    const from = rows[k - 1],
      to = rows[k]
    let a = point(from, 0),
      c = point(to, 0)
    for (let i = 1; i <= n; i++) {
      const d = point(from, i),
        e = point(to, i)
      if (to[1]) b.quad(a, d, e, c, to[2])
      else b.tri(a, d, c, to[2])
      a = d
      c = e
    }
  }
}

// The three folded square terraces return twice at each corner. Use a
// single perimeter for the faces, ledges and chamfers to avoid coplanar caps.
function steppedBase(b) {
  const edge = (w, y) => {
    const pts = []
    for (const [s, c] of [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ])
      for (const [u, v] of [
        [-0.51, 1],
        [0.51, 1],
        [0.51, 0.842],
        [0.842, 0.842],
        [0.842, 0.51],
      ])
        pts.push([w * (c * u + s * v), y, w * (c * v - s * u)])
    return pts
  }
  let rim = edge(0.531, 0.069)
  const course = (w, y, color) => {
    const next = edge(w, y)
    for (let i = 0; i < rim.length; i++) {
      const j = (i + 1) % rim.length
      b.quad(rim[i], rim[j], next[j], next[i], color)
    }
    rim = next
  }
  for (let i = 0; i < 3; i++) {
    const r = 0.531 - 0.054 * i,
      y = 0.069 + 0.121 * i
    if (i) course(r, y, limestone)
    course(r, y + 0.025, limestone)
    course(r - 0.027, y + 0.051, shade)
    course(r - 0.027, y + 0.082, '#e5ddcb')
    course(r - 0.004, y + 0.096, '#c6bca9')
    course(r - 0.004, y + 0.121, ivory)
  }
  for (let i = 0; i < rim.length; i++) b.tri(rim[i], rim[(i + 1) % rim.length], [0, 0.432, 0], limestone)
}

function lotusSeat(b) {
  turn(b, [
    [0.432, 0.38],
    [0.451, 0.384, shade],
    [0.506, 0.3, limestone],
    [0.522, 0.316, shade],
    [0.542, 0.317, ivory],
    [0.565, 0.287, '#cbc2ae'],
    [0.574, 0.298, ivory],
  ])
  for (let i = 0; i < 24; i++)
    b.at(0, 0, 0, (TAU * i) / 24, 1, () => {
      const tip = [0, 0.445, 0.398],
        rib = [0, 0.489, 0.359],
        root = [0, 0.514, 0.311]
      for (const s of sides) {
        const lip = [s * 0.047, 0.451, 0.378],
          waist = [s * 0.042, 0.474, 0.35]
        b.tri(tip, lip, rib, limestone)
        b.tri(lip, waist, rib, ivory)
        b.tri(waist, root, rib, '#e5ddc8')
      }
    })
}

// Profile of the plastered body. The inset follows the same radius at
// each height so the glazed frame hugs the plaster even in side views.
const bowl = [
  [0.574, 0.298],
  [0.59, 0.305],
  [0.63, 0.315],
  [0.701, 0.348],
  [0.79, 0.376],
  [0.891, 0.394],
  [0.985, 0.397],
  [1.069, 0.379],
  [1.145, 0.337],
  [1.214, 0.269],
  [1.259, 0.192],
  [1.284, 0.142],
]
function flameNiche(b) {
  const face = (x, y, lift) => {
    const i = bowl.findIndex(([top]) => top >= y)
    const [lo, a] = bowl[i - 1],
      [hi, d] = bowl[i]
    const r = a + ((d - a) * (y - lo)) / (hi - lo)
    return [x, y, Math.sqrt(r * r - x * x) + lift]
  }
  // Flame lobes, recessed indigo lining and a small gilt knot.
  const profile = [
    [0.106, 0.687],
    [0.105, 0.766],
    [0.107, 0.842],
    [0.132, 0.921],
    [0.101, 0.902],
    [0.095, 0.975],
    [0.064, 0.95],
    [0.061, 1.027],
    [0.033, 1.01],
    [0, 1.098],
  ]
  for (const s of sides) {
    const path = (i, size, depth) => {
      const [x, y] = profile[i]
      return face(s * x * size, 0.867 + (y - 0.867) * size, depth)
    }
    for (let i = 1; i < profile.length; i++) {
      for (const [a, h, c, k, color] of [
        [1, -0.008, 1, 0.015, '#78412c'],
        [1, 0.015, 0.93, 0.024, gold],
        [0.93, 0.024, 0.71, 0.029, '#b13a25'],
        [0.71, 0.029, 0.64, 0.02, '#e3b56b'],
        [0.64, 0.02, 0, 0.023, '#2c5d69'],
      ]) {
        const left = path(i - 1, a, h),
          right = path(i, a, h)
        if (c) b.quad(left, right, path(i, c, k), path(i - 1, c, k), color)
        else b.tri(left, right, path(i, 0, k), color)
      }
    }
    for (const y of [0.83, 0.899]) {
      const pts = [
        [0, y + 0.056],
        [s * 0.04, y],
        [0, y - 0.056],
      ]
      for (let i = 0; i < 2; i++)
        b.beam(face(...pts[i], 0.03), face(...pts[i + 1], 0.03), 0.008, gold, 0.008, 4)
    }
  }
  b.box(0, 0.668, 0.333, 0.233, 0.026, 0.073, '#a54128', false)
  b.box(0, 0.692, 0.34, 0.25, 0.012, 0.076, gold, false)
}

function parasol(b) {
  turn(
    b,
    [
      [0, 0.074],
      [0.044, 0.207, '#67452a'],
      [0.063, 0.215, bronze],
      [0.066, 0.227, '#a36e35'],
      [0.08, 0.226, gold],
      [0.108, 0.105, '#bc8c49'],
      [0.14, 0.073, bronze],
      [0.153, 0.141, '#765439'],
      [0.169, 0.142, gold],
      [0.19, 0.088, '#af7937'],
      [0.226, 0.051, gold],
      [0.239, 0.056, bronze],
      [0.249, 0, gold],
    ],
    28,
  )
  for (let i = 0; i < 14; i++)
    b.at(0, 0, 0, (i * TAU) / 14, 1, () => {
      b.beam([0, 0.118, 0.092], [0, 0.08, 0.224], 0.004, '#d7ac56', 0.007, 4)
      b.beam([0, 0.055, 0.206], [0, 0.008, 0.206], 0.004, bronze)
      b.beam([0, 0.011, 0.206], [0, -0.028, 0.206], 0.01, bronze, 0.023, 7)
      b.ball(0, -0.034, 0.206, 0.009, 0.014, 0.009, gold)
    })
  for (const s of sides) {
    b.beam([0, 0.246, 0], [s * 0.071, 0.269, 0], 0.015, gold, 0.012, 6)
    b.beam([s * 0.071, 0.269, 0], [s * 0.094, 0.321, 0], 0.012, gold, 0.002, 6)
  }
  b.ball(0, 0.302, 0, 0.044, 0.049, 0.044, gold)
  b.beam([0, 0.338, 0], [0, 0.394, 0], 0.022, '#b07b3d', 0.003, 8)
}

function whiteTower(b) {
  b.part('base', () => {
    // Continue the masonry down into the sloping back of the islet.
    b.box(0, -0.22, 0, 1.091, 0.22, 1.081, '#a39a83', false)
    b.box(0, 0, 0, 1.119, 0.071, 1.106, '#baaf95', '#635948')
    steppedBase(b)
    lotusSeat(b)
  })
  b.part('wall', () => {
    const start = b.v.length
    turn(
      b,
      bowl.map(([y, r]) => [y, r, y < 0.7 ? '#e5decd' : '#f6f2e6']),
      32,
    )
    b.round(start, 0, 0.944, 0, 0.397, 0.43, 0.397, 0.63)
    turn(b, [
      [1.284, 0.142],
      [1.294, 0.19, shade],
      [1.313, 0.198, ivory],
      [1.343, 0.157, limestone],
      [1.354, 0.157, shade],
      [1.386, 0.22, limestone],
      [1.409, 0.22, ivory],
      [1.409, 0.178, limestone],
    ])
  })
  b.part('window', () => flameNiche(b))
  const step = 0.062
  b.part('wall', () => {
    const rings = [[0, 0.178]]
    for (let j = 0; j < 13; j++) {
      const y = step * j,
        r = 0.178 - j * 0.008
      rings.push(
        [y + 0.03, r - 0.007, limestone],
        [y + 0.039, r + 0.012, '#b5aa95'],
        [y + 0.054, r + 0.012, ivory],
        [y + step, r - 0.008, '#d1c6b0'],
      )
    }
    b.at(0, 1.409, 0, 0, 1, () => turn(b, rings, 20))
  })
  b.at(0, 1.409 + step * 13, 0, 0, 1, () => b.part('roof', () => parasol(b)))
}

// The approach rises from the shore to a landing at the foot of the
// stairs. Its barrel vault is open right through above the water plane.
function approach(b) {
  const deck = (i) => 0.219 - 0.154 * (i / 12) ** 2
  const point = (s, i, y) => [s * 0.188, y, 0.604 + i * 0.065]
  for (let i = 0; i < 12; i++) {
    const arch = (s, j) => point(s, j, Math.max(0, 0.125 - 0.158 * ((j - 6) / 5.1) ** 2))
    const upper = (s, j) => point(s, j, deck(j))
    b.quad(upper(-1, i), upper(1, i), upper(1, i + 1), upper(-1, i + 1), i % 3 ? limestone : '#d4c8b1')
    b.quad(arch(-1, i), arch(1, i), arch(1, i + 1), arch(-1, i + 1), '#756958')
    for (const s of sides) {
      b.quad(arch(s, i), upper(s, i), upper(s, i + 1), arch(s, i + 1), i % 2 ? shade : '#c6bba2')
      b.line(arch(s, i), upper(s, i), '#948768')
      if (i % 2 === 0) {
        for (const y of [0.023, 0.109])
          b.beam(point(s, i, deck(i) + y), point(s, i + 2, deck(i + 2) + y), 0.015, limestone, 0.015, 4)
        b.beam(point(s, i, deck(i)), point(s, i, deck(i) + 0.144), 0.019, limestone, 0.016, 6)
        b.ball(...point(s, i, deck(i) + 0.15), 0.023, 0.03, 0.023, ivory)
      }
    }
  }
  b.box(0, 0, 1.414, 0.415, 0.064, 0.062, shade, false)
  b.box(0, 0, 1.461, 0.432, 0.032, 0.031, limestone, false)
  for (let i = 0; i < 5; i++)
    b.box(0, 0, 0.421 + 0.041 * i, 0.381, 0.291 - 0.014 * i, 0.041, limestone, '#655947')
}

function stoneLantern(b, light) {
  b.part('lantern', () => {
    b.box(0, 0, 0, 0.115, 0.042, 0.115, shade, false)
    b.beam([0, 0.04, 0], [0, 0.17, 0], 0.042, limestone, 0.026, 8)
    b.box(0, 0.156, 0, 0.123, 0.024, 0.123, '#a79473', false)
    b.finish(2, () => b.box(0, 0.18, 0, 0.081, 0.105, 0.081, tone(light, '#d3aa70', '#ffdc8b'), false))
    for (const x of sides)
      for (const z of sides) b.box(x * 0.039, 0.18, z * 0.039, 0.014, 0.106, 0.014, bronze, false)
    b.beam([0, 0.285, 0], [0, 0.337, 0], 0.093, '#758377', 0.021, 8)
    b.ball(0, 0.344, 0, 0.021, 0.027, 0.021, gold)
    b.lamp(0, 0.23, 0, 0.46)
  })
}

// Keep the nine lots editable when the tower is removed. While it stands,
// render the lake right up to its actual rockwork instead of a square lawn.
export function inTaiye(p) {
  return (
    land.city === 'shuntian' &&
    land.survey === 1 &&
    p?.landmark === 'beihai' &&
    p.x === -8 &&
    p.r === -10 &&
    p.plaza
  )
}
export function islandLanding(m) {
  if (!inTaiye(m['-8,-10'])) return null
  return isPool(-8, -8) && isPool(-8, -7) && m['-8,-6']?.t === 'lane' && !grade(-8, -6) ? 'bridge' : 'island'
}

export function jadeIsland(b, light) {
  const lake = inTaiye(b.site)
  const n = 56
  const contour = (j, y, r, rough) => {
    const a = (j * TAU) / n
    const ripple = 1 + rough * (0.083 * Math.sin(a * 3 + 0.4) + 0.042 * Math.cos(a * 5))
    return [Math.cos(a) * r * ripple, y, Math.sin(a) * r * ripple * 0.91 - 0.052]
  }
  b.part('base', () => {
    if (!lake)
      b.finish(4, () => {
        for (let i = 0; i < n; i++)
          b.tri([0, 0.039, 0], contour(i, 0.039, 1.37, 0.57), contour(i + 1, 0.039, 1.37, 0.57), '#54988b')
      })
    for (let i = 0; i < n; i++) {
      const pair = (h, r, k) => [contour(i, h, r, k), contour(i + 1, h, r, k)]
      const [a, d] = pair(0.039, 1.37, 0.57),
        [c, f] = pair(0.066, 1.414, 0.57)
      if (!lake) {
        b.quad(a, d, f, c, i % 3 ? shade : '#c8b89c')
        b.quad(c, f, [f[0], 0, f[2]], [c[0], 0, c[2]], '#9f957e')
      }
      const [p, q] = pair(lake ? -0.01 : 0.022, lake ? 1.12 : 0.99, 1),
        [u, v] = pair(0.13, 0.905, 1),
        [s, t] = pair(0.22, 0.798, 0.45)
      b.quad(p, q, v, u, i % 3 ? '#716f56' : '#89816a')
      b.quad(u, v, t, s, i % 5 ? '#758355' : '#898e5d')
      b.tri(s, t, [0, 0.22, 0], '#919866')
      if (i % 13 < 4 && (a[2] < 0 || Math.abs(a[0]) > 0.38)) {
        // Short reed groups on the far lip break the regular embankment.
        for (let j = -3; j <= 3; j++) {
          const [x, , z] = contour(
            i + j * 0.139,
            0,
            (lake ? 1.092 : 1.328) + Math.sin(i + j) * 0.016,
            lake ? 1 : 0.57,
          )
          const base = lake ? 0 : 0.038
          b.tri(
            [x - 0.011, base, z],
            [x + 0.012, base, z + 0.012],
            [x + j * 0.011, 0.09 + b.rand() * 0.102, z + 0.03],
            j % 2 ? '#747c4c' : '#566843',
          )
        }
      }
      if (p[2] < 0 || Math.abs(p[0]) > 0.275) {
        const height = 0.055 + b.rand() * 0.081
        if (i % 7 > 2) b.ball(p[0], 0.069, p[2], 0.111, height, 0.106, i % 2 ? '#647064' : '#8a928b', 0.26)
        if (i % 9 < 5)
          b.ball(u[0], 0.136, u[2], 0.106, height * 0.76, 0.096, i % 2 ? '#61764c' : '#77884a', 0.22)
      }
    }
    approach(b)
  })
  b.part('finish', () => {
    for (const [x, z, k] of [
      [-0.753, -0.079, 0.85],
      [-0.401, -0.669, 0.74],
      [0.662, -0.347, 0.75],
      [0.724, 0.179, 0.49],
    ])
      b.at(x, 0.133, z, x * 3, k, () => ancientCypress(b, 0))
  })
  for (const s of sides) b.at(s * 0.187, 0.064, 1.384, 0, 1, () => stoneLantern(b, light))
  b.at(0, 0.22, -0.15, 0, 1, () => whiteTower(b))
}
