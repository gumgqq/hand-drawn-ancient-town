import { TAU, washPanel } from './ink.js'
import { canopy } from './festivalStreet.js'
import { rice, tassel } from './festivalSilk.js'
export { hanging } from './festivalSilk.js'
import { silkLamp } from './finishes.js'
import { basket, rosette } from './basketry.js'
import { blossom, spray } from './botany.js'
import { oval } from './ornament.js'

// Like the hand props, all measurements here are thousandths of a tile.
// The two faces of the stand are visible from opposite sides of the street.
const wood = '#773f2c',
  dark = '#472e24',
  red = '#bc3124',
  gold = '#df9f42',
  paper = '#fff0cb',
  jade = '#397464',
  blue = '#285666',
  ink = '#282f36'
const sides = [-1, 1]
export const fabrics = {
  spring: red,
  lantern: '#d45b2e',
  qingming: '#648553',
  shangsi: '#b95c59',
  dragon: '#28645a',
  qixi: '#614773',
  moon: '#30576b',
  chongyang: '#a64b2b',
  winter: '#3c6071',
  eve: '#972d26',
}

function turned(b, x, y, h, r, c, top = r) {
  b.beam([x, y, 0], [x, y + h, 0], r, c, top, 14)
}
function lamp(b, x, y, k) {
  b.at(x, y - 30 * k, 0, 0, k * 1000, () => silkLamp(b))
  b.lamp(x, y - 96 * k, 0, 0.53 * k)
}
function post(b, x, y, c, rise = 0) {
  turned(b, x, -148 - rise, 192, 41, '#8d8272', 32)
  turned(b, x, 43 - rise, y - 43 + rise, 17, wood, 12)
  for (const k of [50 - rise, y - 57, y + 17]) {
    turned(b, x, k, 23, 20, c, 17)
    turned(b, x, k + 19, 5, 21, gold)
  }
  b.ball(x, y + 45, 0, 16, 24, 16, gold)
}
function cord(b, a, d) {
  b.beam(a, d, 3.3, '#ab763a', 3.3, 4)
}
function crackers(b, x, y) {
  cord(b, [x, y, 0], [x, y - 213, 0])
  for (let i = 0; i < 11; i++) {
    const s = i % 2 ? 1 : -1,
      a = [x, y - i * 17, 0],
      d = [x + 37 * s, y - i * 17 - 32, 10 * Math.sin(i)]
    b.beam(a, d, 10, i % 3 ? red : '#df4623', 10, 6)
    b.beam(d, [d[0] + 4 * s, d[1] - 4, d[2]], 10, gold, 10, 6)
  }
  tassel(b, x, y - 214, 0, red)
}
function sprig(b, x, y, s, kind) {
  const green = kind === 'qingming',
    flowers = kind === 'shangsi'
  const tip = [x + s * 77, y + 105, 4]
  b.beam([x, y - 92, 0], tip, 6, flowers ? wood : '#677444', 3)
  for (let k = 0; k < 6; k++) {
    const root = [x + s * (11 * k + 2), y - 85 + 31 * k, 0],
      dx = s * (k % 2 ? 1 : -1)
    if (green) {
      const start = [root[0] + 90 * dx, root[1] + 32, 0]
      b.beam(root, start, 3, '#777239', 1.6)
      let a = start
      for (let j = 0; j < 7; j++) {
        const p = [start[0] + 22 * dx * Math.sin(j * 0.37), start[1] - 38 * (j + 1), 12 * Math.cos(j + k)]
        const u = [p[0] + (j % 2 ? 18 : -18), p[1] - 19, p[2]]
        b.line(a, p, '#897344')
        b.tri(a, p, u, (k + j) % 2 ? '#78954c' : '#b6bc57')
        a = p
      }
    } else {
      const p = [root[0] + dx * (57 + 23 * Math.cos(k)), root[1] + 48, 21 * Math.sin(k)]
      b.beam(root, p, 3, flowers ? wood : jade, 1.8)
      spray(b, ...p, k, flowers ? 27 : 45, flowers ? '#83a258' : '#61905c', 6)
      if (flowers) {
        blossom(b, ...p, 28, k % 2 ? '#f18a84' : '#ffd2bb')
        b.ball(p[0] + 15, p[1] + 15, p[2], 9, 12, 9, '#c65e52')
      }
    }
  }
  turned(b, x, y - 94, 28, 15, red)
}

