import { seasonal } from './phenology.js'
import { TAU } from './ink.js'
import { offset, blade } from './flora.js'

const bark = '#68402d',
  golden = 2.39996
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)

// Broad roots follow a bend in the trunk, dividing into low, irregular
// ridges before sinking into the ground. No separate log ends at the foot.
export function roots(b, next = [-0.05, 0.28, 0.03], radius = 0.061) {
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5 + 0.23 * Math.sin(2.4 * i)
    const reach = radius * (2.03 + 0.46 * Math.sin(i * 4.7))
    const root = offset(mix([0, 0, 0], next, 0.46), a, radius * 0.58, 0)
    const knee = offset([0, 0, 0], a, reach * 0.63, 0.025, 0.01 * Math.cos(i))
    const toe = offset([0, 0, 0], a, reach, -0.003, 0.044 * Math.sin(i))
    for (const s of [-1, 1]) {
      const side = offset(knee, a, -0.014, -0.026, s * radius * 0.45)
      const seam = offset(root, a, -0.017, -0.043, s * radius * 0.58)
      const color = s > 0 ? '#65503a' : '#815f40'
      b.quad(root, seam, side, knee, color)
      b.tri(side, toe, knee, color, 0.9)
    }
    b.line(root, knee, i % 2 ? '#8c704e' : '#5e4531')
    // A few low moss marks settle the tree into the wash below.
    for (let m = 0; m <= i % 2; m++) {
      const q = offset(knee, a, 0.013 + 0.026 * m, -0.024, m ? 0.027 : -0.038)
      const edge = (n) => offset(q, (n * TAU) / 7, 0.034 + 0.011 * Math.cos((n * TAU) / 7 + a), 0)
      const crest = offset(q, a, -0.013, 0.014 + 0.018 * Math.abs(Math.sin(i + m)))
      const start = b.v.length
      for (let j = 0; j < 7; j++) {
        b.tri(edge(j), edge(j + 1), crest, m ? '#808947' : '#636f45', j % 2 ? 1 : 0.88)
      }
      b.round(start, ...q, 0.044, 0.027, 0.044)
    }
  }
}

// A flared, fluted trunk. Round off each turn, keeping a few short dry
// brushstrokes on the sunlit side and deeper folds in the shaded bark.
function bole(b, nodes, radii) {
  let prev
  const section = (p, r, k) => {
    const ring = []
    for (let i = 0; i < 9; i++) {
      const a = (TAU * i) / 9 + k * 0.28
      const reach = r * (1 + 0.12 * Math.sin(i * 3.5 + k))
      ring.push(offset(p, a, reach, 0))
    }
    if (prev)
      for (let i = 0; i < 9; i++) {
        const j = (i + 1) % 9
        b.quad(prev[i], ring[i], ring[j], prev[j], ['#796044', '#614733', '#76553b', '#564034'][i % 4])
        if (i % 3 === 1) b.line(prev[i], ring[i], i === 4 ? '#9f7952' : '#49382c')
        if (k < 2 && i % 2 === 0) {
          const q = mix(prev[i], ring[i], 0.46)
          const fleck = offset(q, (TAU * i) / 9, 0.004, 0.008)
          b.tri(mix(prev[i], q, 0.71), fleck, mix(q, ring[j], 0.23), '#8b8552')
        }
      }
    prev = ring
  }
  section(nodes[0], radii[0] * 1.12, 0)
  for (let i = 1; i < nodes.length - 1; i++) {
    for (const s of [-1, 1]) {
      const p = mix(nodes[i], nodes[i + s], 0.18)
      section(p, 0.82 * radii[i] + 0.18 * radii[i + s], i + 0.18 * s)
    }
  }
  const last = nodes.length - 1
  section(nodes[last], radii[last], last)
  roots(b, nodes[1], radii[0])
}

// Each crown keeps an irregular edge and a softly modelled upper surface.
function crown(b, p, r, h, c) {
  const high = offset(p, 0, 0, h)
  const low = offset(p, 0, 0, -h * 0.66)
  const tips = [],
    rim = []
  for (let k = 0; k < 9; k++) {
    const a = (k * TAU) / 9,
      reach = r * (0.79 + 0.34 * b.rand())
    tips.push(offset(p, a, reach, h * (b.rand() - 0.5) * 0.54))
    rim.push(offset(p, a + 0.12, 0.66 * reach, h * (0.41 + 0.36 * b.rand())))
  }
  const first = b.v.length
  for (let k = 0; k < 9; k++) {
    const m = (k + 1) % 9
    b.tri(low, tips[m], tips[k], c, 0.74)
    b.quad(tips[k], tips[m], rim[m], rim[k], c, 0.88 + 0.14 * b.rand())
    b.tri(high, rim[k], rim[m], c, 1.05 + 0.14 * b.rand())
  }
  b.round(first, ...p, r, h, r, 0.77)
}

