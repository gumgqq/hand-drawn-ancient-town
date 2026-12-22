import { seasonal } from './phenology.js'
import { TAU } from './ink.js'

const earth = '#69503a',
  stem = '#677f3d'
const golden = 2.399963
export function offset([x, y, z], a, r, h, side = 0) {
  return [x + Math.cos(a) * r - Math.sin(a) * side, y + h, z + Math.sin(a) * r + Math.cos(a) * side]
}

// Fold each blade along its midrib. The outline bows away from the stem,
// then falls back towards the tip, even when viewed from behind.
export function blade(b, root, a, length, rise, bow, w, hue, vein) {
  const mid = offset(root, a, length * 0.51, rise * 0.51 + bow)
  const end = offset(root, a, length, rise)
  for (const s of [-1, 1]) {
    const edge = offset(mid, a, 0, -w * 0.39, w * s)
    b.tri(root, edge, mid, hue, 0.94 + 0.16 * s)
    b.tri(mid, edge, end, hue, 1.09 + 0.17 * s)
  }
  if (vein) b.path([root, mid, end], vein)
}

// Cups tilt in different directions. The outer lips and inner petals share
// one local plane so narrower chrysanthemum rays can use the same geometry.
function flower(b, root, angle, r, tilt, pal, rings, disc, flute = false) {
  const point = (a, len, h, side = 0) => {
    const f = len * Math.cos(a) - side * Math.sin(a),
      l = len * Math.sin(a) + side * Math.cos(a)
    return offset(
      root,
      angle,
      r * (f * Math.cos(tilt) + h * Math.sin(tilt)),
      r * (h * Math.cos(tilt) - f * Math.sin(tilt)),
      r * l,
    )
  }
  let level = 0
  for (const [count, reach, lift] of rings) {
    const width = ((reach * Math.PI) / count) * (flute ? 0.94 : 1.27)
    for (let i = 0; i < count; i++) {
      const a = (i * TAU) / count + level * 1.57 + angle
      const k = (i % 3) * 0.075 + 0.91
      const d = reach * (0.89 + 0.17 * b.rand()),
        h = lift + 0.105 * Math.sin(i * 4 + angle)
      const p = point(a, 0.036, 0.02),
        m = point(a, 0.57 * d, h * 0.24),
        end = point(a, d, h * 0.91)
      for (const s of [-1, 1]) {
        const rim = point(a, 0.78 * d, h * 0.93 + s * 0.047, width * s)
        const c = pal[level % pal.length]
        b.tri(p, rim, m, c, 0.81 * k)
        b.tri(m, rim, end, c, (1.03 + 0.105 * s) * k)
        if (!flute) b.tri(rim, point(a, d * 0.96, h * 1.08, width * s * 0.61), end, c, k * 1.17)
      }
    }
    level++
  }
  const center = point(0, 0, disc)
  if (flute) {
    for (let i = 0; i < 8; i++) {
      const t = (i * TAU) / 8
      b.quad(
        point(t, 0.126, 0.02),
        point(t, 0.227, disc),
        point(t + TAU / 8, 0.227, disc),
        point(t + TAU / 8, 0.126, 0.02),
        '#efae32',
        i % 2 ? 1 : 0.85,
      )
      b.tri(point(t, 0.227, disc), point(t + TAU / 8, 0.227, disc), center, '#c07a23')
    }
  } else {
    b.ball(...center, r * 0.225, r * 0.172, r * 0.201, '#e3a231')
    for (let j = 0; j < 7; j++) {
      const a = (j * TAU) / 7
      b.tri(point(a, 0.06, 0.06), point(a, 0.205, disc + 0.18), point(a + 0.47, 0.21, disc + 0.135), '#f5cc57')
    }
  }
}
function cluster(b, v, mum) {
  const palette = mum
    ? [
        ['#d79021', '#ffcd4e', '#efaa32'],
        ['#f4e1bb', '#fff9df', '#fff3c1'],
        ['#9c365b', '#c85676', '#f28e88'],
      ]
    : [
        ['#ba3248', '#eb5361', '#fa8280'],
        ['#f2cdb3', '#fff4dc', '#f9e5d9'],
        ['#ec9c37', '#ffd56e', '#fee296'],
      ]
  const colors = palette[v],
    n = mum ? 12 : 8
  const rings = mum
    ? [
        [17, 1, 0.13],
        [13, 0.76, 0.38],
        [10, 0.45, 0.48],
      ]
    : [
        [8, 1, 0.31],
        [7, 0.81, 0.55],
        [5, 0.59, 0.65],
      ]
  for (let i = 0; i < n; i++) {
    const a = i * golden + v,
      reach = Math.sqrt(i / n)
    const root = offset([0, 0, 0], a, 0.13 * reach, 0)
    const elbow = offset(root, a, 0.063 * reach, 0.166)
    const tip = offset(elbow, a, 0.172 * reach, (mum ? 0.315 : 0.364) - reach * 0.197 + 0.084 * b.rand())
    b.beam(root, elbow, mum ? 0.01 : 0.018, mum ? stem : earth, 0.01, 5)
    b.beam(elbow, tip, 0.009, stem, 0.004, 4)
    for (let j = 0; j < 4; j++) {
      const p = elbow.map((x, k) => x + (tip[k] - x) * (j * 0.195 - 0.03))
      const theta = a + j * golden
      for (const s of [-1, 0, 1]) {
        const color = ['#507b48', '#78943f', '#3e7046'][(i + j + s + 1) % 3]
        blade(b, p, theta + s * 0.66, s ? 0.09 : 0.125, j * 0.024 - 0.059, 0.052, mum ? 0.031 : 0.046, color)
      }
    }
    seasonal(b, mum ? 'chrysanthemum' : 'peony', tip, () => {
      if (i === n - 2 || i === n - 4) {
        b.ball(...tip, 0.037, 0.042, 0.037, colors[0])
        for (let j = 0; j < 4; j++)
          blade(b, offset(tip, 0, 0, -0.037), j * 1.57, 0.043, 0.052, 0.003, 0.021, stem)
      } else
        flower(
          b,
          tip,
          a,
          (mum ? 0.074 : 0.108) * (0.9 + 0.18 * b.rand()),
          0.12 + reach * 0.54,
          colors,
          rings,
          mum ? 0.325 : 0.44,
        )
    })
  }
}