// Shared pottery profiles keep the inside of a bowl below its glazed lip.
// The final radius can also narrow again, to form an open jar or brazier.
function wheel(b, x, y, rows, n = 16) {
  const p = (i, j) => {
    const [h, r] = rows[i]
    const a = (j * TAU) / n
    return [x + r * Math.cos(a), y + h, r * Math.sin(a)]
  }
  for (let i = 1; i < rows.length; i++)
    for (let j = 0; j < n; j++) {
      const [, r, c, low = 0.87, high = 1.07] = rows[i]
      if (!r) b.tri(p(i - 1, j), p(i - 1, j + 1), p(i, j), c)
      else if (!rows[i - 1][1]) b.tri(p(i - 1, j), p(i, j), p(i, j + 1), c)
      else washPanel(b, p(i - 1, j), p(i - 1, j + 1), p(i, j + 1), p(i, j), c, low, high)
    }
}

function lotus(b, x, y) {
  b.finish(2, () => oval(b, x, y + 48, 0, 36, 53, 36, '#fdd073'))
  for (let i = 0; i < 14; i++) {
    const a = (i * TAU) / 14
    const row = i % 2
    const p = (t, s) => {
      const d = 12 + (row ? 72 : 47) * Math.sin(t * 1.53)
      const u = a + s * (0.46 - 0.38 * row * 0.14) * Math.sin(t * Math.PI) ** 0.7
      return [
        x + d * Math.cos(u),
        y + (row ? 65 : 92) * t - 12 * Math.abs(s) * Math.sin(t * Math.PI),
        d * Math.sin(u),
      ]
    }
    for (const s of sides) {
      for (let j = 0; j < 4; j++) {
        const t = j / 4,
          u = t + 0.25
        const c = ['#d75642', '#ef7e68', '#f69986', '#e67869'][j]
        washPanel(b, p(t, 0), p(t, s), p(u, s), p(u, 0), c, 0.79, 1.18, 1, 0.85)
        b.line(p(t, s), p(u, s), '#f9cd9c')
      }
    }
  }
  wheel(
    b,
    x,
    y,
    [
      [-10, 0],
      [-10, 38, blue],
      [4, 48, jade],
      [12, 20, gold],
    ],
    12,
  )
  b.lamp(x, y + 49, 0, 0.43)
}

export function bowl(b, x, y, c) {
  wheel(
    b,
    x,
    y,
    [
      [0, 0],
      [0, 17, blue],
      [6, 19, jade],
      [10, 25, c],
      [21, 36, c],
      [34, 41, c],
      [37, 43, gold],
      [38, 38, '#f5d8a1'],
      [30, 35, paper],
      [30, 0, '#a45427'],
    ],
    14,
  )
}

