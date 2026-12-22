import { TAU, washPanel } from './ink.js'
import { oval } from './ornament.js'

// Song shi, juan 153. Student's lanshan and a junior official's gongfu.
// Coordinates are thousandths of a tile, with the same eye line as the other walkers.
const ink = '#242329',
  gauze = '#37383d',
  cream = '#fff4da',
  leather = '#483426'
export const inRobe = (job) => job === 'scholar' || job === 'clerk'

// Twin brushstrokes follow the upper lip, split beneath the nose and
// turn down only after clearing the corners of the mouth.
export function whiskers(b, x, y, r, job) {
  const fine = job === 'clerk'
  const pale = !fine && job !== 'guard' && job !== 'emperor'
  const rows = [
    [0.987, -0.374, 0.015, 0.009],
    [0.992, -0.382, 0.09, 0.045],
    [0.972, -0.391, 0.194, 0.054],
    [0.923, -0.429, 0.302, 0.052],
    [0.852, -0.495, 0.404, 0.041],
    [0.784, -0.568, 0.47, fine ? 0.002 : 0.033],
  ]
  if (!fine) rows.push([0.715, job === 'emperor' ? -0.745 : -0.659, 0.515, 0.002])
  b.at(x, y, 0, 0, r, () => {
    const start = b.v.length
    for (const side of [-1, 1]) {
      function mark([x, y, z, w], v) {
        const dy = w * v * (fine ? 0.63 : 1)
        return [x + dy * 0.27, y + dy, z * side]
      }
      for (let i = 1; i < rows.length; i++) {
        const a = rows[i - 1],
          d = rows[i]
        b.quad(mark(a, -1), mark(a, 0.39), mark(d, 0.39), mark(d, -1), pale ? '#9c8b76' : '#392721')
        b.quad(mark(a, 0.39), mark(a, 1), mark(d, 1), mark(d, 0.39), pale ? '#e5dabc' : '#584035')
      }
    }
    b.round(start, 0, 0, 0, 1, 1.07, 0.94)
    if (pale || job === 'emperor') beard(b, job, pale)
  })
}

// Successive sections follow the chin before falling freely. Lift the roots
// near the jaw and vary the lengths so the locks clear each figure's props.
function beard(b, job, pale) {
  const length = job === 'doctor' ? 1.54 : job === 'teller' ? 1.08 : pale ? 0.53 : 0.455
  const colors = pale
    ? ['#c1b69d', '#d3c7ae', '#ece0c7', '#ded4bb']
    : ['#302221', '#352a27', '#483632', '#392a28']
  const profile = [
    [-0.666, 0.722, 0.108, 0.44, 0.09],
    [-0.803, 0.685, 0.229, 0.49, 0.115],
    [-0.99, 0.724, 0.237, 0.438, 0.041],
    [-1 - length * 0.36, 0.81 + length * 0.114, 0.198, 0.362, 0.012],
    [-1 - length * 0.74, 0.87 + length * 0.183, 0.114, 0.223, 0],
    [-1 - length, 0.894 + length * 0.24, 0, 0, 0],
  ]
  const start = b.v.length
  const point = ([y, x, r, d, h], j) => {
    const t = (Math.PI * j) / 8,
      k = Math.abs(Math.sin(t))
    return [x + r * Math.cos(t), y + h * k * k, 0.07 * (-y - 1) ** 2 + d * Math.sin(t)]
  }
  for (let i = 1; i < profile.length; i++) {
    const a = profile[i - 1],
      d = profile[i]
    for (let j = -8; j < 8; j++) {
      const hue = colors[i === 1 ? 0 : ((j + 9) % 3) + 1]
      if (i === profile.length - 1) b.tri(point(a, j), point(d, j), point(a, j + 1), hue)
      else b.quad(point(a, j), point(d, j), point(d, j + 1), point(a, j + 1), hue)
    }
  }
  b.round(start, 0.735, -1, 0, 0.25, length, 0.456, 0.64)
  for (const side of [-1, 1]) {
    const middle = point(profile[3], side)
    b.beam(point(profile[1], side * 1.225), middle, 0.021, colors[2], 0.027, 5)
    b.beam(
      middle,
      [0.988 + length * 0.19, -1 - length * 0.96, side * 0.068 + length * 0.063],
      0.027,
      colors[2],
      0.003,
      5,
    )
  }
}