// Flattened sprays grow on the outside of each branch, revealing the
// trunk through gaps between the irregular masses of foliage.
function cypress(b, v, small) {
  const snow = b.snow && v === 2,
    tall = v === 2 && !snow
  const trunk = [
    [0, 0, 0],
    [-0.056, 0.207, 0.013],
    [0.038, 0.413, 0.022],
    [-0.061, 0.639, -0.041],
    [-0.036, 0.863, 0.031],
    [0.063, 1.046, 0],
    [0.069, 1.236, 0.02],
  ]
  for (let i = 1; i < trunk.length; i++) {
    trunk[i][1] *= tall ? 1.21 : 0.98
    if (tall) trunk[i][0] *= 0.53
    if (snow) trunk[i][0] -= 0.024 * i
  }
  bole(b, trunk, [0.098, 0.069, 0.057, 0.047, 0.036, 0.022, 0.008])
  const count = small ? 10 : 14
  for (let i = 0; i < count; i++) {
    const a = i * golden + 0.45 * v,
      t = i / (count - 1)
    const start = trunk[1 + Math.floor(t * 4)]
    const d = (0.256 - 0.186 * t * t) * (tall ? 0.86 : 1)
    const tip = offset([0, 0, 0], a, d, (0.579 + 0.657 * t + 0.081 * b.rand()) * (tall ? 1.21 : 1))
    const bend = offset(mix(start, tip, 0.64), a, 0.032, -0.104, 0.027)
    b.beam(start, bend, 0.027 - 0.009 * t, bark, 0.016, 6)
    b.beam(bend, tip, 0.017, bark, 0.01, 5)
    for (let k = 0; k < 3; k++) {
      const p = offset(tip, a + k * 2.094, k ? 0.086 : 0.038, k ? 0.024 : 0.115)
      b.beam(mix(bend, tip, 0.59), p, 0.009, '#594435', 0.003, 4)
      const c = ['#355d4f', '#386b58', '#356348'][k]
      crown(b, p, 0.105, 0.124, c)
      const frost = b.snow && (snow || i > count * 0.54)
      if (frost) crown(b, offset(p, 0, 0, 0.066), 0.109, 0.068, '#e3efec')
      for (let j = 0; j < 6; j++) {
        const angle = (j * TAU) / 6 + k
        const root = offset(p, angle, 0.055, 0.013)
        const rise = 0.073 + 0.063 * b.rand()
        const shade = frost ? '#deebed' : ['#4d805e', '#668650', '#417458'][(i + j) % 3]
        for (let f = -1; f <= 1; f++) {
          const peak = offset(root, angle, 0.086, rise - 0.048 * Math.abs(f), f * 0.044)
          b.tri(root, offset(peak, angle, -0.009, -0.043, -0.034), peak, shade, 0.87)
          b.tri(root, offset(peak, angle, 0.006, -0.044, 0.034), peak, shade, 1.1)
        }
      }
    }
  }
}

export function ancientCypress(b, v) {
  b.finish(5, () => {
    if (v === 1) {
      b.at(-0.154, 0, 0.088, 0.4, 0.69, () => cypress(b, v, true))
      b.at(0.132, 0, -0.093, 2.52, 0.78, () => cypress(b, v, true))
    } else cypress(b, v, false)
  })
}

