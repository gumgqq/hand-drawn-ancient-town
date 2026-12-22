import { TAU, washPanel } from './ink.js'
import { oval } from './ornament.js'

// The ornaments hang from the centre of the lintel. Both faces must read
// correctly from either bank, including the brushwork on the silk.
const sides = [-1, 1]
const jade = '#397464',
  gold = '#df9f42',
  light = '#ffda86',
  ink = '#292b30',
  paper = '#fff0cb',
  red = '#b93627'
const mix = (p, q, t) => p.map((v, i) => v + t * (q[i] - v))

function cord(b, a, d) {
  b.beam(a, d, 3, '#906031', 3, 5)
}

// Flattened, tapered brushwork for calligraphy and vein markings.
function stroke(b, path, c) {
  for (let j = 1; j < path.length; j++) {
    const [x, y, z, r] = path[j - 1],
      [u, v, w, s] = path[j]
    const length = Math.hypot(u - x, v - y)
    const dx = (y - v) / length,
      dy = (u - x) / length
    b.quad(
      [x + r * dx, y + r * dy, z],
      [u + s * dx, v + s * dy, w],
      [u - s * dx, v - s * dy, w],
      [x - r * dx, y - r * dy, z],
      c,
    )
  }
}

// The skirt is pleated around its neck with a small drift at the tips.
export function tassel(b, x, y, z, c, k = 1) {
  b.at(x, y, z, 0, k, () => {
    oval(b, 0, -6, 0, 8, 10, 8, '#c58034', 7)
    b.beam([0, -11, 0], [0, -21, 0], 7, c, 7, 7)
    b.beam([0, -16, 0], [0, -19, 0], 8, light, 8, 7)
    for (let j = 0; j < 12; j++) {
      const p = (i, t) => {
        const a = (i * TAU) / 12,
          r = 6 + t * (i % 2 ? 6 : 9)
        return [r * Math.cos(a) + 3 * t * t, -20 - (36 + 3 * Math.cos(a * 4)) * t, r * Math.sin(a)]
      }
      washPanel(b, p(j, 0), p(j + 1, 0), p(j + 1, 1), p(j, 1), c, 0.61, 1.18, 1, 0.86)
      if (j % 2) b.line(p(j, 0), p(j, 1), '#e5944f')
    }
  })
}

function blessing(b) {
  cord(b, [0, 0, 0], [0, -42, 0])
  for (const s of sides) {
    const p = (x, y, z) => [s * x, y - 225, s * z]
    const corner = (r, i, h) => p(r * Math.sin((i * Math.PI) / 2), r * Math.cos((i * Math.PI) / 2), h)
    const rows = [
      [193, 0],
      [189, 10, '#9e3625'],
      [184, 13, gold],
      [171, 13, '#a3261b'],
      [168, 13, light],
      [146, 13, red],
      [0, 13, '#cc3826'],
    ]
    for (let j = 0; j < 4; j++) {
      for (let i = 1; i < rows.length; i++) {
        const [a, u] = rows[i - 1],
          [d, v, c] = rows[i]
        if (d)
          washPanel(b, corner(a, j, u), corner(a, j + 1, u), corner(d, j + 1, v), corner(d, j, v), c, 0.88, 1)
        else b.tri(corner(a, j, u), corner(a, j + 1, u), p(0, 0, v), c)
      }
      // Four stylised plum blossoms in the corners of the paper.
      const flower = (a, r, h) => {
        const t = (j * Math.PI) / 2
        return p(136 * Math.sin(t) + r * Math.cos(a), 136 * Math.cos(t) + r * Math.sin(a), h)
      }
      for (let i = 0; i < 5; i++) {
        const a = (i * TAU) / 5 + 0.21
        b.quad(flower(a, 2, 14), flower(a - 0.59, 11, 14), flower(a, 17, 14), flower(a + 0.59, 11, 14), gold)
      }
      oval(b, ...flower(0, 0, 15), 4, 4, 2, light, 6)
    }
    const glyph = [
      [
        [-70, 86, 3],
        [-56, 76, 11],
        [-50, 64, 7],
      ],
      [
        [-91, 48, 4],
        [-82, 46, 9],
        [-53, 51, 6],
        [-38, 52, 8],
        [-47, 38, 10],
        [-72, 2, 7],
        [-101, -15, 1],
      ],
      [
        [-62, 20, 8],
        [-62, -61, 10],
        [-58, -87, 5],
      ],
      [
        [-56, 14, 3],
        [-36, 2, 8],
        [-31, -11, 4],
      ],
      [
        [-19, 78, 3],
        [-6, 75, 8],
        [62, 80, 7],
        [76, 77, 5],
      ],
      [
        [-7, 55, 7],
        [-3, 10, 8],
      ],
      [
        [-8, 51, 5],
        [58, 54, 8],
        [57, 13, 8],
      ],
      [
        [-4, 16, 6],
        [58, 18, 4],
      ],
      [
        [-17, 0, 7],
        [-15, -70, 9],
        [-13, -84, 4],
      ],
      [
        [-16, -5, 5],
        [75, -1, 9],
        [72, -70, 9],
        [69, -84, 4],
      ],
      [
        [-14, -73, 6],
        [74, -70, 6],
      ],
      [
        [28, -5, 8],
        [27, -72, 6],
      ],
      [
        [-11, -37, 5],
        [69, -34, 5],
      ],
    ]
    for (const path of glyph) {
      stroke(
        b,
        path.map(([x, y, r]) => [...p(x + 2, y - 4, 14), r * 1.12]),
        '#922118',
      )
      stroke(
        b,
        path.map(([x, y, r]) => [...p(x, y, 16), r]),
        '#ffe097',
      )
    }
  }
  tassel(b, 0, -415, 0, gold, 1.25)
}

