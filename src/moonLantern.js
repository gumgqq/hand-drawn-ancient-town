// A continuous stone shell, cut in five sectors. Every sector wraps around
// one recessed paper light. There are no solid caps across the openings.
import { TAU, tone } from './ink.js'

const pale = '#d6d1bb',
  stone = '#a8a99a',
  shadow = '#75796d'
const paper = tone({ night: false }, '#393c36', '#ffe8aa')
const center = 0.273,
  half = 0.091
const radius = (d) => 0.147 * Math.sqrt(1 - (d / 0.143) ** 2)
const polar = (a, y, r) => [Math.sin(a) * r, y, Math.cos(a) * r]
const divisions = 6,
  count = divisions * 5

function turning(b, rows) {
  const point = (k, i) => polar((TAU * i) / count, rows[k][0], rows[k][1])
  for (let k = 1; k < rows.length; k++) {
    for (let i = 0; i < count; i++) {
      const l = point(k - 1, i),
        r = point(k - 1, i + 1),
        u = point(k, i + 1),
        v = point(k, i)
      const c = rows[k][2]
      if (rows[k][1] === 0) b.tri(l, r, u, c)
      else b.quad(l, r, u, v, c, 1 + 0.068 * Math.cos(0.74 * i + k))
      if (rows[k][3]) b.line(v, u, rows[k][3])
    }
  }
}

// Map each quarter of a circle to an edge of the curved rectangular bay.
// The top and bottom edges use the same angular spacing as the turned neck.
function aperture(b) {
  const outline = []
  for (let i = 0; i < 4 * divisions; i++) {
    const f = (2 * (i % divisions)) / divisions - 1
    const [u, v] = [
      [f, -1],
      [1, f],
      [-f, 1],
      [-1, -f],
    ][Math.floor(i / divisions)]
    const a = Math.atan2(v, u),
      c = Math.cos(a),
      s = Math.sin(a)
    const skin = (t) => {
      const h = (1 - t) * s * 0.052 + t * half * v
      const angle = Math.asin((c * 0.052) / radius(h)) * (1 - t) + (t * u * Math.PI) / 5
      return polar(angle, center + h, radius(h))
    }
    const rim = (r, z) => [c * r, center + s * r, z]
    outline.push([
      skin(1),
      skin(0.5),
      skin(0),
      rim(0.049, 0.148),
      rim(0.041, 0.151),
      rim(0.033, 0.148),
      rim(0.031, 0.115),
    ])
  }
  const start = b.v.length
  for (let k = 1; k <= 6; k++) {
    for (let i = 0; i < outline.length; i++) {
      const l = outline[i],
        r = outline[(i + 1) % outline.length]
      b.quad(l[k - 1], r[k - 1], r[k], l[k], [null, stone, stone, '#a4a395', pale, shadow, '#736752'][k])
      if (k === 4) b.line(l[k], r[k], '#716f62')
    }
    if (k === 2) b.round(start, 0, center, 0, 0.147, 0.143, 0.147, 0.79)
  }
  b.finish(2, () => {
    for (let i = 0; i < outline.length; i++)
      b.tri(outline[i][6], outline[(i + 1) % outline.length][6], [0, center, 0.113], paper)
  })
}

// The carved sprigs follow the curvature of the stone between the windows.
// Give each leaf a raised midrib and a thin, darker cut along the contour.
function relief(b) {
  const p = (x, h, offset = 0) => polar(x, center + h, radius(h) + offset)
  for (const s of [-1, 1]) {
    const spiral = []
    for (let j = 0; j <= 14; j++) {
      const u = j / 14,
        a = 4.8 * u
      const x = 0.113 + 0.13 * (1 - u * 0.73) * Math.sin(a)
      const h = 0.027 - 0.031 * (1 - u * 0.65) * Math.cos(a)
      spiral.push(p(s * x, h, 0.003))
    }
    b.path(spiral, '#6d756a')
    b.path(
      spiral.map(([x, y, z]) => [x, y + 0.003, z + 0.001]),
      '#ded6b9',
    )
  }
  for (const k of [-1, 0, 1]) {
    const leaf = (u, v, o) =>
      p(k * u * 0.215 + v * Math.sin(u * Math.PI) * 0.081, -0.067 + u * (k ? 0.048 : 0.092), o)
    for (const s of [-1, 1]) {
      const points = []
      for (let j = 0; j < 5; j++) {
        const a = j / 5,
          c = a + 0.2
        const ridge = (t) => leaf(t, 0, 0.003 + Math.sin(t * Math.PI) * 0.009)
        b.quad(leaf(a, s, 0.002), leaf(c, s, 0.002), ridge(c), ridge(a), s < 0 ? '#bcbca8' : '#898d80')
        points.push(leaf(a, s, 0.003))
      }
      b.path(points.concat([leaf(1, s, 0.003)]), '#777769')
    }
  }
}

function lotus(b, y, r, neck, h) {
  for (let i = 0; i < 15; i++) {
    const a = (i * TAU) / 15
    const blade = (t, s) => {
      const w = 0.198 * Math.sqrt(1 - t * t)
      return polar(a + s * w, y + h * t, r + (neck - r) * t + (s ? 0 : 0.004) + 0.01 * Math.sin(t * Math.PI))
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const u = j / 3,
          v = (j + 1) / 3
        b.quad(blade(u, side), blade(u, 0), blade(v, 0), blade(v, side), side > 0 ? '#bab9a6' : '#989d91')
        b.line(blade(u, side), blade(v, side), '#767769')
      }
    }
  }
}

