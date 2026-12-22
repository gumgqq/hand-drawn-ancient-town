import { loft, mix, oval, profileAt, stroke } from './fauna.js'

const milk = '#fff1d8',
  ink = '#332323'
const bell = (n) => Math.exp(-n * n)
const unit = (n) => Math.max(0, Math.min(1, n))
const eyeLevel = 1.74

// Coronal sections from occiput to nose, measured in thousandths of a tile.
// Each section fixes the crown, underside of the jaw and cheek breadth
// independently. The break from brow to nasal bridge is much steeper in dogs.
const cat = [
  [-18.1, 0.28, 0.28, 0],
  [-16.9, 7.2, -5.81, 8.74],
  [-12.8, 10.76, -10.46, 13.7],
  [-7.1, 13.08, -12.19, 16.92],
  [0, 13.94, -13.22, 18.45],
  [4.9, 13.26, -13, 18.3],
  [9, 11.94, -12.49, 17.58],
  [12.4, 9.61, -11.82, 15.42],
  [14.3, 7.3, -11.48, 12.63],
  [15.18, 5.12, -11.4, 10.2],
  [15.89, 3.21, -11.22, 8.7],
  [16.8, 0.72, -11.06, 8.34],
  [18.19, -1.45, -10.75, 7.24],
  [19.31, -3.31, -10, 5.74],
  [19.98, -4.52, -8.44, 3.94],
  [20.31, -6.2, -6.2, 0],
]
const village = [
  [-19.62, 0, 0, 0],
  [-18.6, 6.83, -6.8, 8.15],
  [-15.2, 10.11, -10.21, 13.45],
  [-9.1, 12.12, -12.8, 16.26],
  [-2, 12.96, -14.54, 17.64],
  [3.84, 12.13, -15.31, 17.88],
  [7.94, 10.83, -15.08, 17.23],
  [10.66, 9.21, -14.6, 16.11],
  [12.5, 7.23, -14.3, 14.67],
  [13.82, 5.72, -13.8, 13.42],
  [14.91, 4.06, -13.4, 12.1],
  [15.76, 2.83, -13.21, 11.28],
  [17.21, 1.88, -12.99, 10.51],
  [19.1, 1.42, -12.82, 10.08],
  [21.7, 1.07, -12.69, 9.73],
  [24.2, 0.92, -12.35, 9.03],
  [25.88, 0.55, -11.33, 7.99],
  [26.82, -0.37, -9.77, 5.86],
  [27.56, -2.39, -7.14, 3.71],
  [27.83, -4.62, -4.62, 0],
]
const floppy = [
  [-18, 1, 1, 0],
  [-16.8, 7, -6.5, 8.5],
  [-13, 11.7, -11.2, 13],
  [-7.9, 14.5, -13.9, 16.23],
  [-1, 14.88, -15.1, 17.53],
  [4, 14.3, -15.47, 17.76],
  [8, 12.26, -15.14, 17.17],
  [10.8, 10.63, -14.5, 15.63],
  [13, 9.2, -13.7, 13.3],
  [14.2, 6.7, -13.3, 12.2],
  [15.1, 4.2, -12.9, 11.25],
  [15.7, 2.6, -12.6, 10.65],
  [16.8, 1.2, -12.35, 10],
  [18.2, 0.72, -12.1, 9.6],
  [20.4, 0.5, -11.8, 9.05],
  [22.6, 0.4, -11.3, 8.2],
  [24.4, 0.21, -10.6, 6.9],
  [25.6, -0.62, -8.8, 5.1],
  [26.2, -2, -6.5, 3.1],
  [26.7, -4, -4, 0],
]
function shape(c) {
  return c.drop ? floppy : c.dog ? village : cat
}
function sculpt(c, x, y, z) {
  const w = Math.abs(z)
  // Inset the eyes beneath a soft orbital ridge. A shallow groove divides
  // the left and right whisker follicles instead of painting a smile.
  const socket = bell((w - (c.dog ? 10.28 : 8.11)) / 3.6)
  const brow = socket * (1.22 * bell((y - 4.92) / 2.31) - 0.84 * bell((y - eyeLevel) / 1.87))
  const cheek = (c.dog ? 1.27 : 1.5) * bell((w - 12.3) / 4.4) * bell((y + 4.7) / 4.6)
  const pad = c.dog
    ? 1.02 * bell((w - 4.32) / 3.16) * bell((y + 6.33) / 2.91)
    : 1.71 * bell((w - 3.78) / 2.87) * bell((y + 6.78) / 2.08)
  return x + unit((x - 5) * 0.17) * (brow + cheek + pad)
}
const power = (v, n) => Math.sign(v) * Math.abs(v) ** n
const curve = (c, x) => 1 - (c.dog ? 0.225 : 0.148) * unit((x - 5) * 0.08)
function head(c, j, t, lift = 0) {
  const [x, top, bottom, w] = profileAt(shape(c), j)
  const n = curve(c, x)
  const y = (top + bottom) / 2 + ((top - bottom) / 2 + lift) * power(Math.cos(t), n)
  const z = -(w + lift) * power(Math.sin(t), n)
  return [sculpt(c, x, y, z) + lift * unit(x * 0.11), y, z]
}
// Project detail onto the near surface. Pre-sampled sections also keep the
// iris and eyelids attached when the breeds have different stops.
const sections = new Map()
function front(c, y, z, lift = 0) {
  const profile = shape(c)
  let samples = sections.get(profile)
  if (!samples) {
    samples = Array.from({ length: 64 * (profile.length - 5) + 1 }, (_, i) => {
      const [x, h, d, w] = profileAt(profile, 4 + i / 64)
      return [x, (h + d) * 0.5, (h - d) * 0.5, w, 2 / curve(c, x)]
    })
    sections.set(profile, samples)
  }
  let low = 0,
    high = samples.length - 1
  while (high - low > 1) {
    const mid = (high + low) >> 1
    const [, m, r, w, k] = samples[mid]
    if (Math.abs((y - m) / r) ** k + Math.abs(z / w) ** k <= 1) low = mid
    else high = mid
  }
  return [sculpt(c, samples[low][0], y, z) + lift, y, z]
}

