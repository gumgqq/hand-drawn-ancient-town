import { Color } from 'three'
import { Ink, TAU } from './ink.js'

// A portrait is drawn once in units of half a head. Stamping it through Ink
// preserves each caller's model scale, head turn and construction batches.
const portraits = new Map()
export function face(b, x, y, w, skin = '#eab48b', young = false, old = false, a = {}) {
  const { woman = false, job, i = 0 } = a
  const aged = old || ['doctor', 'teller', 'angler'].includes(job)
  const stern = ['guard', 'emperor', 'watchman'].includes(job)
  const variant = ((i % 3) + 3) % 3
  const key = [skin, young, aged, woman, stern, variant].join('/')
  let stamp = portraits.get(key)
  if (!stamp) {
    stamp = portrait(skin, young, aged, woman, stern, variant)
    portraits.set(key, stamp)
  }
  b.at(x, y, 0, 0, w, () => b.imprint(stamp))
}

function portrait(skin, young, old, woman, stern, variant) {
  const b = new Ink()
  const width = young ? 1.015 : woman ? 0.915 : stern ? 0.955 : 0.936
  const jaw = (young ? 0.829 : woman ? 0.689 : stern ? 0.808 : old ? 0.742 : 0.771) + 0.039 * (variant - 1)
  // Height, front/back radius, half width, forward offset. A small shift at
  // the lower lip keeps the chin inside the collars of the seated figures.
  const rows = [
    [-1.012, 0.08, 0.12, 0.325],
    [-0.946, 0.403, 0.365, 0.27],
    [-0.818, 0.597, jaw * 0.76, 0.207],
    [-0.59, 0.807, jaw, 0.116],
    [-0.333, 0.914, width * 0.966, 0.057],
    [-0.181, 0.954, width, 0.026],
    [0.048, 0.941, 0.927, 0.014],
    [0.205, 0.936, 0.922, -0.002],
    [0.535, 0.89, 0.884, -0.05],
    [0.859, 0.677, 0.67, -0.083],
    [1.01, 0.37, 0.396, -0.095],
    [1.066, 0, 0, -0.096],
  ]
  const base = new Color(skin)
  const shade = (hex, a) => base.clone().lerp(new Color(hex), a)
  const warm = shade('#af5540', 0.42),
    lipShade = shade('#9d4739', 0.55),
    light = shade('#ffdbab', 0.125)
  const blush = new Color(woman ? '#cf564c' : '#c05c40')
  const tone = (y, angle) => {
    const f = Math.max(0, Math.cos(angle))
    const z = Math.abs(Math.sin(angle))
    const pink = Math.exp(-34 * (y + 0.244) ** 2 - 17 * (z - 0.57) ** 2)
    const shadow = Math.exp(-81 * (y - 0.038) ** 2 - 17 * (z - 0.39) ** 2)
    return base
      .clone()
      .lerp(blush, pink * f * (young ? 0.56 : woman ? 0.5 : 0.26))
      .lerp(warm, shadow * f * 0.54)
      .multiplyScalar((0.81 + 0.19 * f) * (1 - 0.16 * Math.max(0, -y - 0.35)))
  }
  const sections = 24
  const ring = rows.map(([y, r, d, x]) =>
    Array.from({ length: sections }, (_, i) => {
      const a = (i * TAU) / sections
      return { p: [x + r * Math.cos(a), y, d * Math.sin(a)], color: tone(y, a) }
    }),
  )
  // Vertex washes run continuously across the cheekbones, without decals.
  function vertex(q) {
    b.vertex(b.v, q.p)
    b.tint(b.c, q.color, 1)
  }
  for (let j = 1; j < ring.length; j++) {
    const lower = ring[j - 1],
      upper = ring[j]
    for (let i = 0; i < sections; i++) {
      const k = (i + 1) % sections
      vertex(lower[i])
      vertex(upper[i])
      vertex(lower[k])
      if (j < ring.length - 1) {
        vertex(upper[i])
        vertex(upper[k])
        vertex(lower[k])
      }
    }
  }
  b.round(0, 0, 0.002, 0, 1, 1.07, width, 0.89)

  // Project the ink of the eyebrows, eyelids and lips onto the sculpted
  // surface. Tapered faces stay fine at close range and disappear at a distance.
  function point(z, y, h = 0) {
    const i = rows.findIndex((r) => r[0] >= y)
    const [y0, r0, d0, x0] = rows[i - 1],
      [y1, r1, d1, x1] = rows[i]
    const t = (y - y0) / (y1 - y0)
    const d = d0 + (d1 - d0) * t
    return [x0 + (x1 - x0) * t + (r0 + (r1 - r0) * t) * Math.sqrt(Math.max(0, 1 - (z / d) ** 2)) + h, y, z]
  }
  function sweep(s, points, c, h = 0.014) {
    for (let j = 1; j < points.length; j++) {
      const [a, y, r] = points[j - 1],
        [d, q, t] = points[j]
      b.quad(
        point(a * s, y - r, h),
        point(a * s, y + r, h),
        point(d * s, q + t, h),
        point(d * s, q - t, h),
        c,
      )
    }
  }
  const strokes = b.v.length
  for (const s of [-1, 1]) {
    const raise = young ? 0.026 : old ? -0.024 : stern ? -0.016 : (variant - 1) * 0.012
    const arc = woman ? 0.049 : young ? 0.04 : old ? 0.016 : 0.027
    const thick = stern ? 0.047 : young ? 0.026 : woman ? 0.025 : 0.036
    const brow = Array.from({ length: 10 }, (_, i) => {
      const t = i / 9
      const y = 0.153 + raise + (0.03 + arc) * Math.sin(t * Math.PI) - 0.039 * t * t
      const flick = stern ? 0.13 * t - 0.054 : old ? -0.017 * t : (variant - 1) * 0.018 * t
      const taper = 0.037 + 0.99 * Math.pow(Math.sin(Math.PI * t), 0.65) * (1.21 - 0.55 * t)
      return [0.144 + t * (woman ? 0.557 : 0.535), y + flick, taper * thick]
    })
    sweep(s, brow, old ? '#6c5544' : woman ? '#503330' : '#433027', 0.021)
    if (old) {
      sweep(
        s,
        [
          [0.218, 0.169, 0.002],
          [0.34, 0.188, 0.013],
          [0.57, 0.171, 0.004],
        ],
        '#a18d72',
        0.026,
      )
      sweep(
        s,
        [
          [0.49, -0.038, 0.002],
          [0.575, -0.066, 0.009],
          [0.689, -0.084, 0.001],
        ],
        lipShade,
      )
      sweep(
        s,
        [
          [0.52, -0.02, 0.002],
          [0.609, -0.024, 0.009],
          [0.702, -0.012, 0.002],
        ],
        warm,
      )
      sweep(
        s,
        [
          [0.155, -0.318, 0.002],
          [0.242, -0.406, 0.009],
          [0.275, -0.523, 0.002],
        ],
        warm,
      )
    }
    const mid = young ? 0.365 : 0.36 + (variant - 1) * 0.009
    const half = young ? 0.208 : woman ? 0.197 : 0.189
    const slant = (stern ? 0.033 : woman ? 0.023 : old ? -0.02 : 0.009) + (variant - 1) * 0.009
    const lid = (young ? 0.097 : old ? 0.054 : woman ? 0.072 : stern ? 0.055 : 0.064) + (variant - 1) * 0.004
    const y = (t) => -0.015 + slant * t
    const arch = (t) => 1 - t * t
    const upper = (t) => y(t) + lid * arch(t)
    const lower = (t) => y(t) - lid * 0.78 * arch(t)
    const at = (t, height, depth = 0.018) => point(s * (mid + t * half), height, depth + 0.015 * arch(t))
    const indigo = '#312421'
    const breaks = [-1, -0.7, -0.48, -0.32, 0, 0.28, 0.42, 0.72, 1]
    const inset = (t) => (t <= -0.48 || t >= 0.42 ? 0 : Math.sqrt(1 - ((t + 0.03) / 0.45) ** 2))
    const irisBase = (t) => y(t) - lid * 0.78 * inset(t)
    const irisTop = (t) => y(t) + lid * 1.15 * inset(t)
    for (let j = 1; j < breaks.length; j++) {
      const a = breaks[j - 1],
        d = breaks[j]
      const area = (bottom, top, c) => {
        b.quad(at(a, bottom(a)), at(a, top(a)), at(d, top(d)), at(d, bottom(d)), c)
      }
      const iris = a >= -0.48 && d <= 0.42
      const dark = a >= -0.32 && d <= 0.28
      if (iris) {
        const bottom = (t) => Math.max(lower(t), irisBase(t)),
          top = (t) => Math.min(upper(t), irisTop(t))
        area(lower, bottom, '#f3d7b2')
        area(bottom, (t) => y(t) - 0.32 * lid * inset(t), dark ? '#754632' : '#583723')
        area((t) => y(t) - 0.32 * lid * inset(t), top, dark ? '#231c1a' : '#493222')
        area(top, upper, '#e4c9a6')
      } else area(lower, upper, '#f2dabe')
      area(upper, (t) => upper(t) + 0.01 + 0.026 * arch(t), indigo)
      area((t) => lower(t) - 0.009 - 0.006 * arch(t), lower, iris ? '#563327' : '#884f39')
    }
    // A single soft pearl reflection near the top of each iris.
    const p = at(-0.06 + s * 0.096, 0.011, 0.022),
      gleam = young ? 0.023 : 0.017
    b.quad(
      [p[0], p[1] + gleam, p[2]],
      [p[0] + 0.004, p[1], p[2] - gleam],
      [p[0] + 0.001, p[1] - gleam * 0.82, p[2]],
      [p[0] - 0.003, p[1], p[2] + gleam],
      '#fff1cc',
    )
    sweep(
      s,
      [
        [-0.72, 0.002],
        [-0.4, 0.008],
        [0, 0.01],
        [0.59, 0.008],
        [0.94, 0.002],
      ].map(([t, k]) => [mid + t * half, upper(t) + 0.066 - 0.014 * t, k]),
      lipShade,
      0.016,
    )
    sweep(
      s,
      [
        [mid + 0.73 * half, upper(0.73) + 0.006, 0.013],
        [mid + half, y(1) + 0.01, 0.014],
        [mid + half + (woman ? 0.079 : 0.045), y(1) + (woman ? 0.036 : 0.012), 0.001],
      ],
      indigo,
      0.022,
    )
    sweep(
      s,
      [
        [0.19, -0.107, 0.002],
        [0.347, -0.127, 0.011],
        [0.492, -0.09, 0.002],
      ],
      warm,
    )
  }
  const mouth = (young ? 0.19 : woman ? 0.174 : 0.202) + 0.009 * (variant - 1)
  const red = woman && !old ? '#a94136' : young ? '#ba5644' : old ? '#914f3d' : '#a85940'
  const center = -0.515,
    smile = young ? 0.052 : stern ? -0.015 : old ? 0.018 : woman ? 0.031 : 0.012 + variant * 0.007
  for (const s of [-1, 1]) {
    const arc = [
      [0, 0.003, 0.039, 0.046],
      [0.32, 0, 0.051, 0.044],
      [0.66, 0.004, 0.035, 0.028],
      [1, smile, 0.003, 0.001],
    ]
    for (let i = 1; i < arc.length; i++) {
      const mark = ([z, y, hi, lo], v) =>
        point(
          z * s * mouth,
          center + y + v * (v > 0 ? hi : lo),
          0.016 + (0.029 - 0.009 * Math.abs(v)) * (1 - z * z),
        )
      const a = arc[i - 1],
        d = arc[i]
      b.quad(mark(a, 1), mark(d, 1), mark(d, 0), mark(a, 0), red)
      b.quad(mark(a, 0), mark(d, 0), mark(d, -1), mark(a, -1), woman ? '#d36e53' : '#c97b5d')
    }
    sweep(
      s,
      arc.map(([z, y]) => [mouth * z, center + y, 0.012 - 0.008 * z]),
      '#753d30',
      0.046,
    )
  }
  b.round(strokes, 0, 0, 0, 1, 1.07, width, 0.96)

  // Nose bridge with sloping planes, rounded tip and two separate nostrils.
  const nose = [
    [0.129, 0.055, 0.008],
    [-0.055, 0.066, 0.057],
    [-0.211, 0.091, young ? 0.082 : 0.109],
    [-0.259, 0.121, young ? 0.106 : 0.132],
    [-0.315, 0.101, 0.067],
    [-0.332, 0.042, 0.005],
  ]
  for (const s of [-1, 1]) {
    const ridge = ([y, w, h], t) => point(s * w * t, y, h * (1 - t * t) + 0.002)
    const start = b.v.length
    for (let j = 1; j < nose.length; j++) {
      const a = nose[j - 1],
        d = nose[j]
      b.quad(ridge(a, 0), ridge(a, 0.48), ridge(d, 0.48), ridge(d, 0), j < 4 ? light : j === 4 ? skin : warm)
      b.quad(ridge(a, 0.48), ridge(a, 1), ridge(d, 1), ridge(d, 0.48), j < 4 ? skin : warm)
    }
    b.round(start, 0.79, -0.196, 0, 0.318, 0.358, 0.238, 0.882)
    b.tri(
      point(s * 0.033, -0.304, 0.081),
      point(s * 0.096, -0.296, 0.046),
      point(s * 0.072, -0.315, 0.061),
      '#99593d',
    )
    ear(b, s, skin, warm, lipShade)
  }
  return b
}
function ear(b, s, skin, warm, deep) {
  const rim = (i, k, h) => {
    const a = (TAU * i) / 12
    return [-0.048 + k * (0.157 * Math.cos(a) - 0.036 * Math.sin(a)), -0.117 + k * 0.235 * Math.sin(a), s * h]
  }
  const start = b.v.length
  for (let i = 0; i < 12; i++) {
    const strip = (k, h, q, r, c) => b.quad(rim(i, k, h), rim(i + 1, k, h), rim(i + 1, q, r), rim(i, q, r), c)
    strip(0.76, 0.819, 1, 0.96, skin)
    strip(1, 0.96, 0.74, 1.037, skin)
    strip(0.74, 1.037, 0.56, 1.031, warm)
    b.tri(rim(i, 0.56, 1.031), rim(i + 1, 0.56, 1.031), [-0.025, -0.13, s * 0.987], i > 5 ? warm : deep)
  }
  // Outline only the upper cartilage. Leave the lobe a soft wash.
  b.path(
    [1, 2, 3, 4, 5].map((i) => rim(i, 0.72, 1.042)),
    warm,
  )
  b.round(start, -0.06, -0.13, s * 0.92, 0.17, 0.235, 0.135, 0.74)
}
