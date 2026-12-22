import { TAU } from './ink.js'
import { rosette } from './basketry.js'
import { oval } from './ornament.js'

const dark = '#522d21',
  wood = '#8e4828',
  gilt = '#efb756',
  ivory = '#fff0c9',
  scarlet = '#b54029'

// Work along the tilted neck. Positive depth faces the audience.
// The neck and strings double as the targets of the left and right hands.
const lutePoint = (h, w, d) => [65 + d, 107 + 0.8 * h + 0.6 * w, 31 - 0.6 * h + 0.8 * w]
export const luteGrip = (s) => (s > 0 ? lutePoint(10, 7, 19) : lutePoint(108, -7, 1))
export function lute(b) {
  const p = lutePoint
  const outline = [
    [-41, 0],
    [-38, 16],
    [-31, 27],
    [-19, 35],
    [-3, 39],
    [15, 37],
    [30, 31],
    [45, 23],
    [57, 15],
    [70, 10],
    [85, 9],
  ]
  for (let i = 1; i < outline.length; i++) {
    const [h, w] = outline[i - 1],
      [y, r] = outline[i]
    for (const s of [-1, 1]) {
      const span = (a, k) => p(a, k * s, 13)
      b.quad(span(h, 0), span(h, w), span(y, r), span(y, 0), '#edc480')
      b.quad(span(h, w * 0.91), span(h, w), span(y, r), span(y, r * 0.91), wood, 0.88)
      b.line(span(h, w * 0.9), span(y, r * 0.9), dark)
      const shell = (u, v, k) => p(u, v * s * Math.cos(k), 12 - (9 + 0.59 * v) * Math.sin(k))
      for (let j = 0; j < 5; j++) {
        const t = (j * Math.PI) / 10,
          l = ((j + 1) * Math.PI) / 10
        b.quad(shell(h, w, t), shell(y, r, t), shell(y, r, l), shell(h, w, l), j % 2 ? wood : dark)
        if (j === 0) b.quad(span(h, w), span(y, r), shell(y, r, 0), shell(h, w, 0), dark)
      }
    }
  }
  b.beam(p(62, 0, 4), p(150, 0, 4), 10, dark, 8, 8)
  b.beam(p(148, 0, 4), p(172, 0, -10), 9, wood, 7, 8)
  b.beam(p(170, 0, -8), p(177, 0, -7), 8, gilt, 4)
  for (let j = 0; j < 4; j++) {
    const h = 131 + j * 9,
      s = j % 2 ? 1 : -1,
      d = 4 - Math.max(0, h - 150) * 0.55
    b.beam(p(h, 0, d), p(h, 19 * s, d), 2.6, dark, 4.4)
    b.beam(p(h, 15 * s, d), p(h, 19 * s, d), 4.3, gilt, 5, 7)
    b.line(p(-18, (j - 1.5) * 5, 18), p(146, (j - 1.5) * 2.9, 15), j % 2 ? ivory : '#7c542d')
  }
  for (let j = 0; j < 10; j++) {
    const h = 29 + j * 11
    b.beam(p(h, -12, 14), p(h, 12, 14), 1.6, j < 4 ? wood : ivory, 1.6, 4)
  }
  b.beam(p(-19, -17, 15), p(-19, 17, 15), 3.2, dark, 3.2, 6)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const t = i * 0.55
      b.tri(
        p(4 + i * 3, s * (20 + Math.sin(t) * 5), 14),
        p(7 + i * 3, s * (20 + Math.sin(t + 0.55) * 5), 14),
        p(11, s * 21, 14),
        dark,
      )
    }
  }
  oval(b, ...p(-29, 0, 14), 1, 4, 4, scarlet)
}