const fleck = (x, y, z) => 0.55 * Math.sin(z * 1.38 + y * 0.66) + 0.45 * Math.cos(y * 1.23 - x * 0.56)
function coat(c, i, [x, y, z]) {
  const d = Math.abs(z),
    noise = fleck(x, y, z)
  const f = unit((x - 1) / 9),
    brow = bell((d - 9) / 4)
  if (!c.dog) {
    const patch = i === 4 ? mix(z > 0 ? '#bd733f' : '#45403e', milk, unit((-x - 2 + noise) / 10)) : c.fur
    const tint = mix(patch, c.mark, i === 4 ? 0 : 0.14 * unit((y - 2) / 12))
    const blaze = i === 2 ? 0 : Math.min((4.6 - 0.268 * y - d + noise) / 2.3, (x - 3) / 7)
    const chin = (x - 16 - y * 0.43 + noise - 1.85) / 4
    const bib = (Math.max(-y - 5.5, (x - 5) * 0.54 - y - 8.61) + noise) / 4.9
    const base = mix(
      tint,
      i === 2 ? '#e7d1b1' : milk,
      Math.max(bib, chin, blaze, 0.45 * f * brow * bell((y - 5.25) / 1.71)),
    )
    const cheek = bell((d - 12) / 4.7) * bell((y + 3.5) / 2.3)
    const bridge = bell(z / 2.7) * bell((y + 0.8) / 2.6)
    const warm = mix(base, '#bd754f', 0.18 * f * bridge)
    const masked = mix(warm, ink, f * (0.39 * brow * bell((y - 1.25) / 2.05) + 0.111 * cheek))
    const pad = bell((d - 3.7) / 3.3) * bell((y + 6.57) / 2.5) * unit((x - 14) * 0.42)
    return mix(masked, milk, 0.77 * pad)
  }
  // Pigment reaches around the jaw. Black-and-tan dogs have buff brows,
  // a charcoal muzzle and a small tan cheek patch instead of a white mask.
  const muzzle = unit((x - 13) / 8)
  const cheeks = bell((d - 12.9) / 5.35) * bell((y + 4.2) / 4.65)
  const ridge = bell((d - 8.83) / 4.38) * bell((y - 5.8) / 2.21)
  const tan = mix(c.mark, '#efbb76', 0.3)
  const blaze = c.drop
    ? unit((5.2 - 0.17 * y - Math.abs(z - 0.16 * y - 1.3 * Math.cos(x * 0.49)) + noise) / 2.8) *
      unit((x - 1) / 7)
    : 0
  const base = c.drop
    ? mix('#975932', milk, Math.max(blaze, (x - 14 - y * 0.65 + noise) / 6, (-y - 4 + noise) / 5.4))
    : i === 1
      ? mix(c.fur, c.mark, 0.168 + 0.19 * bell(y / 6.22) + 0.05 * noise)
      : c.fur
  const warmth = i === 3 ? tan : milk
  const chin = i === 3 ? 0.93 * unit((-y - 3.8 + noise) / 6) : unit((-y - 4.2 + 0.17 * (x - 7) + noise) / 6)
  const patches =
    i === 3
      ? Math.max(0.98 * f * ridge, 0.93 * cheeks, chin)
      : Math.max(chin, 0.38 * f * ridge, 0.52 * cheeks)
  const undercoat = mix(base, warmth, patches)
  if (i === 1)
    undercoat.lerp(mix(milk, '#efca88', 0.2), unit((4 + noise - d - 0.27 * y) / 3.8) * unit((x - 8) / 6))
  const shade = mix(undercoat, '#47312a', f * brow * 0.58 * bell((y - 1.86) / 2.53))
  const lip = bell((y + 8.4) / 1.3) * muzzle
  const guard = bell((y + 3.2) / 4.4) * muzzle
  const snout = mix(shade, '#3e3130', i === 3 ? 0.63 * guard : 0.26 * lip + (i === 1 ? 0.54 : 0.13) * guard)
  const flews = bell((d - 6.7) / 3.9) * bell((y + 6.5) / 2.81) * muzzle
  const light = bell((x - 23) / 4.2) * bell(z / 3.1) * unit(1 + y / 1.75)
  const tone = mix(snout, i === 3 ? '#e2a669' : milk, (i === 3 ? 0.35 : 0.287) * flews + 0.113 * light)
  const neck = unit((-x - 2) / 10)
  const nape = i === 3 ? c.fur : i === 1 ? mix(c.fur, milk, 0.19) : milk
  return mix(tone, nape, neck).multiplyScalar(0.898 + 0.098 * unit((y + 6) / 10) + noise * 0.024)
}

