import { TAU } from './ink.js'
import { basket } from './basketry.js'
import { roof, lantern } from './craft.js'

const oak = '#834329',
  dark = '#583625',
  pine = '#ac7143',
  straw = '#dca652'
const sides = [-1, 1]

// A slightly bell-shaped thatch skirt. Short overlapping straw ends break
// the rim, while two darker bindings hold the bundles against the rafters.
function thatch(b, y, r, h) {
  b.part('roof', () => {
    const n = 40
    const p = (j, t) => {
      const a = (TAU * j) / n,
        d = r * (0.063 + 0.931 * t)
      return [Math.sin(a) * d, y + h * (1 - t) ** 1.38 + (j % 2 ? 0.009 : -0.005) * t, Math.cos(a) * d]
    }
    for (let j = 0; j < n; j++) {
      const k = 0.88 + 0.22 * b.rand()
      for (const t of [0, 0.25, 0.5, 0.75]) {
        const a = p(j, t),
          d = p(j, t + 0.25)
        b.quad(a, d, p(j + 1, t + 0.25), p(j + 1, t), b.snow && t < 0.75 ? '#eff3ee' : straw, k)
        b.line(a, d, j % 2 ? '#b0753e' : '#eec272')
        if (t === 0.25 || t === 0.75) b.line(a, p(j + 1, t), '#94542b')
      }
      const a = p(j, 1),
        d = p(j + 1, 1),
        drop = (u) => [u[0], u[1] - 0.032 - 0.016 * b.rand(), u[2]]
      b.quad(a, d, drop(d), drop(a), '#99612f', k)
      b.tri(a, d, [0, y - 0.029, 0], '#774625')
    }
    b.beam([0, y + h - 0.029, 0], [0, y + h + 0.055, 0], r * 0.144, '#b77638', r * 0.065, 12)
    b.beam([0, y + h + 0.014, 0], [0, y + h + 0.025, 0], r * 0.111, dark, r * 0.108, 9)
  })
}