function jar(b, x) {
  wheel(
    b,
    x,
    0,
    [
      [0, 0],
      [0, 33, blue],
      [9, 33, jade],
      [19, 44, '#75a59a'],
      [46, 55, '#7bb3a2'],
      [76, 54, '#99c1ae'],
      [100, 44, '#9dc7b4'],
      [122, 23, '#bdd6bc'],
      [145, 21, jade],
      [149, 25, gold],
      [156, 24, '#a9c9b0'],
      [159, 0, '#b6d5bb'],
    ],
    20,
  )
  oval(b, x, 162, 0, 9, 9, 9, jade)
  const a = [x + 34, 67, 0],
    d = [x - 46, 56, 0]
  const spout = (t) => [a[0] + 53 * t + 4 * Math.sin(t * TAU), a[1] + 71 * t, 0]
  const handle = (t) => [d[0] + 19 * t - 39 * Math.sin(t * Math.PI), d[1] + 76 * t, 0]
  for (let j = 0; j < 9; j++) {
    const v = j / 9,
      t = (j + 1) / 9
    b.beam(spout(v), spout(t), 20 - 13 * v, '#92bda9', 20 - 13 * t, 8)
    b.beam(handle(v), handle(t), 7, jade, 7, 7)
  }
  oval(b, ...spout(1), 8, 5, 9, gold, 7)
  for (const s of sides)
    for (let j = -2; j <= 2; j++) {
      const p = (h) => [
        x + 52 * Math.sin(j * 0.54 + 0.16 * Math.sin(h)),
        37 + 44 * h,
        52 * s * Math.cos(j * 0.54 + 0.16 * Math.sin(h)),
      ]
      b.path([p(0), p(0.32), p(0.73), p(1)], '#78a499')
    }
}

function moonCake(b, x, y) {
  const p = (j, h, r) => {
    const a = (j * TAU) / 36
    const d = r * (1 + 0.052 * Math.cos(a * 12))
    return [x + Math.cos(a) * d, y + h, Math.sin(a) * d]
  }
  const rows = [
    [0, 45],
    [5, 49, '#a65521'],
    [29, 50, '#d78a38'],
    [36, 48, '#b3581d'],
    [39, 44, '#e8983d'],
    [39, 39, '#efab50'],
    [37, 37, '#9c4a1f'],
    [37, 34, '#a45320'],
    [39, 32, '#e29a3d'],
  ]
  for (let j = 0; j < 36; j++) {
    for (let i = 1; i < rows.length; i++) {
      const [h, r] = rows[i - 1],
        [u, v, c] = rows[i]
      washPanel(b, p(j, h, r), p(j + 1, h, r), p(j + 1, u, v), p(j, u, v), c, 0.8, 1.19)
    }
    b.tri(p(j, 39, 32), p(j + 1, 39, 32), p(0, 39, 0), '#bd6729')
  }
  for (let j = 0; j < 6; j++) {
    const a = 6 * j
    b.quad(p(a, 41, 4), p(a - 2, 41, 18), p(a, 42, 32), p(a + 2, 41, 18), '#efa949')
    b.line(p(a, 42, 5), p(a, 43, 24), '#be6726')
  }
  oval(b, x, y + 42, 0, 7, 3, 7, gold, 6)
}

// Pinched, pleated dough with a crescent-shaped footprint.
function dumpling(b) {
  const p = (j, i, s) => {
    const t = j / 10,
      u = 2 * t - 1,
      q = Math.sin(t * Math.PI) ** 0.63
    const [r, h] = [
      [10, 1],
      [14, 10],
      [10, 22],
      [3, 29],
      [2, 34],
    ][i]
    const fold = Math.cos(j * Math.PI) * (i > 2 ? 2 : 0.4)
    return [10 * u * u + s * r * q + fold, h * (0.48 + 0.52 * q), 27 * u]
  }
  for (let j = 0; j < 10; j++) {
    for (const s of sides)
      for (let i = 0; i < 4; i++) {
        washPanel(
          b,
          p(j, i, s),
          p(j + 1, i, s),
          p(j + 1, i + 1, s),
          p(j, i + 1, s),
          paper,
          0.78 + i * 0.045,
          1,
        )
      }
    b.quad(p(j, 4, -1), p(j + 1, 4, -1), p(j + 1, 4, 1), p(j, 4, 1), '#f2d6a6')
  }
}