export function bamboo(b, v) {
  b.finish(5, () => {
    const n = [8, 15, 8][v]
    for (let i = 0; i < n; i++) {
      const a = i * golden,
        r = 0.201 * Math.sqrt((i + 0.3) / n)
      const root = offset([v === 2 ? -0.14 : 0, 0, 0], a, r, 0)
      const h = 0.819 + 0.525 * b.rand(),
        lean = v === 2 ? 0.292 + 0.024 * Math.sin(i) : 0.039 * Math.cos(a)
      const at = (t) => [root[0] + lean * t * t, h * t, root[2] + 0.061 * Math.sin(a) * t]
      const c = ['#608248', '#7e9a4e', '#476f48'][i % 3]
      for (let j = 0; j < 7; j++) {
        const t = j / 7,
          s = (j + 1) / 7,
          r = 0.016 - 0.009 * t
        b.beam(at(t), at(s), r, c, r - 0.001, 4)
        b.beam(at(s - 0.012), at(s), r + 0.003, '#435e39', r + 0.004, 4)
        if (j < 2 || (j < 4 && i % 2)) continue
        for (let k = 0; k < 2; k++) {
          const theta = i + golden * j + k * 3
          const node = at(s),
            p = offset(node, theta, 0.087, 0.064 + 0.024 * k)
          b.beam(node, p, 0.005, '#57734b', 0.002, 3)
          const hue = ['#467447', '#86a34e', '#527c41', '#74904f'][(j + k + i) % 4]
          for (let m = -2; m <= 2; m++)
            blade(
              b,
              p,
              theta + 0.47 * m,
              0.104 + 0.039 * b.rand(),
              0.063 - 0.077 * Math.abs(m) - 0.019 * k,
              0.034,
              0.017,
              hue,
            )
        }
      }
    }
  })
}

export function willow(b) {
  const stem = [
    [0, 0, 0],
    [-0.028, 0.192, 0.011],
    [0.041, 0.357, 0.02],
    [0.026, 0.584, 0],
    [0.113, 0.78, 0.022],
  ]
  bole(b, stem, [0.077, 0.059, 0.046, 0.028, 0.013])
  for (let i = 0; i < 11; i++) {
    const a = i * golden,
      d = i < 8 ? 0.257 : 0.125
    const tip = offset([0, 0, 0], a, d, 0.617 + 0.034 * i + 0.058 * b.rand())
    const start = stem[i < 5 ? 2 : 3],
      mid = offset(mix(start, tip, 0.43), a, 0.047, 0.069)
    b.beam(start, mid, 0.025, bark, 0.016, 5)
    b.beam(mid, tip, 0.017, bark, 0.007, 5)
    const colors = ['#74944a', '#91ab51', '#a5b952']
    for (let j = 0; j < 5; j++) {
      const dir = a + 0.78 * (j - 2)
      const p = offset(tip, dir, 0.054, j % 2 ? 0.012 : 0.057)
      if (j === 1 || j === 3)
        seasonal(b, 'willow', p, () => {
          for (let n = 0; n < 3; n++) {
            const root = offset(p, dir + n * 1.71, 0.03, 0.012)
            b.beam(p, root, 0.003, '#859040', 0.002, 3)
            b.beam(
              root,
              offset(root, dir + n * 1.71, 0.037, -0.074),
              0.012,
              n === 0 ? '#ebcb62' : '#d6ce83',
              0.005,
              5,
            )
          }
        })
      if (j % 2 === 0) crown(b, p, 0.123, 0.099, colors[(i + j) % 3])
      const h = (0.27 + 0.39 * b.rand()) * (i >= 8 ? 0.65 : 1)
      const at = (t) =>
        offset(
          p,
          dir,
          0.085 * Math.sin(Math.min(1, t * 2) * 1.58),
          0.068 * Math.sin(3.14 * t) - h * t * t,
          0.027 * Math.sin(t * 5 + i),
        )
      for (let k = 0; k < 10; k++) {
        const u = k / 10
        const node = at(u)
        b.line(node, at(u + 0.1), '#839245')
        for (const s of [-1, 1]) {
          const angle = dir + s * (0.85 + 0.065 * k)
          const leaf = offset(node, angle, 0.049, 0.044 - u * 0.16)
          const mid = mix(node, leaf, 0.5)
          b.quad(
            node,
            offset(mid, angle, 0, 0.018, 0.014),
            leaf,
            offset(mid, angle, 0, 0.015, -0.014),
            colors[(i + k) % 3],
          )
        }
      }
    }
  }
}

// Let consecutive segments share a cross section at each change of
// direction. Fine twigs need only three sides, without any internal caps.
function bough(b, nodes, width, a) {
  const n = width > 0.014 ? 5 : 3
  let ring
  for (let j = 0; j < nodes.length; j++) {
    const prev = ring
    ring = []
    for (let i = 0; i < n; i++) {
      const angle = (TAU * i) / n + j * 0.16
      const r = width * (1 - (0.8 * j) / (nodes.length - 1))
      const dy = Math.cos(angle) * r * 0.707
      ring.push(offset(nodes[j], a, -dy, dy, r * Math.sin(angle)))
    }
    if (!prev) continue
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n
      b.quad(prev[i], ring[i], ring[k], prev[k], i === 0 ? '#805639' : '#614130')
    }
    if (n > 3) b.line(prev[0], ring[0], '#93714a')
  }
}