export function strawHat(b, job) {
  const r = job === 'angler' ? 77 : job === 'herbalist' ? 65 : job === 'boatman' ? 79 : 71
  const height = job === 'farmer' ? 38 : job === 'angler' ? 30 : 45
  const p = (j, t) => {
    const a = (j * TAU) / 24
    return [
      -3 + r * t * Math.cos(a),
      231 + height * (1 - 0.68 * t - 0.32 * t * t) + 3 * t * Math.cos(a),
      r * t * Math.sin(a),
    ]
  }
  for (let j = 0; j < 24; j++) {
    for (const [from, to, c] of [
      [0, 0.19, '#9e6236'],
      [0.19, 0.59, '#d7a15a'],
      [0.59, 0.92, '#e4b971'],
      [0.92, 1, '#a46939'],
    ]) {
      b.quad(p(j, from), p(j + 1, from), p(j + 1, to), p(j, to), c, j % 2 ? 0.91 : 1)
      if (from) b.line(p(j, from), p(j + 1, from), from === 0.92 ? '#f9da92' : '#b68849')
    }
    b.path([p(j, 0.19), p(j, 0.59), p(j, 1)], j % 3 ? '#eace8d' : '#8c582e')
    b.line(p(j, 1), p(j + 1, 1), dark)
    b.tri([-3, 237, 0], p(j, 1), p(j + 1, 1), '#b38049')
  }
  b.beam([-3, 228 + height, 0], [-3, 234 + height, 0], 7, wood, 5, 8)
  for (const s of [-1, 1])
    b.path(
      [
        [4, 234, s * 45],
        [10, 192, s * 29],
        [17, 176, 0],
      ],
      '#80532e',
    )
}
export function acrobat(b) {
  const red = '#b52e24',
    blue = '#234d62'
  oval(b, -11, 244, 0, 18, 20, 19, '#352422')
  b.beam([-11, 243, 0], [-11, 248, 0], 19, gilt, 18, 12)
  for (let j = 0; j < 20; j++) {
    const band = (k, h) => {
      const t = (TAU * k) / 20
      return [39 * Math.cos(t), 218 + Math.cos(t) * 5 + Math.sin(t * 2) * 3 + h, 38 * Math.sin(t)]
    }
    for (const [y, h, c] of [
      [0, 3, gilt],
      [3, 12, red],
      [12, 15, '#ea7340'],
    ])
      b.quad(band(j, y), band(j + 1, y), band(j + 1, h), band(j, h), c)
  }
  oval(b, 38, 230, 0, 3, 6, 6, gilt)
  oval(b, -38, 218, 5, 10, 9, 12, red)
  for (const s of [-1, 1]) {
    const p = (i, k) => [
      -39 - i * 10,
      220 - 3 * i + 6 * Math.sin(i * 0.9 + s) + k * (7 - 0.48 * i),
      s * (6 + i * 6),
    ]
    for (let j = 0; j < 5; j++) {
      b.quad(p(j, -1), p(j, 1), p(j + 1, 1), p(j + 1, -1), red)
      b.line(p(j, -1), p(j + 1, -1), gilt)
    }
    const top = [11, 166, 24 * s],
      edge = [32, 148, 15 * s],
      bottom = [29, 114, 10 * s]
    b.quad(top, edge, bottom, [8, 116, 32 * s], blue)
    b.path([top, edge, bottom], gilt)
    b.beam([22, 102, 24 * s], [34, 69, 35 * s], 3, blue, 5)
  }
  for (let j = 0; j < 3; j++) b.beam([32, 143 - j * 10, -6], [32, 143 - j * 10, 6], 1.8, gilt)
}
// Paint both sides of the silk, with the design upright in the carried pose.
export function silkPicture(b, lotus = false) {
  const y = lotus ? 60 : 102,
    x = lotus ? 0 : 14,
    r = lotus ? 62 : 60,
    d = lotus ? 6 : 2
  if (!lotus) {
    b.beam([0, -15, 0], [x, y, 0], 3.6, wood, 2.4, 7)
    b.beam([0, -9, 0], [0, -15, 0], 4, gilt, 4)
  }
  b.beam([x, y, -d], [x, y, d], r, lotus ? wood : '#ae6441', r, 28)
  for (const s of [-1, 1]) {
    b.beam([x, y, d * s], [x, y, (d + 1) * s], r - (lotus ? 5 : 2), ivory, r - (lotus ? 5 : 2), 28)
    const p = (u, v, h = 2) => [x + 0.54 * u - 0.84 * v, y + 0.84 * u + 0.54 * v, s * (d + h)]
    if (lotus) {
      for (const [u, v] of [
        [-16, -36],
        [21, -28],
      ]) {
        oval(b, ...p(u, v), 21, 10, 1.6, '#5c9480')
        for (let j = -1; j <= 1; j++) b.line(p(u, v, 4), p(u + 8 * j, v + 12, 4), '#acd1a2')
      }
      b.beam(p(8, -39), p(0, 4), 1.7, '#417a66')
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.4,
          k = 5 - Math.abs(i) * 0.6,
          tip = p(39 * Math.sin(a), 39 * Math.cos(a), k)
        for (const sign of [-1, 1])
          b.tri(
            p(0, -3, k),
            tip,
            p(22 * Math.sin(a + sign * 0.42), 22 * Math.cos(a + sign * 0.42), k),
            sign > 0 ? '#d56f7c' : '#eca096',
          )
        b.line(p(0, 1, k + 0.1), tip, '#af3e59')
      }
      b.ball(...p(0, 2, 6), 6, 5, 2, gilt)
    } else {
      const branch = [
        [-44, -30],
        [-23, -9],
        [-17, 12],
        [4, 23],
        [14, 44],
      ]
      for (let i = 1; i < branch.length; i++)
        b.beam(p(...branch[i - 1]), p(...branch[i]), 4 - 0.7 * i, dark, 3.4 - 0.7 * i, 4)
      b.path([p(-26, -16), p(-10, -8), p(17, -13), p(39, 2)], wood)
      b.path([p(-17, 12), p(-36, 16), p(-42, 27)], wood)
      for (const [u, v, k] of [
        [-34, 16, 8],
        [-14, 10, 10],
        [-4, 19, 7],
        [10, 35, 8],
        [16, -12, 8],
        [35, 0, 5],
      ]) {
        rosette(b, ...p(u, v, 4), k, k === 8 ? '#cb5048' : '#e68271', (-s * Math.PI) / 2)
      }
      b.quad(p(25, 25), p(25, 33), p(32, 33), p(32, 25), scarlet)
    }
    const rim = (i, k) => p(k * Math.cos((TAU * i) / 28), k * Math.sin((TAU * i) / 28))
    for (let j = 0; j < 28; j++) b.line(rim(j, 54), rim(j + 1, 54), lotus ? gilt : '#c9a16a')
  }
}