function offering(b, x, kind) {
  wheel(b, x, 0, [
    [0, 0],
    [0, 43, blue],
    [6, 47, jade],
    [13, 67, '#c5cfac'],
    [21, 78, '#e8d6ac'],
    [24, 78, gold],
    [24, 72, paper],
    [15, 57, paper],
    [15, 0, '#eee7cc'],
  ])
  if (kind === 'moon') {
    moonCake(b, x, 15)
    moonCake(b, x + 4, 57)
    return
  }
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5,
      u = x + 44 * Math.cos(a),
      z = 44 * Math.sin(a)
    if (kind === 'winter') b.at(u, 16, z, -a, 1, dumpling)
    else {
      const c = i % 2 ? '#ed9d2c' : '#c33c1d'
      oval(b, u, 37, z, 24, 23, 22, c, 7)
      b.tri([u, 59, z], [u + 16, 70, z + 5], [u + 20, 62, z], jade)
    }
  }
  if (kind === 'eve') {
    oval(b, x, 59, 0, 29, 28, 29, '#e98022', 8)
    b.tri([x, 85, 0], [x - 20, 98, 4], [x - 32, 88, 0], jade)
  }
}

function drum(b) {
  const rows = [
    [0, 0],
    [0, 70, dark],
    [10, 82, wood],
    [17, 81, gold],
    [26, 83, red],
    [34, 86, '#752624'],
    [76, 95, '#c43322'],
    [118, 86, red],
    [125, 84, dark],
    [137, 83, red],
    [142, 84, gold],
    [147, 83, wood],
    [147, 79, '#dbc495'],
    [148, 0, paper],
  ]
  wheel(b, 0, 0, rows, 24)
  const p = (a, y, r) => [Math.cos(a) * r, y, Math.sin(a) * r]
  for (let i = 0; i < 24; i++) {
    const a = (TAU * i) / 24
    for (const y of [24, 131]) b.ball(...p(a, y, 84), 5, 5, 5, gold)
    const mark = (t, y) => p(a + (t * TAU) / 24, y, 96 - 0.2 * Math.abs(76 - y))
    b.path([mark(-0.5, 113), mark(0, 76), mark(0.5, 113)], '#e49e51')
    b.path([mark(-0.5, 39), mark(0, 76), mark(0.5, 39)], '#ecbd59')
  }
  for (const s of sides) {
    const a = [-88, 161 + 7 * s, 44 * s],
      d = [77, 161 + 7 * s, -31 * s]
    b.beam(a, d, 6, '#723e25', 8, 8)
    oval(b, ...d, 11, 10, 10, '#8e472d', 8)
  }
}

