import * as T from 'three'
import { AnimalInk, loft, mix, oval, profileAt, stroke } from './fauna.js'
import { TAU } from './ink.js'

// Measurements are in thousandths of a tile, with the nose towards +X.
const cream = '#faedcc',
  ink = '#362728',
  russet = '#8c4426',
  gold = '#d79551'
function part(draw) {
  const b = new AnimalInk()
  b.at(0, 0, 0, 0, 0.001, draw)
  return b.build()
}
const bell = (x) => Math.exp(-x * x)
function hide(b, male, coat) {
  const contour = [
    [-151, 188, 0.01, 0.01],
    [-145, 186, 29, 34],
    [-129, 184, 45, 52],
    [-103, 182, 54, 63],
    [-73, 184, 50, 59],
    [-40, 184, 44, 51],
    [0, 179, 45, 54],
    [44, 177, 49, 61],
    [76, 181, 48, 65],
    [98, 187, 40, 55],
    [117, 190, 29, 42],
    [128, 193, 0.1, 0.1],
  ]
  const flank = (j, t, lift = 0) => {
    const [x, y, w, h] = profileAt(contour, j)
    const f = Math.cos(t)
    const shoulder = bell((x - 71) / 26) * Math.max(0, f) ** 5
    return [x, y + (h + lift) * f + shoulder * 4, ((male ? 1 : 0.946) * w + lift) * Math.sin(t)]
  }
  loft(
    b,
    33,
    24,
    (u, t) => flank(u * 11, t),
    (u, t, [x, y, z]) => {
      const up = Math.cos(t)
      const ripple = 1.52 * Math.sin(x * 0.16 + z * 0.1) + 1.6 * Math.sin(y * 0.23 + z * 0.34)
      const brown = mix(coat, '#713621', Math.max(0, up) ** 3 * 0.68)
      const side = mix(brown, gold, Math.max(0, -up) * 0.56)
      const bib = Math.max(
        143 + bell((x + 38) / 52) * 9 - Math.abs(z) * 0.34,
        131 + Math.max(0, x - 82) * 0.86,
      )
      const belly = mix(side, cream, (bib - y + ripple) / 8)
      const rump = (-x - 126 - ((y - 183) / 13) ** 2 + ripple) / 7
      return mix(mix(belly, ink, rump + 0.44), cream, rump - 0.13)
    },
  )
  for (const s of [-1, 1]) {
    // Matched rows follow the shoulder and haunch. Reserve a narrow dark
    // strip along the spine and let the lowest marks run into a pale stripe.
    for (let row = 0; row < 5; row++) {
      const n = [12, 10, 9, 8, 10][row]
      for (let j = 0; j < n; j++) {
        const t = j / (n - 1)
        const k = 2.15 + t * (7.58 - 0.21 * row) + (0.22 * b.rand() - 0.11) + 0.19 * (row % 2)
        const a = 0.303 + row * 0.394 + 0.103 * Math.sin(5.7 * t + row * 0.63) + 0.15 * (b.rand() - 0.5)
        const r = 0.68 + 0.42 * b.rand() + 0.095 * Math.sin(Math.PI * t)
        const [l] = flank(k - 0.1, a),
          [h] = flank(k + 0.1, a)
        const half = ((row === 4 ? 6.6 : 4.9) * r * 0.2) / (h - l)
        const width = (row === 4 ? 0.039 : 0.075) * r
        stroke(
          b,
          (u, v) =>
            flank(
              k + half * (2 * u - 1),
              s * (a + width * v + 0.022 * Math.sin(Math.PI * u) - 0.042 * u),
              0.67,
            ),
          mix(cream, '#dcaf7f', row === 4 ? 0.32 : 0.17 * b.rand()),
          6,
        )
      }
    }
    stroke(b, (u, v) => flank(2.11 + 7.02 * u, s * (0.048 + 0.056 * v), 0.58), '#713c25', 19)
    for (let j = 0; j < 59; j++) {
      const k = 2 + b.rand() * 7.39,
        a = 0.17 + b.rand() * 1.92
      stroke(
        b,
        (u, v) => flank(k - 0.24 * u, s * (a + 0.117 * u + 0.009 * v), 0.55),
        mix(coat, j % 4 ? cream : russet, j % 4 ? 0.21 : 0.3),
        4,
      )
    }
  }
}
function tail(b) {
  const path = [
    [0, 0, 9, 9],
    [-8, -9, 13, 13],
    [-12, -21, 12, 15],
    [-17, -31, 9, 12],
    [-19, -44, 6, 7],
    [-17, -54, 0.1, 0.1],
  ]
  const at = (u, t, r = 0) => {
    const [x, y, w, d] = profileAt(path, 5 * u)
    return [x + (w + r) * Math.cos(t), y, (d + r) * Math.sin(t)]
  }
  loft(b, 11, 14, at, (u, t) => mix('#713c24', cream, (Math.cos(t) + 0.29 + u * 0.35) * 5))
  for (let i = 0; i < 16; i++) {
    const t = i * 2.33
    stroke(
      b,
      (u, v) => at(0.28 + u * 0.66, t + 0.14 * u + 0.041 * v, 0.59 + u * 0.49),
      Math.cos(t) < -0.56 ? '#ba7741' : cream,
      5,
    )
  }
}
function neck(b, male, coat) {
  const spine = [
    [-9, -29, 20, 28],
    [-4, -12, 33, 31],
    [4, 8, 41, 36],
    [13, 31, 43, 36],
    [25, 53, 39, 34],
    [35, 76, 34, 28],
    [49, 101, 28, 24],
    [63, 122, 25, 22],
    [71, 135, 20, 17],
  ]
  const hair = male ? '#844528' : '#a05a32'
  const at = (u, t, r = 0) => {
    const [x, y, h, w] = profileAt(spine, u * 8)
    const f = Math.cos(t)
    const mane = male ? 4.4 * Math.max(0, -f) ** 7 * Math.sin(Math.PI * u) : 0
    return [
      x + ((male ? 1 : 0.915) * h + r + mane) * f,
      y - 5.4 * f,
      (w * (male ? 1 : 0.914) + r) * Math.sin(t),
    ]
  }
  loft(b, 18, 18, at, (u, t) => {
    const f = Math.cos(t)
    const blend = T.MathUtils.smoothstep(u, 0.285, 0.64)
    const chest = mix(coat, hair, blend * (0.53 - 0.36 * f))
    const throat = bell((u - 0.84) / 0.184)
    return mix(chest, cream, (f - 0.93 + throat * 0.52 + 0.022 * Math.sin(31 * u + 5 * t)) * 1.96)
  })
  for (const s of [-1, 1]) {
    for (let j = 0; j < 58; j++) {
      const a = b.rand() * 3.13,
        k = 0.48 + 0.52 * b.rand()
      stroke(
        b,
        (u, v) => at(k - 0.103 * u, s * (a + 0.139 * u + 0.014 * v), 0.62 + u * (a > 2 ? 0.4 : 0.25)),
        a < 0.55 && k > 0.71 ? cream : mix(coat, j % 3 ? gold : ink, j % 3 ? 0.32 : 0.25),
        5,
      )
    }
    stroke(b, (u, v) => at(0.36 + u * 0.58, s * (3.055 + 0.039 * v), 0.67), '#82492f', 14)
  }
}
function pinna(b, s, coat) {
  const ear = (u, t, r = 0) => {
    const k = 0.006 + Math.sin(u * Math.PI) ** 0.83
    const f = Math.cos(t),
      v = Math.sin(t)
    const cup = f > 0 ? 1 - 0.92 * f ** 4 : 1
    return [-24 * u + 4.5 * k + f * (r + 9 * k * cup), 34 * u + v * (18 * k + r), s * (56 * u - 8 * k * v)]
  }
  loft(b, 12, 14, ear, (u, t) => {
    const rim = mix(coat, ink, Math.max(0, u - 0.52) * 1.3)
    const rosy = mix('#7d4938', '#cb8d6c', u + 0.17 * Math.cos(3 * t))
    return mix(mix(rim, cream, (Math.cos(t) - 0.08) * 1.2), rosy, (Math.cos(t) - 0.42) * 6)
  })
  for (const side of [-1, 1]) {
    stroke(b, (u, v) => ear(0.084 + u * 0.83, side * (1.208 + v * 0.093), 0.5), cream, 10)
    for (let i = 0; i < 12; i++) {
      const k = 0.14 + i * 0.041
      stroke(
        b,
        (u, v) => ear(k + 0.213 * u, side * (1.15 - 0.77 * u + 0.135 * v), 0.94),
        mix(cream, '#ac6d48', i % 3 ? 0.22 : 0.52),
        5,
      )
    }
  }
}
// Sweep each antler tine with a round cross section normal to the centre
// line. A warm longitudinal wash pales into the tips.
function antler(b, s) {
  const shoots = [
    [
      [-8, 20, 15, 7],
      [-11, 35, 20, 8.2],
      [-19, 51, 26, 7],
      [-34, 71, 39, 6.2],
      [-53, 88, 55, 5.75],
      [-63, 106, 66, 5.2],
      [-65, 130, 72, 4.5],
      [-61, 152, 70, 3.5],
      [-51, 172, 64, 0.16],
    ],
    [
      [-18, 49, 26, 5.6],
      [-7, 59, 32, 5],
      [3, 73, 35, 4.2],
      [11, 92, 33, 0.19],
    ],
    [
      [-59, 99, 61, 4.9],
      [-48, 111, 67, 4.41],
      [-35, 126, 68, 3.32],
      [-26, 146, 64, 0.18],
    ],
    [
      [-65, 125, 71, 4.31],
      [-74, 134, 76, 3.7],
      [-80, 148, 78, 2.9],
      [-81, 164, 76, 0.14],
    ],
  ]
  for (const [j, path] of shoots.entries()) {
    const at = (u, t, r = 0) => {
      const k = u * (path.length - 1)
      const [x, y, z, d] = profileAt(path, k)
      const [ax, ay, az] = profileAt(path, k - 0.01)
      const dx = x - ax,
        dy = y - ay,
        dz = z - az
      const h = Math.hypot(dx, dy),
        len = Math.hypot(h, dz)
      const a = ((d + r) * Math.cos(t)) / h,
        b = ((d + r) * Math.sin(t)) / len
      return [x + dy * a - (dx * dz * b) / h, y - dx * a - (dy * dz * b) / h, s * (z + h * b)]
    }
    loft(b, j ? 8 : 18, 9, at, (u, t) => {
      const bark = mix('#61351e', '#b47944', 0.43 + 0.21 * Math.sin(4 * t + u) + 0.26 * u)
      return mix(bark, '#f3dba2', (u - 0.63) * 2.49)
    })
    for (let k = 0; k < 5; k++) {
      const a = k * 1.26
      stroke(
        b,
        (u, v) => at(0.039 + u * 0.8, a + 0.18 * Math.sin(5 * u) + 0.073 * v, 0.29),
        k % 2 ? '#cf9553' : '#754123',
        j ? 6 : 11,
      )
    }
  }
  oval(b, -10, 32, s * 19, 9, 4, 9, '#865832', 9)
}
const skull = [
  [-37, 1, 0.1, 0.1],
  [-30, 1, 21, 22],
  [-16, 0, 29, 28],
  [1, -1, 30, 30],
  [17, -3, 27, 27],
  [32, -7, 22, 20],
  [47, -12, 16, 16],
  [63, -15, 14, 14],
  [73, -15, 15, 13],
  [81, -15, 11, 9],
  [84, -15, 0.5, 0.5],
]
function cheek(j, t, r = 0) {
  const [x, y, w, h] = profileAt(skull, j)
  return [x, y + (h + r) * Math.cos(t), (w + r) * Math.sin(t)]
}
function gaze(b) {
  for (const s of [-1, 1]) {
    const eye = (u, v, scale = 1, r = 0) => {
      const t = (u - 0.5) * scale
      const dome = Math.sin(Math.PI * u) ** 0.59
      const p = cheek(
        3.97 + 1.07 * t,
        s * (1.333 + 0.08 * t - 0.252 * dome * v * scale),
        1.04 + 3.11 * dome * (1 - v * v) + r,
      )
      p[1] -= 3.2
      return p
    }
    for (let n = 0; n < 12; n++) {
      const a = n / 12,
        d = (n + 1) / 12
      for (const side of [-1, 1]) {
        b.quad(
          eye(a, side, 1.25),
          eye(d, side, 1.25),
          eye(d, side),
          eye(a, side),
          side < 0 ? '#f1d9ab' : '#49312a',
        )
      }
      for (let k = -3; k < 3; k++) {
        const m = k / 3,
          r = (k + 1) / 3
        const iris = mix('#21191b', '#94572f', k < 0 ? 0.63 * bell((a - 0.5) / 0.29) : 0.04)
        b.quad(eye(a, m), eye(d, m), eye(d, r), eye(a, r), iris)
      }
    }
    stroke(b, (u, v) => eye(u, 1 + v * 0.129, 1.05, 0.37), ink, 11)
    stroke(b, (u, v) => eye(0.17 + 0.67 * u, 0.48 + 0.086 * v, 1, 0.45), '#877969', 8)
    oval(b, ...eye(0.37, 0.28, 1, 0.39), 1.79, 1.57, 1.37, '#fff9da', 6)
    oval(b, ...eye(0.67, -0.36, 1, 0.33), 0.64, 0.59, 0.56, '#e0b87d', 5)
  }
}
function face(b, male, coat) {
  loft(
    b,
    30,
    28,
    (u, t) => cheek(10 * u, t),
    (u, t, [x, y]) => {
      const brow = mix(coat, '#773f2b', 0.62 * Math.max(0, Math.cos(t)) + 0.18 * male)
      const lip = Math.max((-y - 18) * 0.205, (x - 54) * 0.061 + (-y - 17) * 0.1)
      const orbital = bell((x - 15) / 16) * bell((y - 5) / 13)
      return mix(mix(brow, cream, lip), ink, orbital * 0.48)
    },
  )
  for (const s of [-1, 1]) {
    stroke(
      b,
      (u, v) => cheek(2.96 + u * 1.75, s * (0.996 - 0.128 * Math.sin(Math.PI * u) + 0.065 * v), 0.75),
      '#e6b777',
      11,
    )
    stroke(b, (u, v) => cheek(4.38 + u * 0.94, s * (1.43 + u * 0.29 + 0.047 * v), 0.71), '#87422a', 11)
    stroke(
      b,
      (u, v) => cheek(5.92 + u * 3.5, s * (2.04 + 0.139 * Math.sin(Math.PI * u) + 0.051 * v), 0.71),
      ink,
      15,
    )
    for (let k = 0; k < 15; k++) {
      const j = 2.59 + b.rand() * 2.08,
        t = 1.55 + b.rand() * 0.47
      stroke(
        b,
        (u, v) => cheek(j - 0.59 * u, s * (t + 0.081 * u + 0.019 * v), 0.68),
        k % 3 ? gold : russet,
        4,
      )
    }
    for (let i = 0; i < 4; i++) {
      stroke(
        b,
        (u, v) => cheek(4.3 + u * 0.97 + i * 0.06, s * (1.54 + u * 0.23 + 0.072 * i + v * 0.021), 0.72),
        i % 2 ? '#b06840' : '#ce8f58',
        6,
      )
      stroke(
        b,
        (u, v) => cheek(3.81 - u * 1.05, s * (0.84 - 0.046 * i - 0.26 * u + 0.026 * v), 0.59),
        i % 2 ? gold : russet,
        7,
      )
    }
    if (male) antler(b, s)
  }
  const muzzle = (u, t) => {
    const k = Math.sin(Math.PI * u) ** 0.58
    return [71 + 16 * u, -12 + 8.3 * k * Math.cos(t) - 2 * u, 13.25 * k * Math.sin(t)]
  }
  loft(b, 8, 16, muzzle, (u, t) => mix(ink, '#70503e', 0.47 * Math.cos(t) + 0.22))
  for (const s of [-1, 1]) {
    stroke(b, (u, v) => muzzle(0.67 + 0.19 * u + 0.07 * v, s * (0.51 + 1.65 * u)), '#20181a', 10)
  }
  stroke(b, (u, v) => muzzle(0.61 + 0.045 * v, 1.12 * u - 0.56), '#bd9981', 8)
}
function hoof(b) {
  const profile = [
    [0, 3, 11, 4],
    [2, 3, 11.3, 4.3],
    [7, 1, 9.6, 4],
    [11, -1, 7, 3.58],
    [14, -2, 0.1, 0.1],
  ]
  for (const side of [-1, 1]) {
    const toe = (u, t) => {
      const [y, x, w, d] = profileAt(profile, u * 4)
      return [x + w * Math.cos(t), y, side * (d * Math.sin(t) + 4.12 - 0.98 * u)]
    }
    loft(b, 5, 8, toe, (u, t) => mix('#261d1d', '#775645', 0.13 + 0.67 * u + 0.1 * Math.cos(t)))
    for (let k = 0; k < 8; k++)
      b.tri([3, 0, side * 4.1], toe(0, (k * TAU) / 8), toe(0, ((k + 1) * TAU) / 8), ink)
  }
}
// In each row, the x and y of the standing joint, its radii, the
// fraction of hoof travel, and the forward/upward fold on recovery.
// The carpus comes forward under the elbow. The hock folds behind the stifle.
const fore = [
  [-2, 9, 5.8, 5.9, 1, 0, 19],
  [-6, 18, 6, 5.6, 0.98, -3, 18.6],
  [-7, 23, 6.4, 5.96, 0.96, -3, 18],
  [-6, 29, 5.2, 4.73, 0.94, -2.3, 18],
  [-4.2, 47, 4.97, 4.42, 0.83, 4, 18.1],
  [-2.6, 65, 5.92, 5.13, 0.728, 13, 19],
  [-2, 74, 7.82, 6.8, 0.67, 18, 20],
  [-2.6, 82, 7.6, 6.5, 0.6, 16, 18.8],
  [-5, 98, 8.36, 7.06, 0.5, 9, 15.8],
  [-9, 116, 11, 9.77, 0.386, 1.1, 13],
  [-13, 132, 14.7, 12.6, 0.28, -6.7, 10.5],
  [-10, 148, 19.5, 15.89, 0.25, -3.9, 7],
  [-4, 166, 22, 17.77, 0.22, 1.9, 5.2],
  [2, 183, 24, 18.21, 0.18, 5.1, 3],
  [4, 199, 22, 16, 0.13, 3, 1],
  [-3, 216, 14, 11, 0.077, 1, 1],
  [-8, 230, 0.12, 0.12, 0.04, 0, 0],
]
const hind = [
  [-2, 9, 5.8, 5.74, 1, 0, 18],
  [-7, 18, 5.96, 5.38, 0.965, -2, 18],
  [-8.4, 25, 6.52, 5.78, 0.922, -3.4, 18],
  [-9, 34, 4.82, 4.66, 0.87, -4.5, 18],
  [-12, 54, 4.93, 4.73, 0.78, -6.58, 17.69],
  [-15, 72, 6.55, 5.83, 0.71, -8.1, 17],
  [-16, 83, 8.71, 7.48, 0.66, -9.04, 17],
  [-14, 91, 8.92, 7.28, 0.62, -7.1, 17.35],
  [-6, 105, 10.8, 8.94, 0.554, -0.51, 17.1],
  [4, 121, 15.56, 11.7, 0.48, 6.9, 15.1],
  [12, 136, 21.42, 16.46, 0.41, 11.45, 13],
  [11, 148, 28.7, 19.66, 0.344, 8.8, 9.5],
  [4, 163, 34, 22.3, 0.29, 3.1, 6.4],
  [-1, 184, 37, 23, 0.228, 1.71, 3.26],
  [-2, 204, 31, 20, 0.135, 0.62, 1],
  [-4, 221, 21, 14, 0.08, 0, 0],
  [-7, 235, 0.1, 0.1, 0.03, 0, 0],
]
const sides = 12,
  rows = 23
