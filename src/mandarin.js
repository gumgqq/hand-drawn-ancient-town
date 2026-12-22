import { model } from './pageant.js'
import { creature, mix, loft, stroke, profileAt } from './fauna.js'
import { river } from './world.js'

const cream = '#fff3d7',
  ink = '#281f1f',
  pine = '#175650',
  blue = '#202537'
const { sin, cos, PI } = Math
const smooth = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x))
const silk = (draw) => creature((b) => b.at(0, 0, 0, 0, 0.001, draw))

// Longitudinal sections in thousandths of a tile, from tail to breast.
// The water meets the ivory underside just below the spotted flank.
const bodyProfile = [
  [-157, 38, 0.4, 3],
  [-137, 33, 12, 21],
  [-116, 26, 28, 33],
  [-93, 22, 40, 48],
  [-67, 20, 48, 57],
  [-35, 20, 54, 65],
  [2, 21, 57, 68],
  [39, 23, 61, 68],
  [74, 25, 63, 60],
  [101, 23, 55, 49],
  [123, 20, 40, 35],
  [136, 21, 25, 22],
  [142, 21, 0.6, 1],
]
// The longer nape of the drake carries the cream blaze into the crest.
const crown = [
  [-80, 9, 0.4, 1],
  [-65, 27, 17, 17],
  [-49, 37, 28, 25],
  [-29, 42, 39, 35],
  [-12, 44, 43, 39],
  [2, 46, 44, 41],
  [16, 48, 41, 39],
  [30, 47, 35, 34],
  [42, 45, 26, 26],
  [49, 41, 16, 18],
  [53, 38, 1, 1],
]
const hen = [[-48, 33, 0.5, 1], [-45, 33, 17, 18], [-38, 35, 29, 28], [-27, 40, 36, 33], ...crown.slice(4)]
const mandible = [
  [38, 43, 11, 17],
  [48, 38, 11, 17.4],
  [57, 35, 8.1, 16.5],
  [70, 31, 6.9, 14.1],
  [79, 29, 6.1, 13.9],
  [86, 27, 5.2, 10],
  [90, 24, 1, 1],
]
function section(rows, i, t, d = 0) {
  const [x, y, h, w] = profileAt(rows, i)
  return [x, y + (h + d) * cos(t), (w + d) * sin(t)]
}
const back = (i, t, d) => section(bodyProfile, i, t, d)

function bill(b, male) {
  const point = (i, t, d) => section(mandible, i, t, d)
  loft(
    b,
    18,
    16,
    (u, t) => point(u * 6, t),
    (u, t) => {
      const base = mix(
        male ? '#911e21' : '#383132',
        male ? '#e85145' : '#9f6354',
        0.33 + 0.29 * cos(t) + 0.24 * sin(5 * u),
      )
      return mix(base, male ? '#efc184' : '#d0b089', (u - 0.753) * 5.2)
    },
  )
  for (const s of [-1, 1]) {
    stroke(b, (u, v) => point(0.84 + 4.84 * u, s * (2.08 - 0.24 * u + 0.084 * v), 0.51), ink, 12)
    stroke(
      b,
      (u, v) => point(1.46 + 1.13 * u, s * (0.72 + 0.24 * u + 0.18 * v), 0.54),
      male ? '#e8906b' : '#bd9258',
      8,
    )
    stroke(b, (u, v) => point(1.55 + 0.97 * u, s * (0.72 + 0.24 * u + 0.108 * v), 0.75), '#422624', 8)
    stroke(
      b,
      (u, v) => point(2.12 + 2.61 * u, s * (0.29 + 0.17 * u + 0.061 * v), 0.59),
      male ? '#ee8b76' : '#b6876d',
      7,
    )
  }
}

