import { TAU, tone, washPanel } from './ink.js'

// Form the lantern from a sequence of slightly fluted paper rings.
export function silkLamp(b) {
  const rows = [
    [0.017, 0.004],
    [0.037, -0.012],
    [0.057, -0.04],
    [0.06, -0.069],
    [0.054, -0.099],
    [0.033, -0.121],
    [0.021, -0.13],
  ]
  const p = (j, k) => {
    const a = (j * TAU) / 12,
      [r, y] = rows[k]
    return [r * Math.cos(a), y, r * Math.sin(a)]
  }
  b.finish(1, () => {
    for (let j = 0; j < 12; j++) {
      for (let k = 0; k < 6; k++)
        b.quad(
          p(j, k),
          p(j + 1, k),
          p(j + 1, k + 1),
          p(j, k + 1),
          ['#b33722', '#d64522', '#f55f25', '#ec5027', '#d63720', '#a72b1a'][k],
          j % 2 ? 1 : 0.89,
        )
      b.path(
        [1, 2, 3, 4, 5].map((k) => p(j, k)),
        '#ec9744',
      )
      if (j % 2 === 0)
        b.line(
          [0.005, -0.141, 0],
          [0.013 * Math.sin(j), -0.19 + 0.006 * Math.cos(j), 0.012 * Math.cos(j)],
          '#ad3b29',
        )
    }
  })
  b.beam([0, 0.032, 0], [0, -0.009, 0], 0.004, '#89482f')
  for (const y of [-0.129, -0.007]) b.beam([0, y, 0], [0, y + 0.011, 0], 0.029, '#d6993a', 0.027, 10)
  b.beam([0, -0.133, 0], [0, -0.176, 0], 0.006, '#f4ad3e', 0.012, 8)
}

// One folded, tapering tile at each end of a horizontal ridge. The inner
// edge turns back over the cap, leaving an open curl in silhouette.
export function ridgeEnd(b, x, y, s, high, imperial) {
  const sections = [
    // inner edge, outer edge, half-thickness
    [-0.034, 0.016, -0.01, -0.016, 0.026],
    [0.004, 0.035, 0.043, -0.005, 0.029],
    [0.032, 0.058, 0.067, 0.029, 0.022],
    [0.041, 0.077, 0.073, 0.07, 0.016],
    [0.034, 0.094, 0.059, 0.101, 0.011],
    [0.008, 0.111, 0.014, 0.115, 0.003],
  ]
  const rise = high ? 1.15 : imperial ? 1.21 : 0.86
  const body = imperial ? '#b17a3d' : '#42595b',
    crest = b.snow ? '#cad8d3' : imperial ? '#daa554' : '#768e86',
    border = imperial ? '#f5cf7c' : '#ba975f'
  const p = (i, side, u) => {
    const [a, h, c, d, z] = sections[i]
    return [x + s * (a + (c - a) * u), y + rise * (h + (d - h) * u), side * z]
  }
  for (let i = 0; i < sections.length - 1; i++) {
    for (const z of [-1, 1]) {
      b.quad(p(i, z, 0), p(i, z, 1), p(i + 1, z, 1), p(i + 1, z, 0), body, 0.94 + i * 0.053)
      b.line(p(i, z, 0), p(i + 1, z, 0), border)
      if (i < 4) b.line(p(i, z, 0.7), p(i + 1, z, 0.57), '#62716a')
    }
    b.quad(p(i, -1, 0), p(i, 1, 0), p(i + 1, 1, 0), p(i + 1, -1, 0), crest)
    b.quad(p(i, 1, 1), p(i, -1, 1), p(i + 1, -1, 1), p(i + 1, 1, 1), body, 0.7)
  }
  b.quad(p(5, 1, 0), p(5, 1, 1), p(5, -1, 1), p(5, -1, 0), border)
  b.beam([x - 0.037 * s, y + 0.005, 0], [x - 0.026 * s, y + 0.005, 0], 0.031, '#967249', 0.033, 6)
}