const angles = Array.from({ length: sides }, (_, i) => [
  Math.cos((i * TAU) / sides),
  Math.sin((i * TAU) / sides),
])
function gait(root, male, coat, stride) {
  const geom = new T.BufferGeometry()
  const dynamic = () =>
    new T.BufferAttribute(new Float32Array(rows * sides * 4 * 3), 3).setUsage(T.DynamicDrawUsage)
  const verts = dynamic(),
    colors = [],
    indices = [],
    legs = []
  const foot = part(hoof)
  for (const s of [-1, 1])
    for (const rear of [false, true]) {
      const outline = []
      for (let k = 0; k < rows; k++) {
        const row = profileAt(rear ? hind : fore, (16 * k) / (rows - 1))
        outline.push(row)
        for (let j = 0; j < sides; j++) {
          const [c, d] = angles[j]
          const y = row[1]
          const below = mix('#583327', '#be7e41', (y - 9) / 109 - 0.16 * c)
          const skin = mix(below, coat, (y - 87) / 58)
          const inner = Math.max(0, -s * d) * 0.42 * bell((y - 101) / 59)
          const highlight = mix(skin, cream, inner + 0.077 * Math.max(0, c) * bell((y - 96) / 36))
          if (k > 0) {
            const a = colors.length / 3,
              b = a + (j === sides - 1 ? 1 - sides : 1)
            indices.push(a - sides, a, b - sides, a, b, b - sides)
          }
          colors.push(...highlight.toArray())
        }
      }
      const hoof = foot.clone()
      hoof.name = '鹿蹄'
      root.add(hoof)
      legs.push({ s, rear, outline, hoof, x: new Float32Array(rows), y: new Float32Array(rows) })
    }
  geom.setAttribute('position', verts)
  geom.setAttribute('normal', dynamic())
  geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geom.setIndex(indices)
  geom.boundingSphere = new T.Sphere(new T.Vector3(0, 0.113, 0), 0.242)
  const mesh = new T.Mesh(geom, foot.children[0].material)
  mesh.name = '肩胛与四肢'
  root.add(mesh)
  return (turn, pace, heave) => {
    const settle = 1 - T.MathUtils.smoothstep(pace, 0, 0.84)
    let slot = 0
    for (const { s, rear, outline, hoof, x, y } of legs) {
      // At an integral stride two diagonal hooves support the torso,
      // leaving the other two free to close the stance before grazing.
      const phase = turn + 0.1815 + (s < 0 ? 0.5 : 0) + (rear ? 0.25 : 0)
      const cycle = phase - Math.floor(phase)
      const stance = 0.613,
        swing = Math.max(0, (cycle - stance) / (1 - stance))
      const arc = Math.sin(Math.PI * swing) ** 2
      const fold = arc * pace * (2 - pace)
      // Constant ground velocity while supporting weight, then return
      // with a cubic curve tangent to the next planted stroke.
      const advance = (stance * 0.5 - cycle + swing * swing * (3 - 2 * swing)) * stride * 1000
      // Shorten just the airborne part during deceleration. A hoof
      // already on the ground never retracts as the gait slows.
      const travel = advance * (1 - 0.56 * settle * T.MathUtils.smoothstep(arc, 0, 0.26))
      const z = s * (rear ? 33 : 29) * (male ? 1 : 0.935)
      const base = rear ? -91 : 83
      for (let i = 0; i < rows; i++) {
        const [cx, cy, , , share, dx, dy] = outline[i]
        x[i] = base + cx + share * travel + dx * fold
        y[i] = cy + dy * fold + heave * (1 - share)
      }
      const pitch = fold * (0.62 * swing - 0.409)
      hoof.position.set(0.001 * (base + travel), 0.001 * fold * (rear ? 18 : 19), 0.001 * z)
      hoof.rotation.z = pitch
      for (let i = 0; i < rows; i++) {
        const [, , radius, d] = outline[i]
        const a = Math.max(0, i - 1),
          b = Math.min(rows - 1, i + 1)
        const slope = (x[b] - x[a]) / Math.hypot(y[b] - y[a], x[b] - x[a])
        const inward = s * Math.max(0, y[i] - 151) * 0.123
        for (const [u, v] of angles) {
          const w = u * radius * (male ? 1 : 0.93)
          verts.setXYZ(
            slot++,
            (x[i] + w) * 0.001,
            (y[i] - 0.47 * w * slope) * 0.001,
            (z - inward + v * d) * 0.001,
          )
        }
      }
    }
    verts.needsUpdate = true
    geom.computeVertexNormals()
  }
}
export function deer(male) {
  const coat = male ? '#b56334' : '#cd8242'
  const root = part((b) => hide(b, male, coat))
  const trunk = root.children[0]
  const nape = part((b) => neck(b, male, coat))
  const head = part((b) => face(b, male, coat))
  const eyes = part(gaze)
  eyes.position.y = 0.0032
  head.add(eyes)
  const plume = part(tail)
  root.add(nape, plume)
  nape.add(head)
  head.name = male ? '角鹿' : '雌鹿'
  head.position.set(0.072, 0.136, 0)
  const ears = [-1, 1].map((s) => {
    const ear = part((b) => pinna(b, s, coat))
    ear.position.set(-0.011, 0.011, s * 0.017)
    head.add(ear)
    return ear
  })
  const stride = male ? 0.237 : 0.222
  root.userData.stride = stride
  const walk = gait(root, male, coat, stride)
  root.userData.pose = (distance, pace, look, time = 0) => {
    const blink = Math.abs(((time + (male ? 0.74 : 2.26)) % 4.7) - 3.34)
    eyes.scale.y = 1 - 0.944 * bell(blink / 0.053)
    const turn = distance / stride,
      phase = turn * TAU
    const heave = 1.49 * Math.sin(phase * 2) * pace + 0.64 * Math.cos(time * 2.74)
    walk(turn, pace, heave)
    trunk.position.y = heave * 0.001
    plume.position.set(-0.142, 0.207 + heave * 0.001, 0)
    plume.rotation.x = 0.097 * Math.sin(time * 1.8) + 0.29 * Math.sin(time * 4.3) ** 9
    plume.rotation.z = 0.093 * Math.sin(phase) * pace
    nape.position.set(0.076, 0.198 + heave * 0.001, 0)
    nape.rotation.z =
      -1.893 * look + (0.036 * Math.sin(phase * 2) * pace + 0.037 * Math.sin(time * 1.69)) * (1 - look)
    head.rotation.z = -0.242 - 0.654 * look - nape.rotation.z + 0.027 * Math.sin(time * 2.8) * (1 - look)
    head.rotation.y = (0.12 + 0.19 * (1 - pace)) * Math.sin(time * 1.9 + (male ? 0 : 1.8)) * (1 - 0.73 * look)
    for (let i = 0; i < 2; i++) {
      const s = 2 * i - 1,
        t = time * (male ? 2.6 : 2.9) + 1.9 * i
      ears[i].rotation.x = s * (0.15 * Math.sin(t) + 0.16 * look)
      ears[i].rotation.y = s * (0.035 + 0.183 * Math.cos(t * 0.81) + 0.34 * Math.sin(t * 1.8) ** 11)
    }
  }
  root.userData.pose(0, 0, 0)
  return root
}