function eye(b, s, face, male) {
  // The female's fine orbital ring meets the tapering hind stripe.
  const point = (u, v, d) => face(6.24 + u * 0.53, s * (1.332 - v * 0.158), d)
  stroke(b, (u, v) => point(2.45 * u - 1.24, v * 1.23, 2), cream, 14)
  stroke(b, (u, v) => point(2.06 * u - 1.01, v, 2.64), '#322221', 13)
  stroke(b, (u, v) => point(1.67 * u - 0.81, v * 0.86, 3.08), '#171519', 12)
  stroke(b, (u, v) => point(1.39 * u - 0.73, 0.57 * sin(PI * u) + 0.069 * v, 3.4), '#806250', 8)
  stroke(b, (u, v) => point(0.05 + u * 0.4, 0.32 + 0.17 * v, 3.82), '#fff8e4', 7)
  if (male) return
  stroke(
    b,
    (u, v) => face(6.15 - 3.72 * u, s * (1.39 + 0.13 * u - 0.07 * sin(PI * u) + v * 0.039), 1.17),
    cream,
    14,
  )
  for (let j = 0; j < 33; j++) {
    const a = 3.11 + b.rand() * 3.24,
      t = 1.53 + b.rand() * 0.62
    stroke(
      b,
      (u, v) => face(a - 0.81 * u, s * (t + 0.179 * u + 0.014 * v), 0.98),
      j % 3 ? '#c2ae92' : '#785e4e',
      4,
    )
  }
}

// Each narrow copper feather leaves the contour of the cheek. Its
// pale shaft curves down to a free tip outside the neck and shoulder.
function whiskers(b, s, face) {
  for (let j = 0; j < 22; j++) {
    const a = j / 21
    const [x, y, z] = face(6.95 - 0.51 * a, 1.51 + 0.49 * a, 1.6)
    const ex = -61 + 81 * a ** 1.25 + 4 * (b.rand() - 0.5)
    const ey = -2 - 25 * sin(2.72 * a) - 4 * b.rand()
    const ez = 41 + 17 * sin(2.91 * a) + 2.5 * b.rand()
    const quill = (u, v) => {
      const q = 1 - u,
        w = 2 * q * u
      return [
        q * q * x + w * (-19 + 42 * a) + u * u * ex + (4.5 + 1.5 * a) * v,
        q * q * y + w * (49 - 23 * a) + u * u * ey + (5.24 - 4 * a) * v,
        s * (q * q * z + w * (55 + 3 * a) + u * u * ez - 0.27 * v * v + 0.53 * a),
      ]
    }
    stroke(b, quill, ['#9d401b', '#bc5c25', '#c76829', '#a34b22'][j % 4], 11)
    stroke(
      b,
      (u, v) => {
        const p = quill(0.043 + 0.937 * u, 0.145 * v)
        p[2] += s * 0.87
        return p
      },
      j % 4 ? '#edac64' : '#fad494',
      9,
    )
  }
}

function mane(b, s, face) {
  // The pale brow widens above the eye, follows the sweep of the crown
  // and narrows to a thin point at the dark nape.
  const brow = (u, v) => {
    const a = sin(PI * u) ** 0.56
    return face(8.86 - 8.24 * u, s * (1.49 - 0.61 * sin(PI * u) ** 0.76 + 0.17 * u + 0.358 * v * a), 1.26)
  }
  for (let j = 0; j < 6; j++) {
    const a = j / 3 - 1
    for (let i = 0; i < 22; i++) {
      const l = i / 22,
        h = (i + 1) / 22
      const color = j === 5 ? '#f9e6c6' : cream
      if (i > 0) b.tri(brow(l, a), brow(l, a + 0.334), brow(h, a), color)
      if (i < 21) b.tri(brow(l, a + 0.334), brow(h, a + 0.334), brow(h, a), color)
    }
  }
  for (let j = 0; j < 25; j++) {
    const t = 0.49 * b.rand(),
      a = 4.31 + 3.33 * b.rand()
    stroke(
      b,
      (u, v) => face(a - 3.81 * u, s * (t + 0.12 * u + 0.023 * v), 1.19),
      j % 3 ? '#285d55' : '#783b2b',
      11,
    )
  }
  // Frayed crest follows the skull before spreading behind the nape.
  for (let j = 0; j < 15; j++) {
    const t = 0.117 * j
    const tip = 1.3 + b.rand() * 7
    stroke(
      b,
      (u, v) => {
        const [x, y, z] = face(2.04 - 1.89 * u, t + v * 0.081, 0.68)
        return [x - tip * u * u, y - 6.6 * u * u, s * (z + u * u * j * 0.68)]
      },
      j < 4 ? '#68282c' : j < 8 ? '#282430' : j < 11 ? '#e8d2b1' : '#123132',
      11,
    )
  }
  whiskers(b, s, face)
}