// A spun profile shares each circular edge with its neighbour. Flat collars
// and fine mouldings remain legible even when the roof is seen from above.
function turned(b, rows, n) {
  const at = (i, j) => {
    const [h, r] = rows[i],
      a = (j * TAU) / n
    return [r * Math.cos(a), h, r * Math.sin(a)]
  }
  for (let i = 1; i < rows.length; i++)
    for (let j = 0; j < n; j++) {
      const hue = rows[i][2]
      if (!rows[i][1]) b.tri(at(i - 1, j), at(i, j), at(i - 1, j + 1), hue)
      else b.quad(at(i - 1, j), at(i, j), at(i, j + 1), at(i - 1, j + 1), hue)
    }
}

const patina = '#526662',
  dark = '#423e35',
  brass = '#bb9150',
  gilding = '#dfb96c'

// Seat the lotus on the actual peak of the tiles, after the variant has
// changed the pitch. The whole ornament descends with the last roof.
export function roofCrown(b, peak, size = 1) {
  b.part('roof', () =>
    b.at(0, peak, 0, 0, size, () => {
      turned(
        b,
        [
          [-0.045, 0.022],
          [-0.025, 0.058, dark],
          [-0.011, 0.061, patina],
          [0.002, 0.042, b.snow ? '#c5d2d4' : '#7a877c'],
          [0.011, 0.041, brass],
          [0.018, 0.029, gilding],
          [0.03, 0.027, dark],
          [0.045, 0.038, patina],
          [0.058, 0.031, '#829282'],
          [0.067, 0.014, patina],
          [0.073, 0.018, brass],
          [0.083, 0.015, gilding],
          [0.098, 0.024, brass],
          [0.113, 0.02, gilding],
          [0.149, 0, '#cfaa63'],
        ],
        10,
      )
      const petal = (i, y, r) => [r * Math.cos((i * TAU) / 8), y, r * Math.sin((i * TAU) / 8)]
      for (let i = 0; i < 8; i++) {
        const a = petal(i, 0.029, 0.028),
          c = petal(i, 0.046, 0.044),
          tip = petal(i, 0.065, 0.039)
        for (const s of [-1, 1]) {
          const p = petal(i + 0.48 * s, 0.049, 0.038)
          b.tri(a, c, p, '#716c51', 1 + 0.13 * s)
          b.tri(c, tip, p, brass, 1 + 0.16 * s)
        }
      }
    }),
  )
}

// The disks of a tower spire have a turned rim and a recessed underside.
export function towerSpire(b, peak) {
  const rows = [
    [-0.049, 0.028],
    [-0.022, 0.069, dark],
    [-0.007, 0.065, patina],
    [0.009, 0.042, '#76877a'],
    [0.033, 0.036, brass],
  ]
  for (let i = 0; i < 4; i++) {
    const h = 0.048 + i * 0.044,
      r = 0.074 - i * 0.01
    rows.push(
      [h - 0.007, r, '#8e6235'],
      [h, r + 0.001, gilding],
      [h + 0.016, r * 0.46, brass],
      [h + 0.027, r * 0.4, dark],
    )
  }
  rows.push([0.226, 0.017, brass], [0.243, 0.024, gilding], [0.26, 0.018, brass], [0.325, 0, gilding])
  b.at(0, peak, 0, 0, 1, () => turned(b, rows, 10))
}

export function eaveBell(b, x, y, z) {
  b.at(x * 0.983, y, z * 0.983, 0, 1, () => {
    b.beam([0, -0.023, 0], [0, -0.072, 0], 0.004, dark, 0.004, 4)
    turned(
      b,
      [
        [-0.123, 0.029],
        [-0.117, 0.029, gilding],
        [-0.103, 0.022, brass],
        [-0.08, 0.02, '#8d794e'],
        [-0.071, 0.009, brass],
        [-0.068, 0, gilding],
      ],
      6,
    )
    b.line([0, -0.094, 0], [0, -0.142, 0], dark)
    b.quad([0, -0.137, 0], [-0.012, -0.152, 0.004], [0, -0.174, 0.009], [0.012, -0.152, 0.004], patina)
  })
}