// A folded cloth tied at the nape. A low crown leaves the whole face open.
export function workCloth(b, light) {
  const c = light ? '#eee0ba' : '#365258',
    hem = light ? '#c6a373' : '#638384'
  const edge = (j, k) => {
    const a = (j * TAU) / 16,
      r = [37, 39, 33, 23, 0][k],
      y = [218, 229, 243, 250, 253][k]
    return [r * Math.cos(a) - k * 3, y + (4 - k) * (Math.sin(2 * a) + 1.5 * Math.cos(a)), r * Math.sin(a)]
  }
  for (let j = 0; j < 16; j++) {
    for (let k = 0; k < 4; k++)
      b.quad(
        edge(j, k),
        edge(j + 1, k),
        edge(j + 1, k + 1),
        edge(j, k + 1),
        c,
        k === 0 ? 0.9 : j % 2 ? 0.96 : 1,
      )
    b.line(edge(j, 1), edge(j + 1, 1), hem)
  }
  oval(b, -37, 224, 0, 11, 10, 13, c)
  for (const s of [-1, 1]) {
    const p = (j, k) => [-39 - j * 5 + 3 * k, 224 - j * (7 + s) + 4 * Math.sin(j), s * (j * 5 + 4) + k * 8]
    for (let j = 0; j < 4; j++) {
      b.quad(p(j, 1), p(j, -1), p(j + 1, -1), p(j + 1, 1), c, j % 2 ? 0.94 : 1)
      b.line(p(j, 1), p(j + 1, 1), hem)
    }
  }
}