function head(b, male) {
  const face = (i, t, d) => section(male ? crown : hen, i, t, d)
  loft(
    b,
    30,
    28,
    (u, t) => face(10 * u, t),
    (u, t) => {
      const c = cos(t)
      if (!male) {
        const crown = mix('#535353', '#a2917a', 0.71 - 0.59 * c)
        return mix(crown, '#eddfbc', Math.max(-1.3 * c - 0.25, 7 * (u - 0.71) - 0.43 * c))
      }
      const dark = mix('#1f1b2f', pine, 0.17 + 0.67 * sin(u * 9.22 + c))
      const crest = mix(dark, '#732f21', 0.87 * Math.exp(-((u - 0.433) ** 2) * 63) * Math.max(0, c))
      const cheek = mix('#a74c28', '#f3cd8d', 4.15 * (u - 0.47) + 0.52 * c)
      return mix(cheek, crest, (c + 0.25) * 4 - 5.2 * (u - 0.55))
    },
  )
  bill(b, male)
  for (const s of [-1, 1]) {
    if (male) mane(b, s, face)
    else
      for (let j = 0; j < 21; j++) {
        const a = 5 + 2.21 * b.rand(),
          t = 0.83 * b.rand()
        stroke(
          b,
          (u, v) => face(a - 3.97 * u, s * (t + 0.16 * u + 0.017 * v), 0.87),
          j % 3 ? '#6b5b4f' : '#8d7865',
          9,
        )
      }
    eye(b, s, face, male)
  }
}

// Raised inner tertial. A bowed orange vane opens above the folded wing,
// bordered in deep blue, black and a narrow rim of ivory.
function sail(b, s) {
  const vane = (u, v) => {
    const x0 = -89 - 9 * v,
      y0 = 31 + 22 * v,
      z0 = 48 - 26 * v
    const x1 = -36 - 87 * v,
      y1 = 81 + 48 * v + 21 * sin(PI * v),
      z1 = 51 - 21 * v
    const curl = sin(PI * u)
    return [
      x0 + (x1 - x0) * u + curl * (5 - 8 * v),
      y0 + (y1 - y0) * u - 8 * curl,
      s * (z0 + (z1 - z0) * u + 12 * curl + 6 * sin(v * PI)),
    ]
  }
  for (let j = 0; j < 18; j++) {
    const v = j / 18,
      w = (j + 1) / 18
    for (let i = 0; i < 10; i++) {
      const a = i / 10,
        c = (i + 1) / 10
      const base = mix('#9f3e1e', '#ee8d2f', 0.18 + 0.59 * a + 0.17 * sin(v * PI))
      const col = j === 0 ? blue : j === 1 ? cream : j === 17 ? ink : base
      b.quad(vane(a, v), vane(a, w), vane(c, w), vane(c, v), col)
    }
    if (j > 1 && j < 17)
      for (const side of [-1, 1])
        stroke(
          b,
          (u, h) => {
            const p = vane(0.032 + 0.962 * u, v + 0.017 * sin(3.12 * u) + 0.006 * h)
            p[2] += side * 0.73
            return p
          },
          j % 3 ? '#e9a351' : '#b45925',
          10,
        )
  }
}