// The pivot passes through the two inner canthi. Painted iris, lid, pupil
// and glint blink as a single piece, leaving the bone and brow still.
export function eyes(b, c) {
  const dog = c.dog
  const half = dog ? (c.drop ? 3.02 : 3.19) : 3.54
  const height = dog ? (c.drop ? 2.02 : 1.92) : 2.15
  const distance = dog ? (c.drop ? 10.08 : 10.23) : 8.32
  const iris = dog ? '#965b2d' : c.eyes
  for (const s of [-1, 1]) {
    function at(u, v, d = 0) {
      const y = height * v + u * (dog ? 0.324 : 0.47) - 0.138 * u * u
      const z = s * (distance + half * u)
      const [x] = front(c, y + eyeLevel, z, 0.29 + 0.66 * (1 - u * u - v * v) + d)
      return [x, y, z]
    }
    function lid(u, v, d = 0) {
      return at(u, v * (v > 0 ? 1 : 0.83) * Math.max(0, 1 - u * u) ** (dog ? 0.782 : 0.789), d)
    }
    // At each canthus and pupil tip the two borders meet at one vertex.
    const strip = (p, q, v, w, i, n, hue) => {
      if (i === 0) b.tri(p, q, v, hue)
      else if (i === n - 1) b.tri(p, q, w, hue)
      else b.quad(p, q, v, w, hue)
    }
    for (let j = 0; j < 12; j++) {
      const a = j / 6 - 1,
        q = (j + 1) / 6 - 1
      for (let k = -3; k < 3; k++) {
        const shade = k < 0 ? mix(iris, milk, 0.018 * -k) : mix(iris, '#231e1d', 0.37 + 0.21 * k)
        strip(lid(a, k / 3), lid(q, k / 3), lid(q, (k + 1) / 3), lid(a, (k + 1) / 3), j, 12, shade)
      }
    }
    for (const side of [-1, 1]) {
      stroke(
        b,
        (u, v) => {
          const p = lid(2 * u - 1, side, 0.155)
          p[1] += (side > 0 ? 0.29 : 0.18) * v
          return p
        },
        dog ? '#291e1b' : '#2c211d',
        13,
      )
    }
    const pupil = (u, v) =>
      at(
        -0.085 + (dog ? 0.48 : 0.336) * Math.sin(Math.PI * u) ** (dog ? 0.52 : 0.71) * v,
        -0.775 + u * 1.64,
        0.145,
      )
    for (let j = 0; j < 8; j++) {
      for (const k of [-1, 0]) {
        strip(
          pupil(j / 8, k),
          pupil((j + 1) / 8, k),
          pupil((j + 1) / 8, k + 1),
          pupil(j / 8, k + 1),
          j,
          8,
          '#1a1617',
        )
      }
    }
    stroke(
      b,
      (u, v) => at(-0.63 + 0.48 * u, 0.355 + v * 0.075 + 0.106 * Math.sin(u * Math.PI), 0.2),
      '#827565',
      5,
    )
    oval(b, ...at(-0.21 * s - 0.09, 0.34, 0.24), 0.349, 0.49, 0.422, '#fff8dc', 6)
    stroke(b, (u, v) => at(0.05 + 0.46 * u, -0.648 + 0.175 * u * u + 0.036 * v, 0.18), '#be9158', 5)
  }
}