function steamer(b) {
  wheel(
    b,
    0,
    0,
    [
      [0, 0],
      [0, 70, dark],
      [11, 79, ink],
      [16, 82, '#996632'],
      [57, 85, '#645147'],
      [64, 85, dark],
      [66, 74, gold],
      [81, 74, '#d8662d'],
      [88, 85, ink],
      [108, 91, ink],
      [112, 93, '#88603b'],
      [120, 82, dark],
    ],
    20,
  )
  for (let i = 0; i < 16; i++) {
    const t = (i * TAU) / 16,
      u = ((i + 1) * TAU) / 16
    const p = (a, y, r) => [r * Math.cos(a), y, r * Math.sin(a)]
    b.finish(1, () => b.tri(p(t, 64, 76), p(u, 64, 76), p(t + 0.12, 88, 78), i % 2 ? '#f4a035' : '#f7621c'))
    b.line(p(t, 18, 82), p(t, 57, 86), '#483028')
  }
  for (const y of [120, 165]) {
    wheel(
      b,
      0,
      y,
      [
        [0, 83],
        [1, 89, wood],
        [5, 90, '#a56632'],
        [13, 90, '#f1bd79'],
        [31, 90, '#ce9256'],
        [36, 91, '#956134'],
        [42, 90, '#e4a568'],
        [45, 89, '#ab7234'],
        [45, 82, '#ecc487'],
        [28, 82, wood],
        [28, 0, '#b7824e'],
      ],
      22,
    )
    for (let j = 0; j < 20; j++) {
      const a = (j * TAU) / 20
      const point = (h) => [90 * Math.cos(a), y + h, 90 * Math.sin(a)]
      b.line(point(12), point(34), '#c48644')
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6
    b.at(48 * Math.cos(a), 194, 48 * Math.sin(a), -a, 1.1, dumpling)
  }
  b.at(0, 194, 0, 0.66, 1, dumpling)
  b.lamp(0, 78, 0, 0.42)
}

function threads(b) {
  const yarn = [red, '#df9a29', jade, '#fff5d5', '#784a83']
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 81,
      c = yarn[i],
      h = 91 + 11 * Math.sin(i * 2.43)
    wheel(
      b,
      x,
      0,
      [
        [0, 0],
        [0, 28, dark],
        [8, 33, gold],
        [12, 29, '#b1632b'],
        [20, 30, c],
        [h - 23, 30, c],
        [h - 12, 28, c],
        [h - 8, 34, gold],
        [h, 33, wood],
        [h, 14, gold],
        [h + 4, 12, wood],
        [h, 0, dark],
      ],
      12,
    )
    for (let j = 0; j < 6; j++) {
      const thread = (a) => [
        x + 30.5 * Math.cos(a),
        14 + ((h - 34) * j) / 6 + 7 * Math.sin(a + j),
        30.5 * Math.sin(a),
      ]
      b.path(
        Array.from({ length: 13 }, (_, k) => thread((TAU * k) / 12)),
        j % 2 ? '#b77452' : '#fbd38b',
      )
    }
    const point = (t) => [
      x * (1 - t),
      h + (252 - h) * t - 46 * Math.sin(t * Math.PI),
      8 * Math.sin(i + t * Math.PI),
    ]
    for (let j = 0; j < 6; j++) b.beam(point(j / 6), point((j + 1) / 6), 2.6, c, 2.6, 4)
  }
  b.beam([0, 93, 0], [0, 214, 0], 4, '#e8c66f', 6, 8)
  for (const s of sides) {
    const p = (t) => [s * 12 * Math.sin(t * Math.PI), 210 + 73 * t, 0]
    for (let j = 0; j < 6; j++) b.beam(p(j / 6), p((j + 1) / 6), 3, gold, 3)
  }
}

function asters(b, x) {
  wheel(b, x, 0, [
    [0, 0],
    [0, 42, blue],
    [6, 44, '#ba8d51'],
    [21, 55, jade],
    [53, 60, '#6a9d8e'],
    [65, 55, jade],
    [70, 66, '#8cbdac'],
    [74, 68, gold],
    [80, 64, '#b3c9b6'],
    [80, 57, paper],
    [66, 55, jade],
    [64, 0, dark],
  ])
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      u = x + 51 * Math.cos(a),
      v = 45 * Math.sin(a),
      h = 127 + 82 * Math.sin(i * 3.41) ** 2
    b.beam([x, 78, 0], [u, h, v], 3, '#587944')
    spray(b, u, h - 38, v, a, 42, '#678346', 4)
    rosette(b, u, h, v, 38, i % 3 ? '#f3b322' : '#ffdb64', 0.67 * Math.sin(a))
  }
}

// A shallow carved tray follows a closed S-shaped channel. The moving cup
// samples this very same path in both directions around the loop.
export function stream(a) {
  return [310 * Math.cos(a), 0, 44 * Math.sin(a) + 8 * Math.sin(2 * a)]
}
function waterTray(b) {
  b.box(0, 0, 0, 704, 12, 166, wood, false)
  b.box(0, 11, 0, 718, 18, 175, '#ba8856', false)
  for (const s of sides) {
    b.box(0, 19, 84 * s, 718, 4, 7, gold, false)
    b.box(0, 29, 84 * s, 718, 8, 8, '#7d4b31', false)
    b.box(s * 355, 29, 0, 8, 8, 163, '#7d4b31', false)
  }
  for (let j = 0; j < 64; j++) {
    const edge = (i, r, y) => {
      const a = (i * TAU) / 64,
        [x, , z] = stream(a)
      return [x + r * Math.cos(a), y, z + r * Math.sin(a)]
    }
    for (const s of sides) {
      b.quad(
        edge(j, s * 24, 31),
        edge(j + 1, s * 24, 31),
        edge(j + 1, 0, 31),
        edge(j, 0, 31),
        s > 0 ? '#6aadb0' : '#599598',
      )
      b.line(edge(j, s * 24, 32), edge(j + 1, s * 24, 32), paper)
    }
    if (j % 4 === 0) blossom(b, ...edge(j, -28, 32), 14, '#efad99')
  }
}