// The small lantern pavilion above the main cap is open through all six
// bays. Its posts and brackets support a second, upswept stone canopy.
function crown(b) {
  const corner = (i, h, r) => polar((i * TAU) / 6, h, r)
  for (let i = 0; i < 6; i++) {
    b.beam(corner(i, 0.508, 0.054), corner(i, 0.581, 0.054), 0.008, stone, 0.007, 6)
    b.beam(corner(i, 0.558, 0.054), corner(i, 0.578, 0.078), 0.007, shadow, 0.009, 5)
    for (const [h, r, top, end, c] of [
      [0.493, 0.067, 0.503, 0.079, shadow],
      [0.503, 0.079, 0.514, 0.079, pale],
      [0.514, 0.079, 0.519, 0.059, stone],
      [0.572, 0.062, 0.581, 0.079, shadow],
    ])
      b.quad(corner(i, h, r), corner(i + 1, h, r), corner(i + 1, top, end), corner(i, top, end), c)
    const tile = (u, t) =>
      polar(
        ((i + u) * TAU) / 6,
        0.578 + 0.046 * (1 - t) ** 2 + 0.013 * (2 * u - 1) ** 4 * t * t,
        0.032 + 0.067 * t,
      )
    for (let j = 0; j < 4; j++) {
      const a = j / 4,
        c = (j + 1) / 4
      for (let n = 0; n < 3; n++) {
        const t = n / 3,
          v = t + 1 / 3
        b.quad(tile(a, t), tile(c, t), tile(c, v), tile(a, v), j % 2 ? '#adb09f' : '#c1c1ac')
      }
      const foot = (t) => {
        const p = tile(t, 1)
        p[1] -= 0.012
        return p
      }
      b.quad(tile(a, 1), foot(a), foot(c), tile(c, 1), shadow)
      b.line(tile(a, 1), tile(c, 1), '#e7e3c8')
      b.tri(foot(a), foot(c), [0, 0.575, 0], shadow)
    }
    b.path([tile(0, 0), tile(0, 0.5), tile(0, 1)], '#777d72')
  }
  turning(b, [
    [0.612, 0.035],
    [0.622, 0.042, stone],
    [0.631, 0.043, pale],
    [0.636, 0.025, shadow],
    [0.646, 0.031, stone],
    [0.658, 0.04, '#909484'],
    [0.671, 0.041, stone],
    [0.687, 0.034, '#b9baa6'],
    [0.699, 0.017, pale],
    [0.704, 0.014, shadow],
    [0.715, 0.023, stone],
    [0.727, 0.022, stone],
    [0.739, 0.015, pale],
    [0.751, 0, '#a9a994'],
  ])
}

export function moonTower(b) {
  turning(b, [
    [-0.04, 0.177],
    [0.012, 0.179, '#596c5f'],
    [0.031, 0.174, '#777e66'],
    [0.039, 0.17, '#92957d'],
    [0.048, 0.18, shadow],
    [0.061, 0.181, stone, '#737665'],
    [0.079, 0.16, pale],
    [0.085, 0.134, stone],
    [0.09, 0.135, shadow],
    [0.1, 0.113, '#8c9280'],
    [0.132, 0.093, shadow],
    [0.138, 0.102, pale],
    [0.153, 0.126, stone],
    [0.164, 0.127, pale],
    [center - half, radius(half), shadow],
  ])
  lotus(b, 0.154, 0.129, 0.1, -0.038)
  for (let i = 0; i < 5; i++) {
    b.at(0, 0, 0, (i * TAU) / 5, 1, () => aperture(b))
    b.at(0, 0, 0, ((i + 0.5) * TAU) / 5, 1, () => relief(b))
  }
  turning(b, [
    [center + half, radius(half)],
    [0.382, 0.106, stone],
    [0.391, 0.117, pale],
    [0.406, 0.115, shadow],
    [0.413, 0.153, '#7e8578'],
    [0.422, 0.186, stone],
    [0.437, 0.189, pale, '#737769'],
    [0.446, 0.173, stone],
    [0.452, 0.144, '#c0c1ad'],
    [0.466, 0.112, '#b9bcab'],
    [0.487, 0.085, stone],
    [0.498, 0.065, pale],
  ])
  lotus(b, 0.349, 0.128, 0.103, 0.035)
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    const rib = [
      [0.497, 0.07],
      [0.487, 0.088],
      [0.466, 0.115],
      [0.452, 0.145],
      [0.446, 0.174],
      [0.438, 0.189],
    ]
    for (let j = 1; j < rib.length; j++) {
      const edge = (k, s) => polar(a + 0.036 * s, rib[k][0] + (s ? -0.003 : 0.006), rib[k][1])
      for (const side of [-1, 1])
        b.quad(edge(j - 1, side), edge(j, side), edge(j, 0), edge(j - 1, 0), side < 0 ? shadow : pale)
    }
  }
  crown(b)
  b.lamp(0, center, 0, 0.9 * b.scale)
  // Short wet and dry strokes, thinning away from the foot.
  for (let i = 0; i < 10; i++) {
    const r = 0.19 + b.rand() ** 2 * 0.098,
      a = TAU * b.rand()
    b.path(
      Array.from({ length: 4 + (i % 6) }, (_, j) => polar(a + 0.11 * j, 0.004, r + 0.004 * Math.sin(j))),
      i % 2 ? '#83aca1' : '#5e8582',
    )
  }
}