function camellia(b, v) {
  const colors = [
    ['#a72133', '#dd3c46'],
    ['#f1cdb1', '#fff3db'],
    ['#c55062', '#fa9e9a'],
  ][v]
  const base = [0, 0.148, 0]
  b.beam([0, 0, 0], base, 0.04, earth, 0.027)
  for (let j = 0; j < 11; j++) {
    const a = golden * j + v,
      u = j / 11,
      d = 0.26 * Math.sqrt(1 - u * u)
    const mid = offset(base, a, d * 0.56, 0.078 + 0.183 * u)
    const tip = offset(base, a, d, 0.202 + 0.39 * u + 0.098 * b.rand())
    b.beam(base, mid, 0.016, earth, 0.012, 5)
    b.beam(mid, tip, 0.012, earth, 0.006, 4)
    for (let k = 0; k < 4; k++) {
      const p = mid.map((x, i) => x + (tip[i] - x) * (0.27 * k))
      for (let l = 0; l < 3; l++) {
        const t = a + k * golden + (l * TAU) / 3
        blade(
          b,
          p,
          t,
          0.147 + 0.038 * b.rand(),
          0.071 * Math.sin(t * 2 + k),
          0.052,
          0.054,
          ['#366343', '#527948', '#285d49'][l],
          l === 0 ? '#809550' : null,
        )
      }
    }
    seasonal(b, 'camellia', tip, () => {
      if (j % 4 === 1) b.ball(...tip, 0.033, 0.047, 0.033, colors[0])
      else
        flower(
          b,
          tip,
          a,
          0.084,
          0.85 - u * 0.48,
          colors,
          [
            [6, 1, 0.36],
            [5, 0.79, 0.62],
          ],
          0.39,
        )
    })
  }
}

function narcissus(b, v) {
  const centers = [
    [[0, 0, 0]],
    [
      [-0.21, 0, 0.052],
      [0.156, 0, -0.091],
    ],
    [
      [0.14, 0, 0.11],
      [-0.156, 0, -0.126],
    ],
  ][v]
  if (v === 2)
    for (let i = 0; i < 5; i++) {
      const x = 0.215 - i * 0.127
      b.ball(x, 0.052, -x, 0.104, 0.193 - 0.025 * i, 0.116, i % 2 ? '#888675' : '#77796a', 0.19)
      b.ball(x - 0.036, 0.042, 0.094 - x, 0.083, 0.045, 0.075, '#859044')
    }
  for (const center of centers) {
    const scale = centers.length > 1 ? 0.76 : 1
    b.at(...center, 0, scale, () => {
      for (let i = 0; i < 8; i++) {
        const a = golden * i,
          root = offset([0, 0, 0], a, i * 0.018, 0)
        b.ball(...root, 0.033, 0.025, 0.032, '#92a264')
        for (let k = 0; k < 7; k++) {
          const t = a + k * golden,
            len = 0.146 + 0.108 * b.rand(),
            h = 0.207 + b.rand() * 0.248
          const point = (u, s) =>
            offset(root, t, len * u * u, h * (1.66 * u - 0.79 * u * u), s * (1 - u ** 5) * 0.017)
          for (let j = 0; j < 4; j++) {
            const u = j / 4,
              d = u + 0.25,
              c = ['#4b8063', '#6b9b65', '#397464'][k % 3]
            if (j === 3) b.tri(point(u, -1), point(u, 1), point(d, 0), c, 1.13)
            else b.quad(point(u, -1), point(u, 1), point(d, 1), point(d, -1), c, 0.82 + 0.084 * j)
          }
        }
        const crown = offset(root, a, 0.071, 0.418 + b.rand() * 0.186)
        b.beam(root, crown, 0.009, '#829e58', 0.006, 4)
        for (let j = 0; j < 3; j++) {
          const dir = a + 2.094 * j
          const p = offset(crown, dir, 0.062, 0.027 + 0.047 * b.rand())
          seasonal(b, 'narcissus', crown, () => {
            b.beam(crown, p, 0.004, '#91a25a', 0.003, 3)
            flower(b, p, dir, 0.055, 0.73 + 0.24 * Math.sin(i + j), ['#fffae3'], [[6, 1, 0.16]], 0.46, true)
          })
        }
      }
    })
  }
}