function pendant(b, c, s) {
  const rows = [
    [-1, 12.4, 10.1, 0.1, 0.1],
    [0, 11.2, 13.6, 6.7, 3.2],
    [0.1, 8.7, 16, 9, 4.36],
    [0.26, 3.4, 17.8, 10.3, 4.6],
    [0.9, -3, 18.5, 9.9, 4.35],
    [0.6, -9, 18.7, 8.9, 3.7],
    [-0.75, -13, 18.6, 6.3, 2.8],
    [-1.65, -14.7, 18.4, 3.9, 1.73],
    [-2.6, -15.3, 18.2, 0.01, 0.01],
  ]
  const at = (u, t, lift = 0) => {
    const [x, y, z, w, r] = profileAt(rows, 8 * u)
    const fluting = 0.37 * Math.sin(t * 5 - 1.55 * u) * Math.sin(u * Math.PI)
    return [x + Math.cos(t) * (w + lift), y, s * (z + Math.sin(t) * (r + fluting + lift))]
  }
  loft(b, 12, 14, at, (u, t) => mix(c.ear, '#342421', 0.15 + 0.49 * u + 0.12 * Math.sin(5 * t - 1.55 * u)))
  for (let j = 0; j < 19; j++) {
    const t = 0.115 + 0.154 * j
    stroke(
      b,
      (u, v) =>
        at(
          0.115 + u * (0.62 + 0.117 * Math.cos(j)) + (j % 4) * 0.031,
          t + 0.24 * Math.sin(3.4 * u + 0.047 * j) + v * 0.024,
          0.13,
        ),
      mix(c.ear, j % 3 ? milk : ink, j % 3 ? 0.021 : 0.45),
      7,
    )
  }
}
// A triangular fold thrown forwards, with the outer rim turning
// towards the cheek and the small free tip just ahead of the temple.
function foldedEar(b, c, s) {
  const path = [
    [-4.34, 16.8, 11.18, 0.1, 0.1],
    [-4.77, 16.15, 11.46, 2.92, 2.34],
    [-4.19, 14.1, 11.99, 5.89, 5.72],
    [-2.21, 12.15, 12.88, 7.77, 6.99],
    [0.56, 9.63, 14.59, 7.19, 6.17],
    [2.36, 7.01, 16.24, 6.47, 4.17],
    [3.86, 4.66, 17.55, 5.22, 2.92],
    [5.62, 2.71, 18.29, 3.22, 1.66],
    [6.73, 1.25, 18.05, 0.036, 0.04],
  ]
  const at = (u, t, h = 0) => {
    const [x, y, z, w, d] = profileAt(path, u * 8)
    const wave = Math.sin(Math.PI * u)
    return [
      x + (w + h) * Math.cos(t),
      y + wave * (s * 0.69 + 1.81 * Math.cos(t + 0.38)),
      s * (z + (d + h) * Math.sin(t) - 1.29 * wave),
    ]
  }
  loft(b, 13, 14, at, (u, t) =>
    mix(c.fur, '#502e1f', 0.022 + 0.899 * u ** 1.29 + 0.109 * Math.cos(3 * t - 2.7 * u)),
  )
  for (let j = 0; j < 23; j++) {
    const offset = j * 0.16 - 0.59
    stroke(
      b,
      (u, v) => at(0.061 + 0.036 * (j % 8) + 0.561 * u, offset + 0.28 * u + v * 0.015, 0.085),
      mix(c.ear, j % 3 ? ink : milk, j % 3 ? 0.15 : 0.061),
      6,
    )
  }
}
function ear(b, c, i, s) {
  if (c.drop) return pendant(b, c, s)
  if (i === 1) return foldedEar(b, c, s)
  const dog = c.dog,
    rim = i === 4 && s < 0 ? '#4f4841' : c.ear
  const lining = dog ? (i === 3 ? '#926d5c' : '#b87755') : '#c28670'
  function at(u, t, lift = 0) {
    const f = Math.cos(t),
      l = Math.sin(t)
    const taper = Math.max(0, 1 - u ** (dog ? 1.46 : 1.09)) ** (dog ? 0.71 : 0.78)
    const z = (dog ? 8.71 : 9.19) + (dog ? 5.91 : 6.07) * u + s * 1.03 * u ** 2
    const x = (dog ? -3.22 : -1.59) + (dog ? -1.21 : -2.98) * u + Math.sin(2.67 * u) * 0.56
    const y = 3.5 + u * (dog ? 17.5 : 17.07) - 4.37 * l * taper + 0.59 * u * s
    const w = (dog ? 8.38 : 8.15) * taper + 0.019
    const depth = f > 0 ? 0.82 - 0.505 * f ** 5 : 0.91
    const fold = dog ? u ** 4 * 2.71 : 0
    return [x + fold + f * (depth * w + lift) - l * taper * 1.07, y - fold * 0.36, s * (z + l * (w + lift))]
  }
  loft(b, 11, 16, at, (u, t) => {
    const inner = mix('#683e35', lining, 1.02 * u + 0.45 * Math.cos(t))
    const edge = mix(rim, ink, 0.12 + 0.14 * Math.cos(t) + u ** 4 * 0.49)
    return mix(edge, inner, Math.min((Math.cos(t) - 0.47) * 4.3, (u - 0.17) * 6, (0.94 - u) * 11))
  })
  for (const flank of [-1, 1]) {
    stroke(b, (u, v) => at(0.22 + 0.64 * u, flank * (0.887 + 0.046 * v), 0.13), mix(rim, ink, 0.37), 9)
    for (let j = 0; j < 7; j++) {
      stroke(
        b,
        (u, v) =>
          at(0.232 + 0.043 * j + u * (0.287 - 0.016 * j), flank * (0.93 - 0.59 * u + 0.065 * v), 0.21),
        mix(rim, milk, dog ? 0.16 : 0.35),
        5,
      )
    }
  }
}