// Hollow carp lantern built over curved hoops. Scales, fins and eyes
// attach to the same cross sections on the two sides of the body.
function fish(b) {
  const rows = [
    [-208, 7, 13, 15],
    [-195, 11, 38, 40],
    [-162, 12, 67, 61],
    [-116, 8, 83, 75],
    [-62, 1, 94, 82],
    [-6, -3, 88, 76],
    [48, -6, 71, 56],
    [93, -7, 46, 35],
    [127, -3, 26, 21],
    [147, 3, 18, 13],
  ]
  const xy = (u) => {
    for (let j = 1; j < rows.length; j++)
      if (u <= rows[j][0])
        return mix(rows[j - 1], rows[j], (u - rows[j - 1][0]) / (rows[j][0] - rows[j - 1][0]))
    return rows[rows.length - 1]
  }
  const at = (x, a, s = 1, lift = 0) => {
    const [, y, r, d] = xy(x)
    return [x, -238 + y + r * Math.sin(a), s * (d + lift) * Math.cos(a)]
  }
  cord(b, [0, 0, 0], [-98, -172, 0])
  cord(b, [0, 0, 0], [91, -207, 0])
  const colours = ['#ffee9d', '#ffd17b', '#f69b4d', '#ee6238', '#d63b28', '#c32823', '#a52a24', '#96271f']
  b.finish(1, () => {
    for (const s of sides) {
      for (let i = 0; i < 8; i++) {
        const a = ((i - 4) * Math.PI) / 8,
          t = a + Math.PI / 8
        for (let j = 1; j < rows.length; j++) {
          const x = rows[j - 1][0],
            u = rows[j][0]
          washPanel(b, at(x, a, s), at(u, a, s), at(u, t, s), at(x, t, s), colours[i], 1.1, 0.88, 1, 0.95)
          if (j === 1) b.tri(at(x, a, s), at(x, t, s), [-208, -231, 0], red)
        }
      }
      for (const [j, [x]] of rows.entries()) {
        const path = Array.from({ length: 9 }, (_, i) => at(x, ((i - 4) * Math.PI) / 8, s, 0.9))
        b.path(path, j === 3 ? '#9d2c20' : '#e59249')
      }
    }
  })
  for (const s of sides) {
    for (let i = 0; i < 6; i++) {
      const x = -103 + 33 * i
      for (let j = -2; j <= 2; j++) {
        const a = j * 0.36,
          u = x + (j % 2 ? 14 : 0)
        if (u > 84) continue
        const points = Array.from({ length: 7 }, (_, k) =>
          at(u + 17 * Math.sin((Math.PI * k) / 6), a + (k - 3) * 0.06, s, 2.6),
        )
        b.path(points, j < 0 ? '#fbcc74' : '#ffb356')
      }
    }
    const p = (x, y, z) => [x, y - 238, s * z]
    const eye = (x, y, r, z, d, c) => oval(b, ...p(x, y, z), r, r, d, c, 12)
    eye(-158, 17, 29, 58, 12, '#9f2c1d')
    eye(-158, 17, 25, 64, 11, '#ffe3a1')
    eye(-163, 19, 16, 72, 7, ink)
    eye(-169, 25, 5, 78, 3, paper)
    const barb = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12
      return [
        ...p(-208 - 99 * t + 135 * t * t, -47 * t - 6 * Math.sin(t * Math.PI), 7 + t * 27),
        2.3 - 1.55 * t,
      ]
    })
    stroke(b, barb, '#ab5b32')
    for (const offset of [-2, 5])
      b.path(
        Array.from({ length: 8 }, (_, i) =>
          at(-131 + offset + 21 * Math.sin(i * 0.41), 0.86 - i * 0.26, s, 3),
        ),
        light,
      )
    // One flowing fan for each lobe of the forked tail.
    for (let i = 0; i < 7; i++) {
      const u = i / 7,
        v = (i + 1) / 7
      const fin = (a, k) => [
        132 + (91 + 19 * Math.sin(Math.PI * a)) * k - 32 * k * k * (1 - a),
        -235 + s * (a * (22 + k * 90) - 6 - 7 * k * k),
        13 * Math.sin(a * 5) * k,
      ]
      washPanel(b, fin(u, 0), fin(v, 0), fin(v, 0.88), fin(u, 0.88), '#de4d2c', 0.75, 1.3)
      washPanel(b, fin(u, 0.88), fin(v, 0.88), fin(v, 1), fin(u, 1), '#fca547', 1.13, 0.86)
      b.line(fin(u, 0), fin(u, 1), '#a83523')
    }
    for (let i = 0; i < 8; i++) {
      const fin = (a, k) =>
        p(
          -90 + 29 * a + (106 - 63 * a) * k,
          -7 - 13 * a - (54 + 38 * a) * k,
          85 + 14 * k + 4 * Math.sin(a * 6) * k,
        )
      const u = i / 8,
        v = (i + 1) / 8
      washPanel(b, fin(u, 0), fin(v, 0), fin(v, 0.8), fin(u, 0.8), '#ed7f2a', 0.81, 1.22)
      b.quad(fin(u, 0.8), fin(v, 0.8), fin(v, 1), fin(u, 1), light)
      b.line(fin(u, 0), fin(u, 1), '#bd4627')
    }
  }
  for (let i = 0; i < 10; i++) {
    const fin = (j, k) => [
      -96 + j * 18 + k * 32,
      -177 - j * 2 + k * (41 + 35 * Math.sin((j * Math.PI) / 10)),
      5 * k * Math.sin(j),
    ]
    washPanel(b, fin(i, 0), fin(i + 1, 0), fin(i + 1, 1), fin(i, 1), '#dd552c', 0.8, 1.24)
    b.line(fin(i, 0), fin(i, 1), gold)
  }
  for (const i of [0, 1]) oval(b, -209, -224 - 11 * i, 0, 8, 6, 18, '#e47536', 9)
  tassel(b, -45, -330, 0, gold, 1.1)
}