function loquat(b, v) {
  const trunk = [
    [0, 0, 0],
    [-0.054, 0.267, 0.029],
    [0.029, 0.487, 0],
    [0.015, 0.695, -0.039],
  ]
  if (v === 2) {
    trunk[1][0] = 0.086
    trunk[2][0] = 0.035
    trunk[3][0] = -0.142
  }
  for (let i = 0; i < 3; i++) b.beam(trunk[i], trunk[i + 1], 0.059 - i * 0.014, earth, 0.044 - i * 0.014)
  for (let j = 0; j < 12; j++) {
    const a = j * golden + v,
      d = 0.265 * (1 - (j / 12) ** 2)
    const tip = offset([0, 0, 0], a, d, 0.564 + 0.043 * j + 0.051 * b.rand())
    const start = trunk[1 + Math.floor(j / 4)]
    const mid = offset(tip, a, -0.061, -0.135)
    b.beam(start, mid, 0.023, earth, 0.016, 5)
    b.beam(mid, tip, 0.016, earth, 0.007, 4)
    for (let k = 0; k < 10; k++) {
      const t = a + k * golden
      const root = offset(tip, 0, 0, -0.084 + k * 0.009)
      const p = (u, s) =>
        offset(
          root,
          t,
          (0.166 + 0.026 * Math.sin(k)) * u,
          0.076 * Math.sin(3.13 * u) + (0.026 * k - 0.154) * u - 0.018 * Math.abs(s),
          0.052 * Math.sin(Math.PI * u) * s,
        )
      const c = k === 9 && !v ? '#a5b85a' : ['#34704e', '#567f45', '#45704c'][k % 3]
      for (const s of [-1, 1]) {
        b.tri(root, p(0.5, s), p(0.5, 0), c, 1 + s * 0.14)
        b.tri(p(0.5, s), p(1, 0), p(0.5, 0), c, 1 + s * 0.115)
        if (k % 3 === 1) b.line(p(0.431, 0), p(0.55, s), '#799755')
      }
      b.path([root, p(0.5, 0), p(1, 0)], '#94a05f')
    }
    seasonal(b, 'loquat', tip, () => {
      const end = offset(tip, a, 0.04, 0.11)
      b.beam(tip, end, 0.007, earth, 0.003, 4)
      for (let k = 0; k < 9; k++) {
        const p = offset(end, k * golden, 0.013 + k * 0.006, -k * 0.009)
        b.beam(tip, p, 0.002, stem, 0.002, 3)
        for (let n = 0; n < 5; n++)
          b.tri(
            p,
            offset(p, n * 1.257, 0.025, 0.014, -0.009),
            offset(p, n * 1.257, 0.025, 0.014, 0.009),
            '#ffefd4',
          )
      }
    })
    if (!v || (v === 2 && j % 2)) continue
    seasonal(
      b,
      'loquat',
      tip,
      () => {
        const pedicle = offset(tip, a, 0.131, -0.028)
        b.beam(tip, pedicle, 0.006, '#856332', 0.003, 4)
        for (let i = 0; i < 5; i++) {
          const p = offset(pedicle, a + i * golden, 0.042, -0.028 - 0.02 * i)
          b.beam(pedicle, p, 0.004, stem, 0.003, 3)
          b.ball(...p, 0.037, 0.046, 0.036, i % 2 ? '#f2a333' : '#f7bd48')
          b.ball(...offset(p, 0, 0, -0.043), 0.009, 0.005, 0.01, '#8a4924')
        }
      },
      'fruit',
    )
  }
}
export function gardenFlower(b, t, v) {
  if (t === 'narcissus') return narcissus(b, v)
  if (t === 'camellia') return b.finish(5, () => camellia(b, v))
  if (t === 'loquat') return b.finish(5, () => loquat(b, v))
  cluster(b, v, t === 'chrysanthemum')
}