function table(b, id, rise) {
  if (rise) b.box(0, 82, 0, 1070, 34, 112, wood, false)
  else
    for (const s of sides) {
      b.box(s * 382, -135, 0, 33, 304, 102, wood, false)
      b.box(s * 382, 22, 0, 62, 25, 125, dark, false)
    }
  b.box(0, 115, 0, 868, 41, 112, wood, false)
  b.box(0, 153, 0, 914, 24, 173, '#a96037', dark)
  b.box(0, 177, 0, 589, 4, 181, fabrics[id], false)
  for (const s of sides) {
    b.box(0, 104, s * 88, 589, 77, 5, fabrics[id], false)
    b.box(0, 111, s * 91, 589, 5, 4, gold, false)
    b.box(0, 171, s * 91, 589, 3, 4, gold, false)
    for (let j = -6; j <= 6; j++) {
      const u = j * 43,
        z = s * 92
      const p = (x, y) => [u + x, 143 + y, z]
      const edge = [p(-22, 0), p(0, 17), p(22, 0), p(0, -17), p(-22, 0)]
      b.path(edge, '#cb9957')
      for (let k = 0; k < 4; k++) {
        const a = (k * TAU) / 4,
          petal = (t, r) => p(r * Math.cos(t), r * Math.sin(t))
        b.quad(p(0, 0), petal(a - 0.72, 5), petal(a, 11), petal(a + 0.72, 5), '#e9b361')
      }
    }
    for (const x of [-270, -235, 235, 270]) tassel(b, x, 104, s * 87, gold)
  }
  b.at(0, 181, 0, 0, 1, () => {
    if (id === 'shangsi') {
      waterTray(b)
      for (const s of sides) {
        const x = 402 * s
        wheel(b, x, 0, [
          [0, 0],
          [0, 28, jade],
          [6, 31, blue],
          [18, 38, jade],
          [50, 44, '#5b937c'],
          [73, 35, '#7ea894'],
          [92, 19, '#8cb49e'],
          [114, 17, jade],
          [121, 25, gold],
          [127, 27, '#c5d1b5'],
          [127, 17, blue],
          [106, 0, dark],
        ])
        b.at(x, 188, 0, 0, 0.94, () => sprig(b, 0, 0, -s, id))
      }
      return
    }
    if (id === 'dragon') drum(b)
    if (id === 'winter') steamer(b)
    if (id === 'eve') {
      wheel(b, 0, 0, [
        [0, 0],
        [0, 59, dark],
        [5, 60, gold],
        [22, 52, wood],
        [28, 65, gold],
        [46, 76, '#925536'],
        [70, 83, wood],
        [76, 84, gold],
        [81, 80, dark],
        [80, 73, gold],
        [75, 69, ink],
        [73, 0, '#c17636'],
      ])
      wheel(
        b,
        0,
        73,
        [
          [0, 25],
          [36, 22, ink],
          [39, 24, gold],
          [46, 24, wood],
          [46, 19, gold],
          [36, 15, ink],
          [33, 0, dark],
        ],
        12,
      )
      for (let j = 0; j < 8; j++) {
        const a = (j * TAU) / 8
        oval(b, 47 * Math.cos(a), 80, 47 * Math.sin(a), 14, 10, 12, j % 2 ? '#f4da98' : '#c13f23', 6)
      }
    }
    if (id === 'qixi') threads(b)
    for (const s of sides) {
      const x = 327 * s
      if (id === 'dragon') {
        basket(b, x, 0, 0, 87, 80, 66)
        rice(b, x + 36, 82, 0.8)
        rice(b, x - 37, 85, 0.87)
      }
      if (id === 'chongyang') asters(b, x)
      if (id === 'qixi' || id === 'moon') lotus(b, x, 10)
      if (id === 'eve' || id === 'winter') {
        offering(b, x, id)
        bowl(b, 173 * s, 0, '#babda2')
      }

      if (id === 'moon') offering(b, 110 * s, id)
    }
    if (id === 'chongyang') {
      jar(b, -66)
      for (const x of [67, 172]) bowl(b, x, 0, '#b1c6a3')
    }
  })
}

