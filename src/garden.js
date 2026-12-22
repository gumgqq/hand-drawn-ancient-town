import { spray } from './botany.js'
import { TAU } from './ink.js'
import { orchard } from './groves.js'

// Two silhouettes drawn together. Each row pairs an outer crag with the
// lip of the opening, then gives the local setback and half thickness.
// Both faces roll into the same edges, including the throat of the hole.
// prettier-ignore
const limestone = [
  [-119, 709, -32, 418, -11,  66],
  [ -71, 682, -20, 414,   4,  63],
  [ -66, 633, -10, 407,  15,  81],
  [ -83, 592,   6, 403,   1,  74],
  [  -4, 568,  26, 413, -18,  78],
  [  15, 517,  42, 417, -10,  71],
  [ 100, 484,  66, 411,   8,  69],
  [ 162, 555,  84, 402,   4,  78],
  [ 209, 520,  98, 382,  20,  72],
  [ 193, 472, 103, 368,  15,  67],
  [ 245, 418,  97, 346,   2,  72],
  [ 227, 374,  89, 327, -16,  58],
  [ 165, 321, 101, 304, -10,  53],
  [ 160, 254,  91, 282, -27,  62],
  [ 240, 230,  86, 271, -13,  81],
  [ 265, 182,  66, 254,  20,  77],
  [ 231, 123,  41, 237,  39,  84],
  [ 303,  57,  37, 212,  28,  91],
  [ 286,   2,  22, 204,   1, 128],
  [ 141,  12,  -1, 211, -21, 147],
  [  14,  -9,  -9, 229, -33, 134],
  [-104,  -6, -17, 252, -17, 132],
  [-139,  61, -33, 265,  10, 106],
  [-101,  96, -51, 269,  17, 103],
  [-114, 145, -72, 278,  33,  95],
  [-225, 186, -77, 298,   8,  94],
  [-252, 283, -73, 314, -11,  75],
  [-189, 305, -80, 331, -16,  85],
  [-156, 370, -85, 359, -30,  66],
  [-207, 404, -78, 378, -22,  77],
  [-269, 513, -70, 386,  -4,  92],
  [-238, 569, -69, 398,  16,  90],
  [-195, 558, -66, 407,  23,  87],
  [-148, 588, -51, 415,   9,  97],
  [-167, 677, -40, 419,  -8,  78],
]

const profile = [
  [0, 0],
  [0.041, 0.48],
  [0.16, 0.81],
  [0.37, 1],
  [0.62, 0.91],
  [0.826, 0.77],
  [0.96, 0.53],
  [1, 0],
]
const washes = ['#80867b', '#90998c', '#9aa496', '#96a295', '#86968c', '#76877f', '#63756d']

function crag([x, y, u, v, z, depth], i, side) {
  const prev = limestone[(i + limestone.length - 1) % limestone.length],
    next = limestone[(i + 1) % limestone.length]
  const carve = (j) => prev[j] + next[j] - 2 * limestone[i][j]
  return profile.map(([t, f], j) => {
    // Undercut the lip and offset the folds of rock on its two faces.
    const fold = 0.89 + 0.09 * Math.sin(1.7 * i + 0.58 * j * side) + 0.065 * Math.cos(i * 0.87 - j * 1.5)
    const drift = f * Math.sin(i * 0.93 + j * side)
    return [
      (x + t * (u - x) + (0.124 + 0.18 * f) * carve(0) * (1 - t) + 3 * drift) / 1000,
      (y + t * (v - y) + (0.124 + 0.18 * f) * carve(1) * (1 - t) - 4 * drift) / 1000,
      (z * (1 - t) + side * f * depth * fold) / 1000,
    ]
  })
}

// Small mats have irregular scalloped edges, with their skirts embedded
// in the stone. No separate sphere for each sunlit patch of moss.
function moss(b, x, y, z, w) {
  const start = b.v.length
  const edge = (i, h) => {
    const a = (i * TAU) / 7 + h * 0.21
    const radius = w * (1.04 + 0.17 * Math.cos(3 * a + x * 6) - h * 0.35)
    return [
      x + radius * Math.cos(a),
      y + w * (0.53 * h - 0.34 + 0.075 * Math.sin(2 * a)),
      z + radius * 0.76 * Math.sin(a),
    ]
  }
  for (let i = 0; i < 7; i++) {
    const a = edge(i, 1),
      c = edge(i + 1, 1)
    b.quad(edge(i, 0), edge(i + 1, 0), c, a, '#627554')
    b.tri(edge(i, 0), [x, y - w * 0.4, z], edge(i + 1, 0), '#526943')
    b.tri(a, c, [x, y + w * 0.49, z], i % 2 ? '#819055' : '#74864c')
  }
  b.round(start, x, y, z, w, w * 0.5, w * 0.76, 0.57)
}

export function lakeStone(b) {
  for (const side of [-1, 1]) {
    const face = limestone.map((s, i) => crag(s, i, side))
    const start = b.v.length
    for (let i = 0; i < face.length; i++) {
      const a = face[i],
        c = face[(i + 1) % face.length]
      for (let j = 0; j < washes.length; j++) {
        const shade = 0.98 + 0.076 * Math.sin(1.87 * i + j * 0.6)
        if (side > 0) b.quad(a[j], a[j + 1], c[j + 1], c[j], washes[j], shade)
        else b.quad(a[j], c[j], c[j + 1], a[j + 1], washes[j], shade)
      }
      // Only the deepest creases carry ink. The ridges take their value
      // from the shaded surface so the stone stays quiet at night.
      if (i % 5 === 2) b.path(a.slice(1, 4), '#707e74')
      if (i % 7 === 3) b.path(a.slice(4, 7), '#66776e')
    }
    b.round(start, 0, 0.33, 0, 0.43, 0.47, 0.117, 0.53)
  }
  // Flat moss cushions tucked into shelves and the damp foot of the stone.
  // prettier-ignore
  for (const [x, y, z, w] of [
    [-0.22, 0.548, 0.017, 0.048], [-0.171, 0.56, 0.023, 0.036],
    [0.069, 0.492, 0.007, 0.043], [0.101, 0.486, 0.015, 0.029],
    [0.207, 0.215, 0.012, 0.049], [-0.189, 0.309, -0.016, 0.035],
    [-0.179, 0.029, 0.009, 0.105], [-0.09, 0.018, 0.074, 0.091],
    [0.088, 0.021, 0.102, 0.088], [0.22, 0.03, 0.079, 0.102],
    [0.199, 0.024, -0.102, 0.079], [-0.054, 0.026, -0.116, 0.104],
  ]) moss(b, x, y, z, w)
  for (const [x, z, a] of [
    [-0.183, 0.055, 2.6],
    [-0.11, -0.084, 3.1],
    [0.206, 0.1, 0.59],
  ])
    spray(b, x, 0.044, z, a, 0.109, '#697e45', 7)
}

export function floweringPeach(b) {
  orchard(b, 'peach', 0)
}