function swallow(b) {
  const breast = [0, -213, 13]
  cord(b, [0, 0, 0], breast)
  for (const s of sides) {
    const p = (x, y, z = 0) => [x * s, -y, z]
    const wings = [
      [21, 120, 58, 238],
      [62, 111, 98, 216],
      [121, 84, 126, 190],
      [174, 69, 169, 166],
      [226, 63, 205, 135],
      [254, 67, 246, 87],
    ]
    const edge = (i, t) => {
      const [a, u, d, v] = wings[i]
      return p(a + t * (d - a), u + t * (v - u), 15 - (52 * i) / 5 + 13 * Math.sin(t * Math.PI))
    }
    cord(b, [0, 0, 0], edge(3, 0.35))
    for (let i = 0; i < 5; i++) {
      const rows = [
        [0, 0.1, '#374b55'],
        [0.1, 0.17, gold],
        [0.17, 0.24, '#334853'],
        [0.24, 0.57, '#41696c'],
        [0.57, 0.62, '#ebaa56'],
        [0.62, 0.88, '#243945'],
        [0.88, 1, ink],
      ]
      for (const [t, u, c] of rows)
        washPanel(b, edge(i, t), edge(i + 1, t), edge(i + 1, u), edge(i, u), c, 1.19, 0.83)
      const base = edge(i, 0.44),
        tip = edge(i + 1, 0.33)
      b.tri(edge(i, 0.24), tip, edge(i, 0.57), i % 2 ? '#df5a3b' : '#ef9547')
      b.line(base, tip, light)
      b.line(edge(i, 1), edge(i + 1, 1), ink)
    }
    b.tri(edge(0, 0), edge(0, 1), p(47, 226, 9), '#223d46')
    const tail = p(137, 374, -17)
    b.tri(p(0, 271, 6), p(47, 226, 9), tail, '#24363b')
    b.tri(p(47, 226, 9), edge(0, 1), tail, '#24363b')
    b.tri(p(47, 226, 9), edge(0, 1), breast, '#24363b')
    b.tri(p(32, 253, 6), p(59, 235, 9), p(119, 345, -11), '#b34535')
    b.tri(p(42, 241, 9), p(54, 243, 9), p(91, 309, -3), light)
    b.tri(p(0, 96, 0), p(61, 155, 9), breast, ink)
    b.tri(p(61, 155, 9), breast, p(47, 226, 9), '#f5ddb0')
    b.tri(p(47, 226, 9), breast, p(0, 271, 6), '#f5ddb0')
    for (let j = 0; j < 9; j++) {
      const tip = (k, w) => p(136 + Math.sin(0.79 * k) * 11 + 1.6 * k + w, 371 + 11 * k, -17 + 2.5 * k)
      washPanel(b, tip(j, -6), tip(j, 6), tip(j + 1, 6), tip(j + 1, -6), red, 1.17, 0.77)
    }
  }
  oval(b, 0, -123, 10, 45, 46, 27, ink)
  oval(b, 0, -165, 14, 34, 25, 22, '#c84128')
  for (const s of sides) {
    const p = (x, y, z) => [x, -y, 10 + s * z]
    b.tri(p(-11, 119, 30), p(11, 119, 30), p(0, 134, 34), gold)
    for (const f of sides) {
      oval(b, ...p(f * 23, 109, 22), 10, 9, 5, paper, 7)
      oval(b, ...p(f * 21, 108, 26), 6, 6, 3, ink, 7)
    }
  }
}