// Two arcs of hanging stars meet above the eye of the embroidery needle.
function stars(b) {
  const bead = (x, y, r, colour) => {
    const edge = (i, k, z) => [
      x + r * k * Math.cos((i * TAU) / 8),
      y + r * k * Math.sin((i * TAU) / 8),
      z * r,
    ]
    for (let j = 0; j < 8; j++) {
      const d = j % 2 ? 0.54 : 1
      const e = j % 2 ? 1 : 0.54
      for (const s of sides) {
        const tip = [x, y, 0.42 * r * s]
        b.tri(tip, edge(j, d * 0.8, 0.13 * s), edge(j + 1, e * 0.8, 0.13 * s), colour, 1 - 0.15 * (j % 2))
        b.quad(
          edge(j, d * 0.8, 0.13 * s),
          edge(j, d, 0),
          edge(j + 1, e, 0),
          edge(j + 1, e * 0.8, 0.13 * s),
          gold,
        )
        b.line(edge(j, d, 0), edge(j + 1, e, 0), '#925323')
      }
    }
    b.finish(2, () => oval(b, x, y, 0, 0.39 * r, 0.39 * r, 0.49 * r, '#ffe494', 7))
  }
  for (const s of sides) {
    const point = (i) => [s * (61 + 54 * i), 584 + 27 * i + 29 * Math.sin(2 * i + s), 0]
    for (let i = 0; i < 5; i++) {
      const [x, y] = point(i)
      if (i) cord(b, point(i - 1), point(i))
      bead(x, y, i === 0 ? 38 : i === 2 ? 28 : 19, i % 2 ? blue : '#614773')
      if (i === 0 || i === 2) {
        cord(b, [x, y, 0], [x, 809, 0])
        tassel(b, x, y - (i === 0 ? 36 : 26), 0, i === 0 ? red : gold, 0.95)
      }
    }
    cord(b, point(4), [s * 289, 812, 0])
    cord(b, point(0), [0, 684, 0])
  }
  bead(0, 684, 33, red)
}

// A winter plum on indigo silk or pink peach on rose silk. The split
// curtain carries the design through the folds on both sides.
function fringe(b, c, winter) {
  for (let j = 0; j < 5; j++) {
    const point = (u, v, d = 0) => [
      (j + u - 2.5) * 104,
      808 - v * (137 + 68 * (1 - Math.abs(j - 2) * 0.5) + 25 * Math.sin(u * Math.PI)),
      11 * Math.sin(u * TAU + j * 0.9) * v + d,
    ]
    for (let i = 0; i < 12; i++) {
      const u = i / 12,
        v = (i + 1) / 12
      for (const [a, d, colour] of [
        [0, 0.13, winter ? blue : red],
        [0.13, 0.17, gold],
        [0.17, 0.82, c],
        [0.82, 0.86, gold],
        [0.86, 0.94, c],
        [0.94, 1, winter ? '#214764' : '#943333'],
      ])
        washPanel(
          b,
          point(u, a),
          point(v, a),
          point(v, d),
          point(u, d),
          colour,
          0.84,
          1.17,
          1 + 0.14 * Math.sin(u * TAU + j * 0.9),
          1 + 0.14 * Math.sin(v * TAU + j * 0.9),
        )
    }
    for (const s of sides) {
      const p = (a, r, k) => point(0.5 + r * Math.cos(a), 0.51 + 0.53 * r * Math.sin(a), s * k)
      const t = 0.91 * j
      for (let i = 0; i < 5; i++) {
        const a = t + (i * TAU) / 5
        const hue = winter ? '#e76049' : '#ffd7aa'
        b.quad(p(a, 0.02, 8), p(a - 0.56, 0.23, 8), p(a, 0.35, 9), p(a + 0.56, 0.23, 8), hue)
        b.line(p(a, 0.05, 10), p(a, 0.21, 10), gold)
      }
      oval(b, ...p(0, 0, 10), 7, 7, 4, gold, 6)
    }
    const [x, y, z] = point(0.5, 1)
    tassel(b, x, y, z, gold, 1.17)
  }
}