// The pistil points out along the stalk. Folding the petals on this
// tilted plane shows the cup even in views from across the street.
function floret(b, root, angle, tilt, r, hue, cup) {
  const c = Math.cos(tilt),
    s = Math.sin(tilt)
  const point = (a, len, lift) => {
    const x = Math.cos(a) * len
    return offset(root, angle, r * (x * c + lift * s), r * (lift * c - x * s), r * Math.sin(a) * len)
  }
  const heart = point(0, 0, 0.31)
  for (let j = 0; j < 5; j++) {
    const a = angle + (j * TAU) / 5
    const h = cup + 0.16 * Math.sin(angle + j * 4.3)
    const left = point(a - 0.63, 0.74, h * 0.58)
    const right = point(a + 0.63, 0.74, h * 0.58)
    const tip = point(a + 0.31, 1, h)
    b.tri(root, left, right, hue, 0.74)
    b.quad(left, point(a - 0.29, 1, h + 0.08), tip, right, hue, j % 2 ? 1 : 1.14)
    b.tri(heart, point(a, 0.35, 0.19), point(a + TAU / 5, 0.35, 0.19), j % 2 ? '#f2c576' : '#e7a447')
  }
}

// Alternate along a curved shoot. Plum and crabapple carry broad folded
// leaves while peach has long blades that dip at the outer end.
function onTwig([start, bend, end], u) {
  return u < 0.5 ? mix(start, bend, u * 2) : mix(bend, end, 2 * u - 1)
}
function leafSpray(b, nodes, dir, peach, tint) {
  const n = peach ? 13 : 10
  b.path(nodes, '#6f6835')
  for (let i = 0; i < n; i++) {
    const u = (i + 0.34) / n
    const root = onTwig(nodes, u)
    const a = dir + (i % 2 ? -1 : 1) * (0.43 + 1.51 * b.rand()) + (i % 5 === 1 ? Math.PI : 0)
    const len = (peach ? 0.146 : 0.113) * (0.7 + 0.5 * b.rand())
    const w = len * (peach ? 0.19 : 0.37)
    const rise = len * (0.64 * b.rand() - 0.65 + 0.43 * u)
    const mid = offset(root, a, len * 0.49, rise * 0.48 + len * 0.28)
    const tip = offset(root, a, len, rise, w * 0.36 * Math.sin(i))
    const c = i > n - 3 ? '#91a856' : i % 3 ? tint : '#638448'
    for (const s of [-1, 1]) {
      const edge = offset(root, a, len * 0.36, rise * 0.36 + 0.006, s * w)
      const rim = offset(root, a, len * 0.72, rise * 0.72 + 0.01 + 0.006 * s, s * w * 0.74)
      b.tri(root, edge, mid, c, 0.78 + s * 0.07)
      b.quad(mid, edge, rim, tip, c, 1.06 + s * 0.11)
    }
    if (i % 4 === 1) b.line(root, mid, '#899357')
  }
}