// Fold a single leaf around a rounded triangular packet. Binding loops
// cross on all three faces, including those turned away from the viewer.
export function rice(b, x, y, k) {
  b.at(x, y, 0, x * 0.012, k, () => {
    const rows = [
      [-47, 0.67],
      [-38, 1],
      [-19, 0.87],
      [0, 0.69],
      [29, 0.34],
      [46, 0.15],
      [54, 0.05],
    ]
    const p = (a, i, lift = 0) => {
      const [h, t] = rows[i]
      const r = t * (53 + 10 * Math.sin(3 * a) + 3 * Math.cos(a)) + lift
      return [r * Math.cos(a) - h * 0.11, h, r * Math.sin(a)]
    }
    for (let i = 0; i < 18; i++) {
      const a = (i * TAU) / 18,
        u = ((i + 1) * TAU) / 18
      for (let j = 1; j < rows.length; j++) {
        const c = i + 2 * j > 18 ? '#689458' : i > 8 ? '#93a549' : '#407963'
        washPanel(b, p(a, j - 1), p(u, j - 1), p(u, j), p(a, j), c, 0.75 + 0.07 * j, 0.81 + 0.07 * j)
        if (i % 2 === 0) b.line(p(a, j), p(a, j - 1), '#7a954c')
      }
      b.tri(p(a, 0), p(u, 0), [0, -47, 0], jade)
      b.tri(p(a, 6), p(u, 6), [0, 55, 0], jade)
      for (const [v, w, c] of [
        [0.64, 0.78, paper],
        [0.83, 0.97, '#e79832'],
        [0.44, 0.57, red],
      ]) {
        const pt = (t, v) => mix(p(t, 2, 1.6), p(t, 3, 1.6), v + Math.sin(t + 1) * 0.28)
        b.quad(pt(a, v), pt(u, v), pt(u, w), pt(a, w), c)
      }
    }
    for (const s of sides)
      for (const j of [0, 1]) {
        const a = (s * Math.PI) / 2 + j * 0.093
        b.path(
          rows.map((_, i) => p(a, i, 1.8)),
          j ? light : paper,
        )
      }
    for (const s of sides) {
      b.tri([-6, 53, 0], [s * 35, 67, 5], [s * 24, 51, 0], s > 0 ? '#9ca34e' : '#4f8256')
      b.path(
        [
          [-6, 55, 0],
          [s * 17 - 6, 63, 6],
          [s * 23 - 6, 57, 2],
          [-6, 54, 0],
        ],
        light,
      )
    }
    oval(b, -6, 52, 0, 7, 6, 8, red, 7)
  })
}