function mantle(b, s, male) {
  for (let j = 0; j < 12; j++) {
    const t = j / 11
    const plume = (u, v) =>
      back(
        7.56 - u * (5.91 - 0.72 * t),
        s * (0.09 + 0.64 * t + 0.06 * sin(u * PI) + 0.108 * v),
        1.26 + 0.081 * j,
      )
    stroke(b, plume, male ? ['#263341', '#1a282e', '#203b3f'][j % 3] : j % 2 ? '#715239' : '#695036', 16)
    stroke(b, (u, v) => plume(0.09 + 0.91 * u, v * 0.064), male ? '#6c7064' : '#b2976f', 13)
  }
  // Dark primaries close over a small blue-green speculum.
  for (let j = 0; j < 6; j++) {
    const tip = (u, v) =>
      back(4.08 + 0.09 * j - 2.02 * u, s * (0.51 + 0.094 * j + 0.076 * v + 0.084 * u), 1.82 + 0.22 * j)
    stroke(b, tip, j === 5 ? '#eee3c8' : j === 4 ? '#253033' : j % 2 ? '#2e6f6e' : '#254956', 9)
  }
  for (let j = 0; j < 5; j++) {
    const tip = (u, v) => {
      const [x, y, z] = back(5.14 - (4.49 - 0.18 * j) * u, s * (0.31 + 0.1 * j + 0.097 * v), u * 1.35)
      return [x - 9 * u * u, y + (6 - j * 0.65) * u * u + v * 1.86, z + s * 4 * u * u]
    }
    stroke(b, tip, male ? blue : '#493b33', 8)
    stroke(b, (u, v) => tip(0.27 + 0.69 * u, v * 0.091), '#a1977f', 6)
  }
}

function drake(b, s) {
  // A dark pair of curved shoulder bars encloses the two white bands.
  for (let j = 0; j < 5; j++) {
    stroke(
      b,
      (u, v) =>
        back(
          6.79 + 0.215 * j + 1.17 * u * u + 0.136 * sin(PI * u) + v * (j % 2 ? 0.084 : 0.146),
          s * (0.52 + 1.12 * u + 0.052 * j),
          1.68 + 0.094 * j,
        ),
      j % 2 ? cream : blue,
      18,
    )
  }
  // Fine wavy vermiculation follows the flank.
  for (let j = 0; j < 42; j++) {
    const a = 3.87 + j * 0.072,
      t = 0.73 + 0.17 * b.rand()
    stroke(
      b,
      (u, v) =>
        back(a - 0.224 * sin(3.17 * u) + 0.034 * sin(37 * u + a * 2) + v * 0.012, s * (t + 0.76 * u), 1.17),
      j % 3 ? '#92704d' : '#ad895b',
      13,
    )
  }
  sail(b, s)
}

function mottling(b, s) {
  for (let j = 0; j < 6; j++) {
    for (let i = 0; i < 13; i++) {
      const a = 10.26 - 0.433 * (i + 0.45 * (j % 2)) + 0.126 * b.rand()
      const t = 0.65 + 0.162 * j + 0.089 * b.rand()
      if (a < 6.4 && t < 0.93) continue
      const width = 0.054 + 0.027 * b.rand(),
        len = 0.267 + 0.183 * b.rand()
      const plume = (u, v) => back(a - len * u, s * (t + 0.094 * u + width * v), 1.16)
      stroke(b, plume, j % 2 ? '#b1865a' : '#9f744a', 5)
      stroke(b, (u, v) => plume(0.23 + 0.74 * u, 0.72 * v), i % 3 ? '#e5c796' : '#daba85', 5)
    }
  }
}