function nose(b, c, i) {
  const dog = c.dog
  const center = dog ? (c.drop ? 25.5 : 26.95) : 19.92
  const width = dog ? 5.1 : 2.52
  const height = dog ? 3.31 : 1.52
  const level = dog ? -2.12 : -4.06
  const hue = dog ? '#453835' : i === 2 ? '#9e5f50' : '#b37263'
  const at = (u, t, lift = 0) => {
    const r = Math.max(0, Math.sin(Math.PI * u)) ** 0.49
    const taper = dog ? 0.67 + 0.58 * u : 0.34 + 1.05 * u
    return [
      center + (dog ? 2.93 : 1.99) * Math.cos(t) * r + lift,
      level + height * (2 * u - 1),
      Math.sin(t) * width * taper * r,
    ]
  }
  loft(b, 9, 16, at, (u, t) => mix(hue, '#251d1e', 0.52 - 0.58 * u + 0.13 * Math.cos(4 * t)), true)
  for (const s of [-1, 1]) {
    stroke(
      b,
      (u, v) => at(0.48 + 0.16 * Math.sin(4.15 * u) + v * (dog ? 0.11 : 0.074), s * (0.225 + u), 0.1),
      '#231b1c',
      10,
    )
    stroke(
      b,
      (u, v) => at(0.67 + 0.104 * Math.sin(4 * u) + 0.033 * v, s * (0.32 + 0.59 * u), 0.087),
      dog ? '#705d51' : '#d98a73',
      8,
    )
  }
  stroke(b, (u, v) => at(0.32 + 0.38 * u, 0.019 * v, 0.08), dog ? '#21191b' : '#814c45', 5)
  if (dog) {
    stroke(
      b,
      (u, v) => at(0.795 + 0.034 * Math.sin(u * 3.14) + 0.046 * v, -0.55 + 0.94 * u, 0.093),
      '#8e7765',
      7,
    )
    stroke(b, (u, v) => at(0.84 + 0.016 * v, -0.26 + 0.3 * u, 0.138), '#c0a084', 4)
  }
}
function mouth(b, c, i) {
  const dog = c.dog
  const level = dog ? -7.78 : -8.11
  stroke(
    b,
    (u, v) => front(c, (dog ? -4.53 : -5.22) * (1 - u) + (level - 0.12) * u, v * 0.123, 0.29),
    dog ? '#53413b' : '#714c42',
    6,
  )
  for (const s of [-1, 1]) {
    if (dog) {
      // The upper lip overlaps the jaw in profile. Follow the jaw all the
      // way around the muzzle without lifting the corners.
      const profile = shape(c)
      const lip = (u, v) => {
        const j = (c.drop ? 17.71 : 17.85) - 6.98 * u * u
        const [x, h, d, w] = profileAt(profile, j)
        const y =
          level -
          1.18 * Math.sin(unit(u * 1.65) * Math.PI * 0.67) +
          0.55 * u +
          0.17 * Math.sin(7.3 * u) +
          v * 0.214
        const n = curve(c, x)
        const z = w * Math.max(0, 1 - Math.abs((2 * y - d - h) / (h - d)) ** (2 / n)) ** (n / 2)
        if (u < 0.17) return front(c, y, s * u * 12.3, 0.215)
        return [sculpt(c, x, y, z) + 0.19, y, s * (z + 0.215)]
      }
      if (i === 1) {
        // Dark wet inner lip running just below the jowl.
        const jaw = (u, k) => {
          const p = lip(u, 0)
          const depth = k * (0.54 * (1 - u ** 1.51) + 0.11 * Math.sin(Math.PI * u))
          p[1] -= depth
          if (u < 0.52) return front(c, p[1], p[2], 0.335)
          p[2] -= s * depth * 0.25
          return p
        }
        for (let j = 0; j < 20; j++) {
          const u = j / 20,
            v = (j + 1) / 20
          if (v === 1) b.tri(jaw(u, 0), jaw(v, 0), jaw(u, 1), '#402722')
          else b.quad(jaw(u, 0), jaw(v, 0), jaw(v, 1), jaw(u, 1), '#402722')
        }
      }
      stroke(b, lip, '#59382d', 22)
      stroke(
        b,
        (u, v) => {
          const p = lip(0.11 + 0.58 * u, v * 0.56)
          p[1] -= 0.49
          return p
        },
        '#966654',
        12,
      )
    } else {
      stroke(
        b,
        (u, v) =>
          front(c, level - 0.36 * u ** 0.87 - 0.165 * Math.sin(u * Math.PI) + v * 0.172, s * 5.81 * u, 0.24),
        '#68463b',
        12,
      )
    }
    const spot = dog ? '#84614d' : '#a0805b'
    for (let j = 0; j < 6; j++) {
      const z = s * ((dog ? 4.8 : 3.47) + 1.06 * (j % 3) - 0.42 * Math.floor(j / 3))
      const y = (dog ? -5.74 : -6.38) + 0.24 * (j % 3) - Math.floor(j / 3)
      const at = (a, d) => front(c, y + d, z + s * a, 0.3)
      b.quad(at(-0.16, 0), at(0, 0.18), at(0.16, 0), at(0, -0.16), spot)
    }
    if (!dog)
      for (let j = -2; j <= 2; j++) {
        const [x, y, z] = front(c, -6.74 + j * 0.52, s * (5.4 + j * 0.19), 0.23)
        stroke(
          b,
          (u, v) => [
            x + u * (4.21 + 0.29 * j) - u * u * (8.65 - 0.44 * j),
            y + u * (2.03 * j + 0.31) - u * u * (2.47 - 0.39 * j) + v * 0.115,
            z + s * u * (18.7 - 1.17 * j),
          ],
          j % 2 ? '#a4805f' : '#f1d09a',
          10,
        )
      }
  }
}