export function booth(b, id, rise = 0) {
  const c = fabrics[id]
  for (const s of sides) {
    const x = s * 535
    post(b, x, 824, c, rise)
    b.beam([x, 696, 0], [s * 406, 823, 0], 10, wood)
    lamp(b, x * 0.69, 793, 1.08)
    if (id === 'spring' || id === 'eve') {
      cord(b, [s * 486, 747, 0], [s * 486, 652, 0])
      crackers(b, s * 486, 652)
    }
    if (['dragon', 'shangsi', 'qingming'].includes(id)) sprig(b, x, 789, s, id)
    if (id === 'lantern') {
      for (let j = 0; j < 3; j++) {
        const u = s * (300 + 67 * j),
          y = 441 + Math.abs(j - 1) * 48
        cord(b, [s * 369, 598, 0], [u, y, 0])
        b.box(u, y - 137, 0, 46, 137, 6, [paper, gold, red][j], false)
        for (const h of [-130, -9]) b.box(u, y + h, 0, 45, 3, 8, j === 1 ? red : gold, false)
        for (let i = 1; i < 6; i++) {
          const h = y - i * 20 - 7,
            w = 8 + 2 * Math.sin(i + j)
          for (const sign of sides) {
            const pen = (x, k) => [u + sign * x, h + k, 3.7 * sign]
            const c = j === 2 ? paper : ink
            b.line(pen(-w, 3), pen(w, 5), c)
            b.line(pen(-4, 7), pen(i % 2 ? 1 : -5, -5), c)
            b.line(pen(w - 4, 6), pen(w - 3, -6), c)
            b.line(pen(-w, -6), pen(w, -4), c)
          }
        }
        tassel(b, u, y - 136, 0, gold)
      }
    }
  }
  if (id === 'qixi') stars(b)
  if (id === 'winter' || id === 'shangsi') fringe(b, c, id === 'winter')
  canopy(b, c)
  b.box(0, 804, 0, 1254, 30, 40, wood, false)
  b.box(0, 831, 0, 1271, 11, 45, c, false)
  b.box(0, 839, 0, 1271, 5, 45, gold, false)
  if (['spring', 'lantern', 'qingming'].includes(id)) {
    const point = (x) => [x, 130 + 94 * (x / 535) ** 2, 0]
    for (let j = -6; j < 6; j++) cord(b, point((535 * j) / 6), point((535 * (j + 1)) / 6))
    for (let j = -2; j <= 2; j++) {
      const [x, y] = point(j * 174)
      if (id === 'lantern') lotus(b, x, y)
      if (id === 'spring') lamp(b, x, y, 0.62)
      if (id === 'qingming') {
        b.at(x, y, 0, 0, 0.68, () => sprig(b, 0, 93, j % 2 === 0 ? 1 : -1, id))
        b.at(x, y + 18, 0, 0, 0.63, () => tassel(b, 0, 0, 0, '#d17b4a'))
      }
    }
  } else table(b, id, rise)
}