function throat(b, male) {
  const rows = [
    [62, 39, 37, 42],
    [66, 56, 46, 52],
    [68, 72, 42, 43],
    [68, 87, 35, 35],
    [68, 97, 29, 30],
    [68, 106, 21, 23],
    [68, 114, 5, 6],
  ]
  const point = (i, t, d = 0) => {
    const [x, y, w, h] = profileAt(rows, i)
    return [x + (w + d) * cos(t), y, (h + d) * sin(t)]
  }
  loft(
    b,
    14,
    20,
    (u, t) => point(u * 6, t),
    (u, t) => {
      const chest = male
        ? mix('#322439', '#60323a', 0.48 + 0.26 * cos(4 * t))
        : mix('#74614a', '#aa8361', 0.38 + 0.23 * cos(t))
      return mix(chest, male ? '#924827' : '#b9a489', u * 1.58 - 0.52)
    },
  )
  if (!male)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 12; j++) {
        const t = (j + 0.5) * 0.167
        for (let i = 0; i < 4; i++) {
          const a = 1.48 + i * 0.54 + 0.32 * b.rand()
          stroke(
            b,
            (u, v) => point(a + u * 0.42, s * (t + 0.081 * u + 0.028 * v), 0.93),
            i > 1 ? '#af9673' : '#ceb089',
            6,
          )
        }
      }
    }
}

function plumage(b, male) {
  loft(
    b,
    36,
    28,
    (u, t) => back(u * 12, t),
    (fraction, t) => {
      const u = (fraction * 12) / 11
      const c = cos(t)
      const chest = mix(
        male ? '#352435' : '#715139',
        male ? '#683441' : '#976f4f',
        0.43 + 0.33 * sin(15 * u - 2 * c),
      )
      const back = mix(
        male ? blue : '#514139',
        male ? '#374e48' : '#76593e',
        0.51 + 0.38 * cos(11 * u + c * 3),
      )
      const flank = mix(male ? '#bd8b4d' : '#856542', male ? '#e4ca93' : '#ae865e', 0.49 - 0.24 * c)
      const side = mix(flank, back, c * 7 - 4.86)
      const coat = mix(side, chest, 13 * (u - 0.667 + 0.07 * c))
      const tail = mix(male ? blue : '#573e30', coat, (u - 0.28) * 7)
      return mix(
        tail,
        cream,
        Math.max((-0.041 + 0.031 * sin(23 * u) - c) * 4.36, 5.6 * (u - 0.837) - 0.52 * c),
      )
    },
  )
  throat(b, male)
  for (const s of [-1, 1]) {
    mantle(b, s, male)
    if (male) drake(b, s)
    else mottling(b, s)
  }
}
function mandarin(male) {
  const body = silk((b) => plumage(b, male))
  const neck = silk((b) => head(b, male))
  body.name = male ? '雄鸳鸯' : '雌鸳鸯'
  neck.name = '头颈'
  body.add(neck)
  if (!male) neck.scale.set(0.935, 0.91, 0.935)
  neck.rotation.order = 'YZX'
  const sign = male ? -1 : 1
  body.userData.preen = (t) => {
    // The head clears the shoulder before the bill reaches the coverts.
    // Draw the bill along the wing in two unequal strokes and come up.
    const phase = (t + (male ? 0 : 4.12)) % 8.5
    const turn = smooth((phase - 0.99) / 0.77) * smooth((3.72 - phase) / 0.81)
    const dip = smooth((phase - 1.71) / 0.31) * smooth((3.04 - phase) / 0.23)
    const first = smooth((phase - 1.97) / 0.28) * smooth((2.39 - phase) / 0.17)
    const last = smooth((phase - 2.4) / 0.23) * smooth((2.86 - phase) / 0.19)
    const tug = first + 0.84 * last
    const glance = 0.156 * sin(1.36 * t) + 0.047 * sin(3.1 * t)
    neck.rotation.y = sign * (turn * ((male ? 2.525 : 2.492) + 0.096 * tug) + (1 - turn) * glance)
    neck.rotation.z = (1 - dip) * (0.034 * sin(3.85 * t) + 0.02 * sin(1.37 * t)) - dip * (0.155 + 0.165 * tug)
    neck.rotation.x = sign * (0.099 * dip + 0.027 * sin(2.73 * t))
    neck.position.set(
      0.071 - 0.008 * turn - 0.003 * tug,
      (male ? 0.065 : 0.068) + 0.006 * sin(turn * PI) - 0.009 * dip + 0.0015 * sin(t * 3.3),
      -sign * (0.006 * turn + 0.002 * tug),
    )
  }
  body.userData.preen(0)
  return body
}