const plumInks = [
  ['#a63140', '#dc4f56', '#ef6f64'],
  ['#f7d9c4', '#fff6e1', '#fff0db'],
  ['#d96973', '#f2a298', '#fad0bc'],
]
export function orchard(b, t, v) {
  const plum = t === 'plum',
    peach = t === 'peach',
    pendant = t === 'crabapple'
  const colors = plum
    ? plumInks[v]
    : peach
      ? ['#ed8c82', '#fcb0a2', '#ffdbca']
      : ['#ca5d6c', '#ee949b', '#f8ccbd']
  const lean = v === 2 ? -0.14 : (b.rand() - 0.5) * 0.157
  const phase = b.rand() * TAU + v
  const twist = plum ? 1 : pendant ? 0.62 : 0.7
  const turn = (x, y, drift) => offset([lean * y, y, 0], phase, x * twist, 0, drift)
  const trunk = [
    [0, 0, 0],
    turn(-0.052, 0.145, 0.027),
    turn(-0.039, 0.23, 0.032),
    turn(0.058, 0.352, -0.009),
    turn(0.042, 0.459, -0.043),
    turn(-0.031, 0.597, -0.017),
    turn(0.035, 0.773, 0.041),
  ]
  bole(b, trunk, [plum ? 0.07 : 0.064, 0.047, 0.042, 0.033, 0.029, 0.018, 0.007])
  const n = peach ? 11 : plum ? 8 : 9
  const upright = plum && v === 1
  const spread = peach ? 0.339 : upright ? 0.237 : 0.298
  const canopyHeight = peach ? 0.426 : upright ? 0.569 : 0.48
  for (let j = 0; j < n; j++) {
    const a = phase + j * golden + 0.37 * b.rand()
    const u = j / (n - 1)
    const start = trunk[2 + Math.floor(u * 4)]
    const reach = spread * (1 - 0.71 * u * u) * (0.81 + 0.27 * b.rand())
    const tip = offset(
      [lean * u, 0, 0],
      a,
      reach,
      (pendant ? 0.502 : 0.42) + u * canopyHeight + 0.084 * b.rand(),
    )
    const elbow = offset(mix(start, tip, 0.38), a, 0.021, pendant ? 0.025 : -0.019, -0.047)
    const fork = offset(mix(start, tip, 0.72), a, 0.049, pendant ? 0.031 : -0.033, -0.021)
    const join = offset(mix(elbow, fork, 0.68), a, 0.004, 0.002, -0.009)
    bough(b, [start, elbow, join, fork, tip], 0.022 - 0.01 * u, a)
    for (let k = -1; k <= 1; k++) {
      const angle = a + k * (1.16 + 0.72 * b.rand())
      const base = k === 0 ? tip : k < 0 ? join : mix(fork, tip, 0.45)
      const rise = (k ? 0.048 : 0.111) + 0.1 * b.rand() - (pendant ? 0.105 : 0)
      const bud = offset(base, angle, 0.05 + 0.046 * b.rand(), rise)
      const bend = offset(mix(base, bud, 0.5), angle, 0.021, pendant ? 0.043 : -0.013, 0.023 * k)
      const nodes = [base, bend, bud]
      bough(b, nodes, 0.007, angle)
      const green = ['#517957', '#56714b', '#729054'][(j + k + 1) % 3]
      seasonal(b, t, base, () => leafSpray(b, nodes, angle, peach, green), 'leaves')
      for (let i = 0; i < (peach ? 5 : 3); i++) {
        const anchor = onTwig(nodes, 0.14 + i * (peach ? 0.185 : 0.34))
        const dir = angle + i * golden
        const q = offset(anchor, dir, plum ? 0.021 : 0.04, pendant ? -0.061 - 0.04 * b.rand() : 0.008)
        const color = colors[(j + i + k + 1) % colors.length]
        seasonal(b, t, anchor, () => {
          b.line(anchor, q, '#965444')
          floret(
            b,
            q,
            dir,
            (pendant ? 0.95 : 0.12) + 1.02 * b.rand(),
            (peach ? 0.041 : 0.032) + 0.014 * b.rand(),
            color,
            plum ? 0.29 : 0.53,
          )
        })
      }
      seasonal(b, t, bud, () => {
        const top = offset(bud, angle, 0.007, 0.029)
        const edge = (i) => offset(bud, angle + (i * TAU) / 5, 0.015, 0.014)
        for (let i = 0; i < 5; i++) {
          b.tri(bud, edge(i), edge(i + 1), '#9e4c43')
          b.tri(top, edge(i), edge(i + 1), colors[1])
        }
      })
    }
  }
}