export function luggage(b, job) {
  const books = job === 'scholar',
    knot = job === 'traveller'
  if (!books)
    for (const s of [-1, 1]) {
      b.beam([-66, 154, s * 30], [-7, 168, s * 26], 4, wood)
      b.beam([-7, 168, s * 26], [21, 125, s * 27], 4, wood)
    }
  if (knot) {
    oval(b, -58, 128, 0, 37, 38, 49, '#46646a', 12)
    for (let j = 0; j < 9; j++) {
      const t = (j * TAU) / 9
      b.path(
        [
          [-57, 94, 0],
          [-57 + 35 * Math.cos(t), 113, 47 * Math.sin(t)],
          [-59 + 38 * Math.cos(t), 133, 50 * Math.sin(t)],
          [-62, 165, 0],
        ],
        '#a1b4a6',
      )
    }
    oval(b, -64, 164, 0, 13, 8, 11, '#39565c')
    for (const s of [-1, 1]) b.beam([-64, 164, 0], [-74, 174, s * 22], 4, '#587576', 9)
    b.beam([-56, 104, -39], [-56, 104, 39], 13, ivory, 13, 10)
    for (const s of [-1, 1]) b.beam([-56, 104, s * 21], [-56, 104, s * 28], 14, dark, 14)
    return
  }
  b.box(-65, 79, 0, 57, books ? 18 : 89, 96, books ? '#6f4832' : '#8a442b')
  if (books) {
    for (let j = 0; j < 4; j++) {
      const y = 98 + j * 14
      b.box(-66, y, 0, 51, 12, 89, ivory, false)
      b.box(-66, y + 10, 0, 53, 4, 92, j % 2 ? '#3f615d' : '#34465e', false)
      b.box(-92, y, 0, 3, 13, 92, j % 2 ? '#3f615d' : '#34465e', false)
      b.box(-94, y + 2, 18, 1, 8, 35, ivory, false)
    }
    for (const s of [-1, 1]) b.beam([-68, 154, s * 22], [-78, 223 + s * 10, s * 22], 15, ivory, 15, 10)
    for (const s of [-1, 1]) b.beam([-75, 194, s * 22], [-76, 201, s * 22], 16, scarlet, 16, 10)
  } else {
    for (let j = 0; j < 3; j++) {
      b.box(-95, 90 + 20 * j, 0, 4, 18, 81, '#a65d37')
      b.box(-99, 97 + 20 * j, 0, 5, 6, 16, gilt, false)
    }
    b.box(-65, 158, 0, 63, 10, 101, wood)
    for (const y of [82, 153]) b.box(-65, y, 0, 62, 5, 103, '#633122', false)
  }
  for (const s of [-1, 1]) {
    for (const x of [-92, -39]) b.box(x, 79, s * 48, 6, books ? 109 : 90, 6, wood, false)
    b.box(-65, 80, s * 50, 8, books ? 99 : 78, 5, dark, false)
    b.box(-65, 125, s * 53, 9, 10, 2, gilt, false)
  }
  if (books) {
    for (const s of [-1, 1]) {
      b.beam([-78, 222 + s * 10, s * 22], [-78, 228 + s * 10, s * 22], 3.2, wood)
      b.beam([-78, 227 + s * 10, s * 22], [-78, 230 + s * 10, s * 22], 4, dark)
    }
    for (const y of [82, 152, 174]) b.box(-65, y, 0, 63, 6, 104, wood)
  }
}