// A short bow wave hugs the waterline. Broken crescents from the two
// paddling feet trail off behind it, out of phase with one another.
function ripples() {
  const wake = model((b) =>
    b.at(0, 0, 0, 0, 0.001, () => {
      for (const s of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          stroke(
            b,
            (u, v) => {
              const a = 0.09 + 0.28 * j + u * (1.99 - 0.45 * j)
              const r = v * (1.85 - 0.16 * j) + 1.67 * sin(9 * a + s * 0.7 + j)
              return [(138 + 8 * j + r) * cos(a), 0, s * (72 + 6 * j + r) * sin(a)]
            },
            j === 0 ? '#bfd6c4' : '#7eb2ac',
            21,
          )
        }
      }
    }),
  )
  wake.name = '游波'
  const feet = [-1, 1].map((s) => {
    const eddy = model((b) =>
      b.at(0, 0, 0, 0, 0.001, () => {
        for (let j = 0; j < 3; j++) {
          const start = 40 - j * 35 + 11 * sin(s + j)
          stroke(
            b,
            (u, v) => {
              const x = start - u * (147 + 19 * j)
              const sweep = sin((0.48 + 0.2 * u) * PI * u)
              return [
                x,
                0,
                s * (73 + 9 * j + 26 * sweep + 10 * u * u + 5.55 * sin(8 * u + j) + v * (2.08 - 0.15 * j)),
              ]
            },
            j === 0 ? '#adcec7' : '#79aca6',
            16,
          )
        }
        for (let j = 0; j < 5; j++) {
          const x = -86 - 27 * j + 16 * sin(3.38 * j + s)
          stroke(
            b,
            (u, v) => {
              const a = 0.13 + 0.21 * j + u * (1.74 + 0.52 * sin(j * 3.2 + s))
              return [
                x - (53 + j * 3) * u + 17 * cos(a),
                0,
                s * (23 + 8 * j + 24 * sin(a) + v * 1.69 + 6 * sin(4 * u + s + j)),
              ]
            },
            j % 2 ? '#7cb2ab' : '#9ab9ac',
            13,
          )
        }
      }),
    )
    wake.add(eddy)
    return eddy
  })
  wake.userData.flow = (t) => {
    feet.forEach((eddy, i) => {
      const a = 3.84 * t + i * PI
      eddy.position.x = -0.016 + 0.011 * cos(a)
      eddy.scale.z = 1 + 0.049 * sin(a)
      eddy.rotation.y = 0.036 * sin(a * 0.5)
    })
  }
  return wake
}
export function ducks(stage) {
  const pair = [mandarin(true), mandarin(false)]
  const waves = pair.map((o) => {
    const wake = ripples()
    stage.group.add(o, wake)
    return wake
  })
  stage.zoom = 19
  stage.tilt = 0.64
  stage.yaw = 0.28
  return (t, k) => {
    const cx = stage.event.position[0] + 2.16 * (t / (stage.event.end - stage.event.start) - 0.5)
    stage.focus.position.set(cx, -0.091, river(cx))
    pair.forEach((o, i) => {
      const x = cx + (i ? -0.23 : 0.23),
        z = river(x) + (i ? -0.094 : 0.094) + 0.024 * Math.cos(1.54 * t + i)
      o.position.set(x, -0.152 + k * (0.0045 + 0.0023 * sin(3.84 * t + i)), z)
      o.rotation.y = -Math.atan2(river(x + 0.03) - river(x - 0.03), 0.06) + 0.067 * sin(1.54 * t + i)
      o.rotation.x = 0.014 * sin(3.24 * t + 2 * i)
      o.rotation.z = 0.017 * cos(3.78 * t + i)
      o.scale.setScalar(k)
      o.userData.preen(t)
      waves[i].position.set(x, -0.152, z)
      waves[i].rotation.y = o.rotation.y
      waves[i].scale.setScalar(k)
      waves[i].userData.flow(t + i)
    })
  }
}