function moon(b) {
  const n = 32
  cord(b, [0, 0, 0], [0, -36, 0])
  b.finish(2, () => {
    for (const s of sides) {
      const edge = (i, r, z) => [r * Math.cos((i * TAU) / n), -218 + r * Math.sin((i * TAU) / n), s * z]
      const profile = [
        [38, 49],
        [95, 46, '#ffe4a4'],
        [148, 39, '#ffe09a'],
        [154, 37, '#d89137'],
        [164, 35, '#ffce78'],
        [171, 33, '#d08a38'],
        [179, 23, '#b45728'],
        [184, 16, '#ffbc53'],
        [184, 0, '#984124'],
      ]
      for (let i = 0; i < n; i++) {
        b.tri(edge(i, 0, 50), edge(i, 38, 49), edge(i + 1, 38, 49), '#ffedb9')
        for (let j = 1; j < profile.length; j++) {
          const [a, h] = profile[j - 1],
            [r, v, c] = profile[j]
          washPanel(b, edge(i, a, h), edge(i + 1, a, h), edge(i + 1, r, v), edge(i, r, v), c, 1.05, 0.94)
        }
        if (i % 2 === 0) b.path([edge(i, 172, 34), edge(i, 185, 16), edge(i, 185, 0)], '#f5c879')
      }
    }
  })
  for (const s of sides) {
    const p = (x, y, z) => [x * s, y - 218, z * s]
    // Osmanthus flowers grow around one edge of the round lantern.
    const branch = [
      [-114, -56, 40],
      [-126, -15, 41],
      [-105, 41, 42],
      [-91, 65, 43],
      [-56, 79, 43],
    ]
    stroke(
      b,
      branch.map(([x, y, z], i) => [...p(x, y, z + 4), 5 - i]),
      '#966130',
    )
    for (let j = 1; j < branch.length; j++) {
      const [x, y, z] = branch[j]
      for (const t of [-1, 1]) {
        const f = x + 22 * t,
          g = y + 25 - 8 * t
        b.quad(
          p(x, y, z + 4),
          p(x + 7 * t, g, z + 6),
          p(f, g, z + 5),
          p(f, y + 9, z + 6),
          t > 0 ? '#8d9050' : '#b5a645',
        )
        b.line(p(x, y, z + 7), p(f, g, z + 8), '#dfba59')
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2
          b.ball(
            ...p(x + 6 * t + 5 * Math.cos(a), y + 7 + 5 * Math.sin(a), z + 8),
            5,
            5,
            4,
            i % 2 ? '#f69c21' : '#cb6c1e',
          )
        }
      }
    }
    const body = (x, y, w, h, d, z, c) => oval(b, ...p(x, y, z), w, h, d, c, 12)
    body(-73, -65, 21, 21, 17, 55, '#ffecc6')
    body(-20, -39, 62, 55, 22, 56, '#f9ebc7')
    body(13, -15, 35, 49, 21, 58, '#fff8da')
    for (const [x, y, u, v, r] of [
      [17, 49, -33, 124, 16],
      [39, 51, 26, 134, 14],
    ]) {
      const ear = (a, k, z) => p(x + (u - x) * a + k * r * Math.sin(a * Math.PI) ** 0.62, y + (v - y) * a, z)
      for (let j = 0; j < 12; j++) {
        const a = j / 12,
          d = (j + 1) / 12
        for (const t of sides) {
          washPanel(b, ear(a, 0, 65), ear(a, t, 51), ear(d, t, 51), ear(d, 0, 65), '#fff6d7', 1, 0.93)
          if (j > 0 && j < 11)
            b.quad(ear(a, 0, 66), ear(a, t * 0.5, 61), ear(d, t * 0.5, 61), ear(d, 0, 66), '#df9576')
        }
      }
    }
    body(36, 25, 43, 40, 24, 60, '#fff8df')
    body(65, 21, 22, 17, 15, 63, '#fff8df')
    body(84, 24, 4, 3, 3, 67, '#ba6356')
    body(53, 32, 6, 7, 4, 82, '#6e4031')
    body(55, 34, 2, 2, 2, 86, paper)
    body(-31, -47, 40, 37, 18, 71, '#efdfb8')
    body(4, -81, 43, 11, 14, 69, '#fff4d2')
    body(47, -26, 25, 11, 13, 68, '#fffbda')
    for (const dx of [-1, 1]) {
      const path = [
        [64, -71],
        [81, -69],
        [104, -58],
        [105, -40],
        [98, -31],
        [88, -35],
        [87, -44],
        [97, -45],
      ]
      const mark = path.map(([x, y], i) => [...p(x * dx, y - 13, 57), 7 - i * 0.8])
      stroke(b, mark, '#d79340')
      b.path(mark, '#ffdc8e')
    }
  }
  tassel(b, 0, -402, 0, red, 1.33)
}