// Each band follows the circumference of the previous one. Narrow ridges
// at the hips open into wider folds below the waistband.
export function bands(b, rows, sections = 24, wash = null) {
  const ring = ([y, w, d, x = 0, , fold = 0]) =>
    Array.from({ length: sections }, (_, j) => {
      const t = (j * TAU) / sections
      const k = 1 + fold * (j % 2 ? 1 : -1) * (0.3 + 0.7 * Math.abs(Math.sin(t)))
      return [x + w * k * Math.cos(t), y, d * k * Math.sin(t)]
    })
  let lower = ring(rows[0])
  for (let i = 1; i < rows.length; i++) {
    const upper = ring(rows[i]),
      hue = rows[i][4],
      fold = rows[i][5] || 0
    for (let j = 0; j < sections; j++) {
      const k = (j + 1) % sections
      if (!wash) b.quad(lower[j], upper[j], upper[k], lower[k], hue, fold && j % 2 ? 0.94 : 1)
      else {
        const shade = 1 - fold * 3.9
        washPanel(
          b,
          lower[j],
          lower[k],
          upper[k],
          upper[j],
          hue,
          wash[i - 1],
          wash[i],
          j % 2 ? 1 : shade,
          j % 2 ? shade : 1,
        )
      }
    }
    lower = upper
  }
}
export function robe(b, a) {
  const official = a.job === 'clerk',
    c = a.color,
    trim = a.trim
  const pleat = official ? 0.028 : 0.051
  const start = b.v.length
  bands(
    b,
    [
      [19, 0, 0],
      [19, 44, 50, 0, trim, pleat],
      [22, 44, 50, 0, trim, pleat],
      [48, 41, 46, 0, c, pleat],
      [50, 41, 46, 0, trim, pleat],
      [53, 40, 45, 0, c, pleat],
      [96, 30, 34, 0, c, pleat],
      [108, 29, 32, 0, c, 0.03],
      [124, 31, 33, 0, c],
      [151, 34, 38, 0, c],
      [162, 30, 36, 0, c],
      [169, 24, 26, 0, c],
      [171, 18, 19, 0, trim],
      [172, 14, 15, 0, cream],
    ],
    24,
    [0.43, 0.56, 0.85, 1, 0.8, 0.93, 0.86, 0.49, 0.77, 1, 0.97, 0.8, 0.73, 0.82],
  )
  b.round(start, 0, 112, 0, 36, 132, 41, 0.63)
  // A rounded facing follows the actual shoulder radii. The lining and
  // its inked underfold stay in contact even at the back of the neck.
  const p = (t, k) => {
    const y = 164 - 10 * Math.cos(t) ** 2 + 5 * k
    const w = y <= 162 ? 30 + ((162 - y) * 4) / 11 : 30 - ((y - 162) * 6) / 7
    const d = y <= 162 ? 36 + ((162 - y) * 2) / 11 : 36 - ((y - 162) * 10) / 7
    return [(w + 1.15) * Math.cos(t), y, (d + 1.15) * Math.sin(t)]
  }
  const collar = b.v.length
  for (let j = -7; j < 7; j++) {
    const t = (j * Math.PI) / 14,
      v = ((j + 1) * Math.PI) / 14
    washPanel(b, p(t, 0), p(v, 0), p(v, 0.65), p(t, 0.65), trim, 0.43, 0.93)
    washPanel(b, p(t, 0.65), p(v, 0.65), p(v, 1), p(t, 1), cream, 0.64, 0.92)
  }
  b.round(collar, 0, 146, 0, 32, 36, 36, 0.58)
  const fastening = [
    [34, 154, 0],
    [30, 151, -18],
    [23, 139, -27],
    [17, 116, -29],
  ]
  for (let i = 1; i < fastening.length; i++) {
    const u = fastening[i - 1],
      v = fastening[i]
    b.quad(u, [u[0], u[1] + 1.3, u[2] - 1], [v[0], v[1] + 1, v[2] - 1], v, trim, 0.65)
  }
  b.ball(29, 153, -18, 2, 2.4, 2, official ? '#b8a67b' : trim)
  bands(b, [
    [101, 32, 36],
    [104, 33, 36, 0, ink],
    [113, 33, 36, 0, official ? leather : '#6b5b4e'],
    [115, 32, 35, 0, ink],
  ])
  if (official) {
    for (let j = 0; j < 12; j++) {
      const t = (j * TAU) / 12
      b.at(33 * Math.cos(t), 104, 36 * Math.sin(t), -t, 1, () =>
        b.box(0, 0, 0, 2, 8, j ? 8 : 14, j ? '#80684c' : '#a88a62', false),
      )
    }
    // The sealed packet rests on both hands, clear of the collar and chin.
    b.box(68, 127, 0, 31, 6, 91, '#82432e')
    for (let j = 0; j < 3; j++) b.box(68, 133 + 3 * j, 0, 29, 2.95, 87, cream, false)
    b.box(68, 142, 0, 31, 2, 90, '#a66940', false)
    b.box(68, 144, -15, 23, 0.8, 43, cream, false)
    b.box(68, 126, 11, 33, 20, 5, '#83382a', false)
    b.box(68, 145, 11, 9, 2, 10, '#be4a31', false)
    whiskers(b, 5, 207, 32, 'clerk')
  } else {
    b.box(33, 104, 0, 2, 8, 13, leather)
    for (const s of [-1, 1]) {
      const seam = [
        [-51, 161, 29 * s],
        [-6, 171, 24 * s],
        [17, 166, 24 * s],
        [29, 147, 23 * s],
        [24, 115, 25 * s],
        [-26, 105, 25 * s],
      ]
      for (let j = 1; j < seam.length; j++) b.beam(seam[j - 1], seam[j], 3.3, '#816344', 3.3, 6)
      b.path(seam, '#b29a68')
    }
  }
}
export function headwear(b, job) {
  const officer = job === 'clerk'
  const hue = officer ? ink : '#30383b'
  bands(b, [
    [218, 37, 36],
    [222, 39, 38, 0, hue],
    [225, 39, 38, 0, gauze],
    [234, 38, 37, -2, hue],
    [244, 34, 36, -5, hue],
    [officer ? 248 : 254, officer ? 27 : 28, 33, -11, hue],
    [officer ? 262 : 263, officer ? 22 : 16, officer ? 30 : 21, -16, hue],
    [officer ? 266 : 267, 14, 18, -17, hue],
    [officer ? 266 : 268, 0, 0, -17, hue],
  ])
  for (const s of [-1, 1]) {
    if (officer) {
      // Flat feet of the lacquered futou, extruded in depth for side views.
      const q = (z, k, l) => [-25 + 0.026 * (z - 26) + k, 232 + l, s * z]
      const rows = [
        [26, 5, 5],
        [41, 4, 4],
        [102, 2.7, 3.8],
        [119, 2, 3],
        [124, 1, 1],
      ]
      for (let j = 1; j < rows.length; j++) {
        const [z, x, y] = rows[j - 1],
          [u, v, w] = rows[j]
        for (const k of [-1, 1]) {
          b.quad(q(z, k * x, -y), q(z, k * x, y), q(u, k * v, w), q(u, k * v, -w), ink)
          b.quad(q(z, -x, k * y), q(z, x, k * y), q(u, v, k * w), q(u, -v, k * w), k > 0 ? '#45434a' : ink)
        }
      }
      b.path(
        [
          [19, 246, 18 * s],
          [11, 246, 28 * s],
          [0, 244, 35 * s],
          [-16, 241, 36 * s],
          [-26, 234, 34 * s],
        ],
        '#55505a',
      )
    } else {
      // Soft black wrap. The tucked ends hang free of the book carrier.
      b.path(
        [
          [37, 224, 6 * s],
          [23, 239, 29 * s],
          [0, 248, 35 * s],
          [-19, 257, 28 * s],
          [-39, 246, 12 * s],
        ],
        '#515a58',
      )
      const p = (i, k) => [-36 - 3 * i + k * 1.4, 229 - 10 * i + s * 2, s * (6 + 3 * i) + k * 6]
      for (let j = 0; j < 5; j++) {
        b.quad(p(j, 1), p(j, -1), p(j + 1, -1), p(j + 1, 1), hue)
        b.line(p(j, 1), p(j + 1, 1), gauze)
      }
      oval(b, -38, 229, s * 8, 9, 7, 9, hue, 8)
    }
  }
}