function markings(b, c, i, s) {
  const tint = i === 4 ? (s > 0 ? '#c37539' : '#45403e') : c.drop ? '#995735' : c.fur
  const shade = mix(tint, ink, 0.41),
    light = mix(tint, milk, i === 3 ? 0.053 : 0.28)
  const at = (j, t, h = 0.2) => head(c, j, -s * t, h)
  if (!c.dog && i !== 4) {
    // Broken brushstrokes run from the forehead over the crown and
    // fan out behind the eyes. No mirrored blaze on the calico.
    for (let j = 0; j < 3; j++) {
      stroke(
        b,
        (u, v) =>
          at(
            3.03 + u * (5.22 - 0.67 * j) + 0.073 * s,
            0.17 +
              j * 0.26 +
              0.088 * Math.sin(5.16 * u + j + 0.31 * s) +
              (0.044 + 0.011 * Math.sin(j + u * 6)) * v,
          ),
        c.mark,
        12,
      )
      stroke(
        b,
        (u, v) =>
          at(
            4.1 + u * (4.11 - 0.71 * j),
            0.24 + j * 0.26 + 0.088 * Math.sin(5.16 * u + j + 0.31 * s) + 0.023 * v,
          ),
        light,
        9,
      )
    }
    for (let j = 0; j < 2; j++) {
      stroke(
        b,
        (u, v) =>
          at(7.83 - 4.4 * u - 0.58 * j, 1.29 + j * 0.32 + 0.41 * u + 0.093 * Math.sin(u * 6 + j) + 0.042 * v),
        c.mark,
        10,
      )
      stroke(b, (u, v) => at(7.48 - 3.6 * u - 0.5 * j, 1.37 + j * 0.32 + 0.49 * u + 0.018 * v), light, 9)
    }
  }
  for (let j = 0; j < 7; j++) {
    stroke(
      b,
      (u, v) =>
        at(7.46 - 0.093 * j - u * (1.88 + 0.27 * Math.sin(j)), 1.52 + 0.066 * j + u * 0.29 + v * 0.012),
      j % 3 === 1 ? shade : light,
      5,
    )
  }
  for (let j = 0; j < 3; j++) {
    stroke(
      b,
      (u, v) =>
        front(
          c,
          4.48 + 0.39 * j + 0.54 * Math.sin(Math.PI * u) - 0.75 * u + 0.096 * v,
          s * (6.54 + 0.47 * j + u * 5.24),
          0.23,
        ),
      j % 2 ? light : mix(tint, ink, 0.17),
      7,
    )
  }
  // Soft guard hairs over the cheek bones, short tapered filaments along
  // the temples, and the first curls at the junction with the ruff.
  for (let j = 0; j < 73; j++) {
    const t = 0.105 + 2.395 * ((j * 0.6443) % 1)
    const h = 3.5 + 4.5 * ((j * 0.31291) % 1)
    const length = 0.85 + 0.47 * Math.cos(j * 4.13)
    const root = at(h, t)
    const hue = coat(c, i, root)
    const tilt = 0.07 + 0.19 * Math.sin(t)
    stroke(
      b,
      (u, v) => at(h - u * length, t + u * tilt + 0.019 * v, 0.109 + 0.43 * u * u),
      mix(hue, j % 3 ? milk : ink, j % 3 ? (i === 3 ? 0.083 : 0.177) : 0.294),
      4,
    )
  }
  // The parting behind the jaw is broken by guard hairs that curl
  // down towards the neck. Their bases take the local coat pigment.
  for (let j = 0; j < 21; j++) {
    const t = 1.47 + 0.044 * j + 0.07 * Math.cos(j)
    const h = 4.15 + 0.67 * Math.sin(j * 1.9)
    const hue = coat(c, i, at(h, t))
    stroke(
      b,
      (u, v) => at(h - 1.29 * u, t + 0.143 * u + v * 0.036, 0.084 + 0.68 * u * u),
      mix(hue, j % 4 ? milk : ink, j % 4 ? 0.077 : 0.17),
      4,
    )
  }
  if (c.dog) {
    // The shorter hair across the nose changes direction near the stop.
    for (let j = 0; j < 16; j++) {
      const h = 11.87 + 3.26 * ((j * 0.2985) % 1),
        t = 0.12 + 0.94 * ((j * 0.6523) % 1)
      const hue = coat(c, i, at(h, t))
      stroke(
        b,
        (u, v) => at(h - u * 0.754, t + 0.31 * u + 0.023 * v, 0.18),
        mix(hue, j % 3 ? milk : ink, j % 3 ? 0.186 : 0.23),
        4,
      )
    }
  }
}
export function portrait(b, c, i, earSpans) {
  const profile = shape(c)
  loft(
    b,
    c.dog ? 33 : 31,
    32,
    (u, t) => head(c, u * (profile.length - 1), t),
    (u, t, p) => coat(c, i, p),
    true,
  )
  for (const s of [-1, 1]) {
    const first = b.v.length / 3
    ear(b, c, i, s)
    earSpans?.push([first, b.v.length / 3, s])
    markings(b, c, i, s)
  }
  nose(b, c, i)
  mouth(b, c, i)
}
export function tongue(b) {
  const at = (u, t) => {
    const w = Math.max(0, 1 - u ** 4) ** 0.53 * Math.min(1, u * 9)
    const z = Math.sin(t) * w * 2.6
    return [27.09 + 0.51 * Math.sin(3.43 * u) + 0.61 * Math.cos(t) * w - 0.081 * z * z, -7.92 - 5.3 * u, z]
  }
  loft(
    b,
    9,
    12,
    (u, t) => at(1 - u, t),
    (u, t) => mix('#914943', '#d38b78', 0.94 - 0.69 * u + 0.08 * Math.cos(5 * t)),
    true,
  )
  stroke(
    b,
    (u, v) => {
      const q = at(u * 0.72, v * 0.059)
      q[0] += 0.09
      return q
    },
    '#88433e',
    5,
  )
}
export function blink(t) {
  const cycle = (t + 2.84) % 4.87
  const distance = Math.abs(cycle - 2.4)
  return distance < 0.103 ? 1 - 0.946 * Math.cos(distance * 15) ** 3 : 1
}
export const eyePivot = eyeLevel * 0.001