function wineFlag(b) {
  cord(b, [0, 0, 0], [-111, -67, 0])
  cord(b, [0, 0, 0], [111, -67, 0])
  b.beam([-148, -67, 0], [148, -67, 0], 7, '#643421', 7, 9)
  for (const s of sides) {
    oval(b, 148 * s, -67, 0, 10, 12, 11, gold)
    tassel(b, 133 * s, -69, 0, red, 0.85)
  }
  const f = (x, y) => [x, -73 - y, 14 * Math.sin(0.029 * x + 0.016 * y) * Math.min(y / 92, 1) + y * 0.021]
  const n = 24
  for (let i = 0; i < n; i++) {
    const u = (i / n - 0.5) * 222,
      v = u + 222 / n
    const panel = (x, t) => f(x, t * (337 - Math.abs(x) * 0.66))
    for (let j = 0; j < 18; j++) {
      const c = i < 2 || i >= n - 2 || j === 17 || j === 0 ? '#295566' : j === 16 ? '#b53520' : '#efac49'
      const p = (x, y) => panel(x, y / 18)
      washPanel(b, p(u, j), p(v, j), p(v, j + 1), p(u, j + 1), c, 1 + 0.06 * Math.sin(i), 0.97)
    }
    b.line(panel(u, 1), panel(v, 1), '#513626')
  }
  for (const s of sides) {
    if (s === 1)
      for (const j of sides) {
        b.tri(f(j * 111, 262), f(j * 92.5, 274), f(j * 112, 365), '#244752')
        b.line(f(j * 111, 262), f(j * 112, 365), '#cc8041')
      }
    for (const [x, y, u, v] of [
      [-69, 66, -50, 85],
      [-77, 112, -56, 127],
      [-76, 215, -49, 164],
      [-30, 64, 75, 64],
      [-20, 105, 66, 105],
      [-20, 105, -20, 212],
      [66, 105, 66, 212],
      [-20, 212, 66, 212],
      [-18, 178, 64, 178],
      [7, 64, 7, 130],
      [7, 130, -17, 157],
      [34, 64, 34, 137],
      [34, 137, 62, 143],
    ]) {
      const path = Array.from({ length: 7 }, (_, i) => {
        const [a, h, d] = f(s * (x + ((u - x) * i) / 6), y + ((v - y) * i) / 6)
        return [a, h, d + 3.9 * s, i === 0 ? 4 : i === 1 ? 8 : 7 - i * 0.4]
      })
      stroke(b, path, ink)
    }
  }
}

