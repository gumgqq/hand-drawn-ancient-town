import { TAU } from './ink.js'

// Round outlines for small ornaments. Colour the lower half like a second wash.
export function oval(b, x, y, z, w, h, d, c, n = 10) {
  const start = b.v.length
  const p = (i, j) => {
    const a = (TAU * i) / n,
      t = (Math.PI * (j - 2)) / 4
    return [x + w * Math.cos(t) * Math.cos(a), y + h * Math.sin(t), z + d * Math.cos(t) * Math.sin(a)]
  }
  for (let i = 0; i < n; i++) {
    b.tri(p(i, 0), p(i, 1), p(i + 1, 1), c, 0.76)
    b.quad(p(i, 1), p(i, 2), p(i + 1, 2), p(i + 1, 1), c, 0.91)
    b.quad(p(i, 2), p(i, 3), p(i + 1, 3), p(i + 1, 2), c)
    b.tri(p(i, 3), p(i, 4), p(i + 1, 3), c, 1.09)
  }
  b.round(start, x, y, z, w, h, d)
}

// A tilted, gently bowed paper canopy. Paint the plum branch in the same
// surface coordinates, so the petals follow the ribs when viewed from below.
export function paperShade(b, x, y, z, r, lift, c, lean = 0) {
  const n = 24,
    dark = '#57352e',
    trim = '#f0cc84'
  const p = (u, v, f = 0) => [
    x + r * u,
    y - lift * (0.42 * Math.hypot(u, v) + 0.58 * (u * u + v * v)) + lean * v + r * f,
    z + r * v,
  ]
  const rim = (i, k, f) => p(k * Math.cos((i * TAU) / n), k * Math.sin((i * TAU) / n), f)
  for (let i = 0; i < n; i++) {
    const wedge = (a, d, h, k) => b.quad(rim(i, a), rim(i, d), rim(i + 1, d), rim(i + 1, a), h, k)
    b.tri(p(0, 0), rim(i, 0.41), rim(i + 1, 0.41), c, 0.84)
    for (const [a, d] of [
      [0.41, 0.72],
      [0.72, 0.923],
    ])
      wedge(a, d, c, 1 - 0.055 * (i % 2))
    wedge(0.923, 0.949, trim, 0.93)
    wedge(0.949, 1, c, 0.62)
    b.path([p(0, 0), rim(i, 0.41), rim(i, 0.72), rim(i, 1)], i % 2 ? '#d39966' : '#975837')
    b.line(rim(i, 1), rim(i + 1, 1), dark)
    b.line(rim(i, 0.97), rim(i, 1.025), trim)
  }
  const stroke = (a, d, w, h) => {
    const tx = d[0] - a[0],
      tz = d[1] - a[1],
      k = w / Math.hypot(tx, tz)
    const q = (v, m) => p(v[0] + m * tz * k, v[1] - m * tx * k, 0.012)
    b.quad(q(a, -1), q(d, -0.63), q(d, 0.63), q(a, 1), h)
  }
  const branches = [
    [
      [0.16, 0.879],
      [0.23, 0.68],
      [0.35, 0.55],
      [0.39, 0.33],
      [0.55, 0.13],
      [0.61, -0.23],
      [0.51, -0.51],
      [0.51, -0.677],
    ],
    [
      [0.23, 0.68],
      [0.46, 0.62],
      [0.63, 0.5],
      [0.77, 0.41],
    ],
    [
      [0.39, 0.33],
      [0.23, 0.24],
      [0.17, 0.05],
    ],
    [
      [0.61, -0.23],
      [0.74, -0.26],
      [0.77, -0.406],
    ],
    [
      [0.51, -0.51],
      [0.34, -0.52],
      [0.11, -0.73],
    ],
  ]
  for (const [j, branch] of branches.entries())
    for (let i = 1; i < branch.length; i++)
      stroke(branch[i - 1], branch[i], j ? 0.012 : 0.032 - 0.003 * i, dark)
  for (const [j, [u, v]] of [
    [0.26, 0.65],
    [0.35, 0.43],
    [0.64, 0.47],
    [0.22, 0.24],
    [0.52, 0.14],
    [0.64, -0.14],
    [0.47, -0.46],
    [0.24, -0.59],
    [0.733, -0.37],
    [0.06, 0.73],
  ].entries()) {
    const d = j % 3 === 0 ? 0.088 : 0.069
    const f = (a, l) => p(u + d * l * Math.cos(a), v + d * l * Math.sin(a), 0.026)
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5 + j
      b.quad(f(a, 0), f(a - 0.47, 0.69), f(a, 1), f(a + 0.47, 0.69), j % 4 === 1 ? '#ba3336' : '#fff1cb')
    }
    b.ball(...p(u, v, 0.031), r * 0.027, r * 0.012, r * 0.027, '#df9228')
  }
  b.beam([x, y - 0.025 * r, z], [x, y + 0.071 * r, z], 0.074 * r, dark, 0.041 * r, 10)
  b.ball(x, y + 0.072 * r, z, 0.042 * r, 0.038 * r, 0.042 * r, trim)
}