// A central lotus and two restrained ruyi scrolls fit the lintel even
// on narrow shopfronts. They are part of the same timber batch.
export function paintedLintel(b, w, h, z) {
  const width = w * 0.36
  b.box(0, h - 0.105, z + 0.04, width, 0.089, 0.025, '#26403e', false)
  const p = (x, y) => [x * width, h - 0.061 + 0.088 * y, z + 0.053]
  const gold = '#d7ad6a',
    green = '#77a192'
  washPanel(b, p(-0.471, -0.43), p(0.471, -0.43), p(0.471, 0.43), p(-0.471, 0.43), '#35635a', 1.09, 0.58)
  const edge = (x, y) => [x * width, h - 0.061 + 0.088 * y, z + 0.054]
  b.path(
    [
      edge(-0.475, -0.438),
      edge(0.475, -0.438),
      edge(0.475, 0.438),
      edge(-0.475, 0.438),
      edge(-0.475, -0.438),
    ],
    gold,
  )
  for (const s of [-1, 1]) {
    const q = (x, y) => edge(s * x, y)
    b.path([q(0.099, -0.072), q(0.179, 0.104), q(0.271, 0.104), q(0.34, -0.058), q(0.416, 0.017)], green)
    b.path([q(0.166, 0.09), q(0.208, 0.221), q(0.284, 0.185), q(0.259, 0.07), q(0.22, 0.067)], gold)
    b.path([q(0.334, -0.04), q(0.308, -0.207), q(0.237, -0.154)], gold)
    for (const v of [-1, 1]) {
      b.tri(q(0, 0), q(0.046, 0.049 * v), q(0.078, 0.189 * v), gold)
      b.tri(q(0, 0), q(0.046, 0.049 * v), q(0.009, 0.272 * v), '#efcd87')
    }
  }
}

export function windowFrame(b, x, y, z, w, h, door, lit) {
  const wood = tone(lit, '#693c27', '#743616'),
    line = tone(lit, '#d9ac73', '#985329')
  const p = (i, j) => [x + i * w, y + j * h, z + 0.021]
  for (const s of [-1, 1]) {
    b.quad(p(0.49 * s, 0), p(0.42 * s, 0), p(0.42 * s, 1), p(0.49 * s, 1), wood)
    b.line(p(0.42 * s, 0.08), p(0.42 * s, 0.95), '#ae7346')
    if (door) {
      const handle = (i) => [
        x + s * w * 0.101 + 0.009 * Math.cos((i * TAU) / 8),
        y + h * 0.41 + 0.013 * Math.sin((i * TAU) / 8),
        z + 0.026,
      ]
      for (let i = 0; i < 8; i++) b.line(handle(i), handle(i + 1), '#ddb76b')
    }
  }
  if (!door) {
    for (const u of [-0.23, 0, 0.23]) {
      b.quad(p(u - 0.018, 0.06), p(u + 0.018, 0.06), p(u + 0.018, 0.77), p(u - 0.018, 0.77), wood)
      for (const j of [0.16, 0.54]) b.line(p(u - 0.115, j), p(u + 0.115, j), line)
    }
    b.quad(p(-0.5, 0.73), p(0.5, 0.73), p(0.5, 0.78), p(-0.5, 0.78), wood)
    b.line(p(-0.48, 0.09), p(0.48, 0.09), line)
    // Inset corner lattice, kept clear of the translucent window paper.
    for (const s of [-1, 1]) {
      const r = (u, v) => p(s * u, v)
      b.path([r(0.418, 0.615), r(0.335, 0.615), r(0.335, 0.68), r(0.24, 0.68), r(0.24, 0.728)], line)
      b.path([r(0.29, 0.094), r(0.29, 0.222), r(0.417, 0.222)], line)
    }
  }
}
export function valance(b, w, z, tea) {
  const n = Math.max(4, Math.round(w * 7)),
    hue = tea ? '#568877' : '#ab3a28'
  for (let j = 0; j < n; j++) {
    const x = w * (j / n - 0.5),
      dx = w / n
    const p = (u, y) => [x + u * dx, y, z + 0.008 * Math.sin(u * Math.PI)]
    b.quad(p(0, 0.27), p(1, 0.27), p(0.96, 0.212), p(0.04, 0.212), hue, j % 2 ? 1.22 : 0.93)
    b.tri(p(0.04, 0.212), p(0.96, 0.212), p(0.5, 0.191), hue)
    b.path([p(0.07, 0.222), p(0.5, 0.202), p(0.93, 0.222)], '#efc684')
    b.quad(p(0.4, 0.236), p(0.5, 0.246), p(0.6, 0.236), p(0.5, 0.225), '#f6de9a')
  }
}