// The leaf edge and vein pattern identify the tree even in a distant view.
function twig(b, root, angle, t, c) {
  const end = offset(root, angle, 0.104, 0.071)
  b.line(root, end, '#796136')
  if (t === 'elm') {
    for (let j = 0; j < 4; j++) {
      const p = mix(root, end, 0.25 + 0.24 * j)
      for (const s of [-1, 1]) blade(b, p, angle + s * 1.01, 0.047, 0.008, 0.013, 0.018, c)
    }
  } else if (t === 'osmanthus') {
    for (let j = -1; j <= 1; j++) blade(b, root, angle + j * 0.6, 0.121, 0.045 - j * 0.036, 0.042, 0.036, c)
    seasonal(b, t, end, () => {
      for (let j = 0; j < 4; j++) {
        const p = offset(end, j * 1.57, 0.021, 0.006)
        for (let i = 0; i < 4; i++) {
          const a = i * 1.57
          b.tri(
            p,
            offset(p, a, 0.015, 0.007, -0.009),
            offset(p, a, 0.015, 0.007, 0.009),
            j % 2 ? '#ffcb59' : '#ffe1a2',
          )
        }
      }
    })
  } else {
    for (const s of [-1, 1]) {
      const p = mix(root, end, 0.64 + s * 0.18)
      const dir = angle + 0.86 * s
      if (t === 'ginkgo') {
        const edge = (i) =>
          offset(p, dir + 0.34 * i, i === 0 ? 0.058 : 0.081, 0.023 + 0.027 * Math.cos(i + 0.7))
        for (let i = -3; i < 3; i++) b.tri(p, edge(i), edge(i + 1), c, 1 + 0.051 * i)
      } else {
        for (let i = -2; i <= 2; i++) {
          const a = dir + i * 0.65
          const tip = offset(p, a, 0.102 - 0.021 * Math.abs(i), 0.04 - 0.02 * Math.abs(i))
          b.quad(
            p,
            offset(p, a, 0.038, 0.013, 0.015),
            tip,
            offset(p, a, 0.041, 0.022, -0.014),
            c,
            1 + 0.08 * i,
          )
        }
      }
    }
  }
}
const pigments = {
  maple: ['#c74930', '#da6438', '#e88736'],
  ginkgo: ['#d99334', '#edb63e', '#f7d464'],
  osmanthus: ['#527940', '#3e7250', '#678741'],
  elm: ['#668d4b', '#86a549', '#9eaf57'],
}
export function shadeTree(b, t, v) {
  const ginkgo = t === 'ginkgo',
    maple = t === 'maple',
    c = pigments[t]
  const trunk = [
    [0, 0, 0],
    [-0.045, 0.238, 0.018],
    [0.013, 0.393, 0],
    [-0.043, 0.59, 0.014],
    [0.028, 0.737, 0],
    [0.039, ginkgo ? 1.118 : 0.898, 0.018],
  ]
  bole(b, trunk, [0.078, 0.055, 0.044, 0.036, 0.022, 0.008])
  const n = t === 'elm' ? 12 : 14
  for (let j = 0; j < n; j++) {
    const a = j * golden + v,
      u = j / (n - 1)
    const r = ginkgo ? 0.229 - 0.182 * u : maple ? 0.229 - 0.17 * u ** 3 : 0.245 * Math.sin(0.799 + 2.34 * u)
    const p = offset([0, 0, 0], a, r, 0.522 + 0.081 * b.rand() + u * (ginkgo ? 0.644 : 0.427))
    const start = trunk[1 + Math.floor(3.99 * u)]
    const mid = offset(mix(start, p, 0.57), a, 0.02, -0.071, 0.046)
    const shoulder = offset(mix(start, mid, 0.7), a, 0.004, 0.023, 0.018)
    bough(b, [start, shoulder, mid, mix(mid, p, 0.25), p], 0.022 - 0.006 * u, a)
    if (t === 'elm')
      seasonal(b, t, p, () => {
        const tip = offset(p, a, 0.115, 0.193)
        b.beam(p, tip, 0.005, '#7a8c4d', 0.002, 4)
        for (let n = 0; n < 14; n++) {
          const q = offset(tip, a + golden * n, 0.011 + 0.004 * n, -0.008 * n)
          const c = n % 3 ? '#ede4af' : '#fff3d6'
          b.tri(q, offset(q, a, 0.023, 0.018, -0.018), offset(q, a, 0.023, 0.018, 0.018), c)
          b.tri(q, offset(q, a, -0.015, 0.015, -0.012), offset(q, a, -0.015, 0.015, 0.012), c)
        }
      })
    for (let k = 0; k < 3; k++) {
      const q = offset(p, a + k * golden, 0.055, k * 0.049 - 0.034)
      const color = c[(j + k + v) % 3]
      // Leave some room around the canopy for the outer leaf sprays.
      const radius = (ginkgo ? 0.11 : 0.121) + 0.012 * Math.cos(a + k * golden)
      crown(b, q, radius, maple ? 0.061 : 0.103, color)
      for (let m = 0; m < (k === 0 ? 2 : 3); m++) {
        const dir = a + (m * TAU) / 3 + k
        twig(b, offset(q, dir, 0.029, 0.029 + 0.026 * Math.sin(dir)), dir, t, color)
      }
    }
  }
}