// Round braided cords cross over and under on alternate diagonals.
// The brass beads and the fringe share an axis through the central braid.
function knot(b) {
  cord(b, [0, 0, 0], [0, -56, 0])
  const braid = (fn, n, c, r = 8) => {
    let last
    for (let i = 0; i <= n; i++) {
      const point = fn(i / n)
      const next = fn(i / n + 0.0001)
      const a = Math.atan2(next[1] - point[1], next[0] - point[0])
      const ring = Array.from({ length: 5 }, (_, j) => {
        const t = (TAU * j) / 5
        return [
          point[0] + r * Math.sin(a) * Math.cos(t),
          point[1] - r * Math.cos(a) * Math.cos(t),
          point[2] + r * Math.sin(t),
        ]
      })
      if (last)
        for (let j = 0; j < 5; j++) {
          const u = (j + 1) % 5
          washPanel(b, last[j], last[u], ring[u], ring[j], c, 0.9, 1, 1, 0.92)
          if (j === 1 || j === 4) b.line(last[j], ring[j], '#ed7045')
        }
      last = ring
    }
  }
  for (const s of sides) {
    for (let i = -2; i <= 2; i++) {
      const p = (j) => [(i - j) * 29 * s, -216 + (i + j) * 29, 8 * s * Math.cos((i + j) * Math.PI)]
      braid((t) => p(-2.3 + 4.6 * t), 16, i % 2 ? '#dd4227' : '#cd271f', 10)
      for (const j of sides) {
        const [x, y, z] = p(j * 2.3)
        const scale = i === 0 ? 1.3 : 1
        braid(
          (t) => {
            const a = TAU * t
            const u = scale * 22 * (1 - Math.cos(a)),
              v = scale * 18 * Math.sin(a)
            return [x + s * j * (v - u), y + j * (v + u), z * Math.cos(a)]
          },
          9,
          red,
          6,
        )
      }
    }
    oval(b, 0, -216, s * 21, 28, 27, 9, gold, 10)
    oval(b, 0, -216, s * 26, 20, 20, 9, '#216352', 10)
    oval(b, 0, -216, s * 32, 10, 10, 5, light, 10)
  }
  cord(b, [0, -330, 0], [0, -407, 0])
  oval(b, 0, -394, 0, 17, 17, 17, gold)
  for (let i = -1; i <= 1; i++) tassel(b, 17 * i, -405 + 11 * Math.abs(i), 0, red, i ? 1 : 1.43)
}

export function hanging(b, id) {
  if (id === 'spring') blessing(b)
  if (id === 'lantern') fish(b)
  if (id === 'qingming') swallow(b)
  if (id === 'dragon')
    for (let j = -1; j <= 1; j++) {
      const x = j * 158,
        y = -268 + Math.abs(j) * 114
      rice(b, x, y, 1.53)
      cord(b, [0, 0, 0], [x - 9.2 * Math.cos(x * 0.012), y + 79.5, 9.2 * Math.sin(x * 0.012)])
      tassel(b, x, y - 70, 0, j ? gold : red, 1.13)
    }
  if (id === 'moon') moon(b)
  if (id === 'chongyang') wineFlag(b)
  if (id === 'eve') knot(b)
}
