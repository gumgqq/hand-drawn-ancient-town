import { TAU } from './ink.js'
import { lantern } from './craft.js'

const timber = '#723e2d',
  bamboo = '#b5884f',
  flax = '#edd49c'
const vats = [
  ['#a4392e', '#d77c57', '#f0b065'],
  ['#354e75', '#3c7192', '#81acb0'],
  ['#924a69', '#c58088', '#698f79'],
]

// The two borders and resist-dyed motifs are sampled on the same folds as the cloth.
function drape(b, x, y, w, h, hue, j) {
  const p = (u, t, lift = 0) => {
    const wave = Math.sin(TAU * (u * 1.72 + 0.14 * t + j * 0.34))
    return [
      x + w * (u - 0.5) + 0.016 * t * t,
      y - h * t + 0.012 * t * wave - 0.01 * Math.sin(u * Math.PI),
      0.376 + 0.014 * t + 0.041 * t * t + (0.005 + 0.011 * t) * wave + lift,
    ]
  }
  const bands = [0, 0.2, 0.43, 0.63, 0.79, 0.82, 0.946, 0.966, 1]
  for (let i = 0; i < 10; i++) {
    const a = i / 10,
      c = (i + 1) / 10
    const top = (u) => [x + w * (u - 0.5), y - 0.006, 0.336]
    b.quad(top(a), top(c), p(c, 0), p(a, 0), hue, 1.12)
    for (let k = 1; k < bands.length; k++) {
      const t = bands[k - 1],
        s = bands[k]
      b.quad(p(a, t), p(c, t), p(c, s), p(a, s), k === 5 || k === 7 ? flax : hue, 0.96 + 0.09 * Math.sin(i + j))
    }
    b.line(p(a, 1), p(a, 1.022 + (i % 3) * 0.006), '#e0be92')
  }
  for (const u of [0.2, 0.5, 0.8])
    b.quad(p(u - 0.09, 0.88, 0.003), p(u, 0.845, 0.003), p(u + 0.09, 0.88, 0.003), p(u, 0.915, 0.003), flax)
}
function vat(b, x, z, r, c) {
  const end = (y) => [x, y, z]
  b.beam(end(0.08), end(0.226), r * 0.8, '#9a5b36', r, 14)
  for (let i = 0; i < 14; i++) {
    const a = (TAU * i) / 14
    const p = (t, y) => [x + r * t * Math.cos(a), y, z + r * t * Math.sin(a)]
    b.line(p(0.8, 0.084), p(1, 0.229), '#603e2c')
  }
  for (const h of [0.1, 0.192, 0.222]) {
    const d = r * (0.86 + (h - 0.1) * 1.47)
    b.beam(end(h), end(h + 0.012), d, h === 0.222 ? bamboo : '#554032', d, 14)
  }
  b.beam(end(0.234), end(0.236), r * 0.91, '#422f28', r * 0.91, 14)
  b.beam(end(0.236), end(0.238), r * 0.82, c, r * 0.82, 14)
  b.beam(end(0.236), [x - 0.056, 0.327, z - 0.067], 0.015, bamboo, 0.009)
}
export function dyehouse(b, v) {
  const dir = v === 1 ? -1 : 1,
    colors = vats[v],
    x = -0.119 * dir,
    h = [0.68, 0.74, 0.64][v],
    n = v === 2 ? 4 : 3
  b.part('post', () => {
    for (const s of [-1, 1]) {
      const u = x + 0.284 * s
      b.box(u, 0.077, 0.355, 0.058, 0.074, 0.109, '#847869')
      b.beam([u, 0.12, 0.355], [u, h + 0.047, 0.355], 0.021, timber, 0.014)
      b.beam([u, h - 0.108, 0.355], [u - 0.102 * s, h, 0.355], 0.009, timber)
      for (let i = 0; i < 3; i++)
        b.beam([u, h - 0.027 + i * 0.02, 0.355], [u, h - 0.017 + i * 0.02, 0.355], 0.019, bamboo, 0.019, 8)
    }
    b.beam([x - 0.336, h, 0.355], [x + 0.336, h, 0.355], 0.014, bamboo)
  })
  b.part('lantern', () =>
    b.finish(1, () => {
      for (let j = 0; j < n; j++)
        drape(
          b,
          x + 0.508 * ((j + 0.5) / n - 0.5),
          h + 0.015,
          0.46 / n,
          h - 0.208 - 0.079 * ((j + v) % 3),
          colors[j % 3],
          j,
        )
    }),
  )
  b.part('finish', () => {
    vat(b, dir * 0.334, 0.317, 0.105, colors[0])
    vat(b, dir * 0.2, 0.194, 0.072, colors[1])
    b.box(x, 0.08, 0.264, 0.412, 0.064, 0.113, timber, false)
    for (let j = 0; j < 3; j++)
      b.beam(
        [x - 0.17, 0.167, 0.216 + j * 0.049],
        [x + 0.17, 0.167, 0.216 + j * 0.049],
        0.024,
        colors[j],
        0.024,
        8,
      )
  })
  lantern(b, 0.373 * dir, 0.5, 0.295, 0.69)
}