function bin(b, r, h, large) {
  b.part('wall', () => {
    const n = large ? 28 : 18
    const p = (i, t, k = 0) => {
      const a = (TAU * i) / n,
        d = r * (0.928 + 0.071 * Math.sin(t * Math.PI)) + k
      return [d * Math.sin(a), t * h, d * Math.cos(a)]
    }
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 12; j++) {
        const t = j / 12,
          u = (j + 1) / 12
        b.quad(
          p(i, t),
          p(i + 1, t),
          p(i + 1, u),
          p(i, u),
          large ? '#ca9049' : '#dca75d',
          (j + i) % 2 ? 0.94 : 1.05,
        )
        b.line(p(i, t), p(i + 1, t), '#b87d48')
        if (j % 4 === 0 || j === 11)
          b.quad(p(i, t, 0.003), p(i + 1, t, 0.003), p(i + 1, t + 0.04, 0.003), p(i, t + 0.04, 0.003), oak)
      }
      if (i % 3 === 0)
        for (const t of [0, 0.5]) b.beam(p(i, t, 0.007), p(i, t + 0.5, 0.007), 0.009, pine, 0.009, 4)
    }
  })
  hatch(b, 0.164, h * 0.37, r)
  thatch(b, h + 0.006, r * 1.26, large ? 0.248 : 0.195)
}
function hatch(b, w, y, z) {
  b.part('window', () => {
    b.box(0, y, z, w, 0.154, 0.025, dark)
    for (let i = -2; i <= 2; i++) b.box(i * w * 0.18, y + 0.014, z + 0.016, w * 0.16, 0.126, 0.016, pine, false)
    for (const t of [0.024, 0.113]) b.box(0, y + t, z + 0.024, w * 0.96, 0.017, 0.016, oak, false)
    b.box(0, y - 0.012, z + 0.016, w + 0.035, 0.022, 0.077, pine)
    b.box(0, y + 0.068, z + 0.031, 0.017, 0.04, 0.009, '#d7ad62', false)
  })
}
function barn(b) {
  b.part('wall', () => {
    for (let j = -5; j <= 5; j++)
      b.box(j * 0.064, 0, 0, 0.063, 0.407, 0.482, j % 2 ? '#b77949' : '#c68950', false)
    for (const s of sides) {
      for (const y of [0.012, 0.294, 0.409]) b.box(0, y, s * 0.244, 0.777, 0.04, 0.043, oak, false)
      for (const x of [-0.35, -0.14, 0.14, 0.35]) b.box(x, 0, s * 0.246, 0.034, 0.434, 0.033, dark, false)
      for (let i = -3; i <= 3; i++) b.box(i * 0.091, 0.339, s * 0.24, 0.067, 0.062, 0.016, dark, false)
      for (const u of sides)
        b.beam(
          [s * 0.147, u < 0 ? 0.047 : 0.286, 0.259],
          [s * 0.34, u < 0 ? 0.286 : 0.047, 0.259],
          0.012,
          oak,
          0.012,
          5,
        )
    }
  })
  hatch(b, 0.224, 0.131, 0.245)
  b.fixedTile = true
  roof(b, 0.451, 0.911, 0.67, 0.207, 0.63, '#526663')
  lantern(b, -0.312, 0.434, 0.302, 0.619, 0.41)
}
export function granary(b, v) {
  const floor = [0.18, 0.239, 0.157][v]
  b.part('base', () => {
    for (const s of sides)
      for (const x of [-0.333, 0, 0.333]) {
        b.box(x, 0.002, s * 0.219, 0.088, 0.062, 0.089, '#9a9078')
        b.box(x, 0.062, s * 0.219, 0.049, floor - 0.059, 0.052, dark, false)
        b.box(x, floor - 0.091, s * 0.219, 0.108, 0.022, 0.104, pine, false)
      }
    for (let i = -4; i <= 4; i++)
      b.box(i * 0.095, floor - 0.04, 0, 0.094, 0.04, 0.709, i % 2 ? pine : '#b9804a', dark)
    for (const s of sides) b.box(0, floor - 0.073, s * 0.246, 0.856, 0.038, 0.046, oak, false)
  })
  if (v === 0) for (const s of sides) b.at(s * 0.216, floor, -0.055, 0, 1, () => bin(b, 0.167, 0.388, false))
  else if (v === 1) b.at(0, floor, -0.057, 0, 1, () => barn(b))
  else b.at(0, floor, -0.034, 0, 1, () => bin(b, 0.329, 0.469, true))
  b.part('finish', () => {
    const x = v === 0 ? -0.11 : 0
    for (const s of sides)
      b.beam([x + 0.077 * s, 0.006, 0.453], [x + 0.077 * s, floor + 0.096, 0.322], 0.012, dark)
    for (let j = 1; j < 5; j++)
      b.box(
        x,
        (j * floor) / 4,
        0.452 - (0.131 * j * floor) / (4 * (floor + 0.09)),
        0.174,
        0.016,
        0.039,
        '#bb8750',
        false,
      )
    const pos = v === 2 ? 0.31 : 0.252
    basket(b, pos, floor, 0.245, 0.079, 0.081, 0.073)
    b.ball(pos, floor + 0.071, 0.245, 0.074, 0.027, 0.074, '#e1b257')
    for (let j = 0; j < 19; j++)
      b.ball(
        pos + 0.057 * Math.sin(j * 2.4),
        floor + 0.087,
        0.245 + 0.048 * Math.cos(j * 1.56),
        0.007,
        0.008,
        0.01,
        '#f3d672',
      )
    b.ball(-0.315, floor + 0.061, 0.235, 0.069, 0.085, 0.061, '#cda269')
    b.beam([-0.315, floor + 0.132, 0.235], [-0.315, floor + 0.166, 0.235], 0.018, oak, 0.037)
  })
}