export function wideSleeve(b, a, s) {
  const official = a.job === 'clerk'
  // Centre, vertical drop and half width of sections from shoulder to cuff.
  const rows = official
    ? [
        [-8, -6, -2, 14, 17],
        [9, -19, 9, 31, 18],
        [28, -30, 15, 36, 18],
        [44, -30, 12, 32, 17],
        [52, -29, 9, 29, 15],
      ]
    : [
        [-2, -3, -4, 19, 17],
        [2, -22, 8, 23, 18],
        [5, -47, 15, 26, 19],
        [4, -68, 18, 30, 20],
        [4, -74, 18, 30, 20],
      ]
  const p = (j, i) => {
    const [x, y, z, h, w] = rows[j],
      t = (TAU * i) / 16,
      k = Math.cos(t),
      r = i % 2 ? 0.96 : 1
    return [x + (official ? -4 : h) * k * r, y + (official ? h : -4) * k * r, s * (z + w * Math.sin(t) * r)]
  }
  const start = b.v.length
  const wash = [0.77, 1, 0.88, 0.65, 0.94]
  for (let i = 0; i < 16; i++) {
    for (let j = 1; j < rows.length; j++) {
      washPanel(
        b,
        p(j - 1, i),
        p(j - 1, i + 1),
        p(j, i + 1),
        p(j, i),
        j === 4 ? a.trim : a.color,
        wash[j - 1],
        wash[j],
        i % 2 ? 0.78 : 1,
        i % 2 ? 1 : 0.78,
      )
    }
    b.tri(p(4, i), p(4, i + 1), [...rows[4].slice(0, 2), rows[4][2] * s], a.trim, 0.44)
    b.tri(p(0, i), p(0, i + 1), [-12, -6, -4 * s], a.color, 0.94)
  }
  if (official) b.round(start, 24, -24, 11 * s, 77, 39, 20, 0.47)
  else b.round(start, 4, -43, 14 * s, 32, 94, 22, 0.55)
  if (official) {
    b.beam([48, -27, 9 * s], [58, -31, 8 * s], 13, cream, 10, 10)
    oval(b, 63, -34, 6 * s, 13, 7, 9, a.skin)
    oval(b, 63, -27, 13 * s, 8, 4, 4, a.skin)
  } else {
    oval(b, 20, -76, s * 18, 10, 9, 8, a.skin)
  }
}
