import { seasonal } from './phenology.js'
import { ancientCypress, bamboo, orchard, shadeTree } from './groves.js'
import { blade, offset, gardenFlower } from './flora.js'
import { TAU } from './ink.js'

const bark = '#79462c'
// Folded pairs of triangles catch light from either side of a spray.
export function spray(b, x, y, z, angle, length, color, count = 6) {
  for (let i = 0; i < count; i++) {
    const a = angle + i * 2.39996,
      l = length * (0.65 + 0.33 * Math.sin(i * 2.9 + angle) ** 2)
    const dx = Math.sin(a),
      dz = Math.cos(a),
      up = 0.24 + 0.46 * Math.cos(i * 3.79 + angle)
    const p = [x, y, z],
      m = [x + dx * l * 0.47, y + l * (0.21 + up * 0.41), z + dz * l * 0.47],
      tip = [x + dx * l, y + l * up, z + dz * l]
    if (i % 2 === 0 && l > 0.085) b.path([p, m, tip], '#79924f')
    for (const side of [-1, 1]) {
      const u = [m[0] + dz * l * 0.166 * side, m[1] - 0.068 * l, m[2] - dx * l * 0.166 * side]
      b.tri(p, m, u, color, 1 + side * 0.12)
      b.tri(u, m, tip, color, 1 + side * 0.16)
    }
  }
}
export function blossom(b, x, y, z, size, c) {
  const center = [x, y, z]
  for (let k = 0; k < 5; k++) {
    const a = (k * TAU) / 5 + x * 31
    const petal = (angle, d, h) => [
      x + Math.cos(angle) * size * d,
      y + size * h,
      z + Math.sin(angle) * size * d,
    ]
    b.tri(petal(a, 0.06, 0.25), petal(a - 0.36, 0.5, 0.32), petal(a + 0.18, 0.61, 0.46), c, 1.21)
    b.quad(
      center,
      petal(a - 0.56, 0.72, 0.18),
      petal(a, 1, 0.42),
      petal(a + 0.56, 0.72, 0.18),
      c,
      1 - (k % 2) * 0.15,
    )
  }
  b.ball(x, y + size * 0.18, z, 0.23 * size, 0.18 * size, 0.23 * size, '#f9be4f')
}
export { roots } from './groves.js'
function banana(b, v) {
  const base = [0, 0, 0]
  b.beam(base, [0, 0.451, 0], 0.068, '#627339', 0.039, 9)
  for (let i = 0; i < 11; i++) {
    const a = i * 2.39996
    const h = 0.248 + i * 0.025,
      spread = 0.433 - i * 0.021
    const petiole = offset([0, h, 0], a, 0.039, 0.091)
    b.beam([0, 0.048, 0], petiole, 0.023, i % 2 ? '#648147' : '#7b944d', 0.011, 5)
    const p = (t, w = 0, k = 0) =>
      offset(
        petiole,
        a,
        spread * t,
        h * ((-0.062 + 0.108 * i) * t + 0.546 * Math.sin(t * 3.28)) - 0.024 * Math.abs(w) + k,
        w * 0.103 * Math.sin(Math.PI * t) ** 0.63,
      )
    for (let j = 0; j < 9; j++) {
      const u = j / 9,
        d = (j + 1) / 9
      b.line(p(u), p(d), '#b2bb6a')
      for (const side of [-1, 1]) {
        const split = j > 1 && j < 8 && (i + 3 * j + side) % 5 === 0
        const edge = p(split ? d - 0.047 : d, side, split ? -0.041 : 0)
        const color = ['#3e7752', '#629452', '#87a956'][i % 3]
        b.quad(p(u), p(u, side), edge, p(d), color, 1 + 0.112 * side + 0.036 * (j % 2))
        b.line(p(u), edge, i % 2 ? '#78a360' : '#6b8d4f')
      }
    }
  }
  if (v === 2) {
    seasonal(b, 'banana', [0, 0.442, 0], () => {
      const tip = [0.213, 0.496, 0.111]
      b.beam([0, 0.442, 0], [0.152, 0.672, 0.094], 0.017, '#678046', 0.013)
      b.beam([0.152, 0.672, 0.094], tip, 0.014, '#82903a', 0.01)
      for (let i = 0; i < 4; i++) {
        const p = offset(tip, 0, 0, -0.052 * i)
        b.beam(
          p,
          offset(p, 0, 0, -0.102),
          0.063 - 0.008 * i,
          i % 2 ? '#b74d45' : '#923c46',
          0.024 - 0.007 * i,
          8,
        )
      }
    })
  }
}

// A tapering flower truss follows a single drooping stem. Stagger the
// petals so individual flowers break the outline on either side.
function raceme(b, x, y, z, length, phase) {
  seasonal(b, 'wisteria', [x, y, z], () => {
    const stem = (t) => [
      x + 0.035 * Math.sin(phase + 3 * t) * t,
      y - length * t,
      z + 0.026 * Math.cos(phase + 4 * t) * t,
    ]
    b.path([stem(0), stem(0.46), stem(0.74), stem(1)], '#73607e')
    const count = Math.round(12 + length * 26)
    for (let i = 0; i < count; i++) {
      const t = (i + 0.4) / count,
        a = i * 2.39996 + phase,
        r = (0.056 - 0.039 * t) * (0.89 + 0.26 * b.rand())
      const [u, h, v] = stem(t)
      const tip = (d, w, l) => [
        u + r * (d * Math.cos(a) + w * Math.sin(a)),
        h - r * l,
        v + r * (d * Math.sin(a) - w * Math.cos(a)),
      ]
      const hue = t > 0.78 ? '#cfb6e3' : i % 4 === 0 ? '#8460a1' : i % 2 ? '#a77dc8' : '#b695d9'
      const root = tip(0, 0, 0),
        fold = tip(1, 0, 0.86)
      for (const s of [-1, 1]) {
        const m = tip(0.79, s * 0.72, 0.29)
        b.tri(root, m, fold, hue, 1 + s * 0.13)
        b.tri(m, tip(1.15, s * 0.37, 0.62), fold, t > 0.57 ? '#ebd1e7' : '#c3a7dd')
      }
    }
  })
}
function wisteria(b, v) {
  const y = (x) => (v === 1 ? 0.817 : v === 2 ? 0.817 + 0.209 * (1 - (x / 0.365) ** 2) : 0.951 - 1.047 * x * x)
  if (v) {
    for (const z of [-0.232, 0.232]) {
      for (const s of [-1, 1]) {
        const x = s * 0.354
        b.box(x, 0, z, 0.081, 0.092, 0.081, '#958168')
        b.box(x, 0.085, z, 0.044, 0.761, 0.044, bark)
        b.beam([x, 0.659, z], [x * 0.68, y(x * 0.68), z], 0.015, bark)
      }
      for (let j = -4; j < 4; j++) {
        const p = (i) => [i * 0.091, y(i * 0.091), z]
        b.beam(p(j), p(j + 1), 0.026, bark, 0.026, 6)
      }
    }
    for (let j = -3; j <= 3; j++)
      b.box(j * 0.118, y(j * 0.118) + 0.009, 0, 0.033, 0.036, 0.675, '#945e39', false)
  }
  const origin = v ? 0.354 : 0
  for (const s of [-1, 1]) {
    const base = s * origin,
      z = v ? s * 0.232 : 0
    const vine = (t) => [
      base + (0.037 + 0.014 * t) * Math.sin(t * 9 + 2 * s),
      t * (v ? 0.836 : 0.709),
      z + 0.04 * Math.cos(t * 9 + 2 * s),
    ]
    for (let i = 0; i < 9; i++)
      b.beam(
        vine(i / 9),
        vine((i + 1) / 9),
        v ? 0.018 : 0.052 - 0.002 * i,
        bark,
        v ? 0.017 : 0.05 - 0.002 * i,
        6,
      )
    for (const d of [-1, 1]) {
      const a = v ? 0 : 0.29 * s
      const elbow = [s * 0.154, y(0.154) - 0.07, z * 0.5 + d * 0.087]
      b.beam(vine(1), elbow, v ? 0.019 : 0.033, '#67402d', 0.017)
      b.beam(elbow, [a, y(a) + 0.047, d * 0.27], 0.018, bark, 0.012)
    }
  }
  const n = v ? 26 : 21
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996,
      rad = Math.sqrt((i + 0.5) / n)
    const x = v ? ((i % 5) - 2) * 0.159 + 0.055 * (b.rand() - 0.5) : 0.339 * rad * Math.cos(a)
    const z = v ? ((Math.floor(i / 5) % 5) - 2) * 0.141 + 0.09 * (b.rand() - 0.5) : 0.332 * rad * Math.sin(a)
    const h = y(x) + 0.083 + 0.063 * Math.sin(a * 3) + 0.059 * b.rand() - (v ? 0 : 0.089 * rad)
    const hue = ['#527855', '#779248', '#558052', '#8ca358'][Math.floor(b.rand() * 4)]
    b.ball(x, h, z, 0.09 + 0.051 * b.rand(), 0.068, 0.103, hue, 0.18)
    spray(b, x, h + 0.046, z, a, 0.132, i % 2 ? '#789e51' : '#9fb55d', 6)
    if (v === 2 && Math.abs(x) < 0.11) continue
    const len = 0.172 + 0.284 * b.rand()
    raceme(b, x, h - 0.028, z, len, a)
    if (i % 3 === 0) spray(b, x, h - 0.02, z, a + 1, 0.144, '#537f3a', 4)
    if (i % 2 === 1) raceme(b, x + 0.073 * Math.sin(a), h - 0.012, z + 0.064 * Math.cos(a), len * 0.71, a + 0.3)
  }
}
function reeds(b, v) {
  for (let i = 0; i < 34; i++) {
    const a = i * 2.39996,
      r = 0.287 * Math.sqrt(b.rand())
    const root = offset([0, 0, 0], a, r, 0)
    const h = 0.31 + b.rand() * [0.281, 0.37, 0.302][v],
      sway = [-0.065, 0.03, 0.093][v]
    const at = (t) => [root[0] + t * t * sway, h * t, root[2] + Math.sin(a) * t * 0.042]
    const c = v === 2 ? '#b98c52' : '#75894e'
    b.beam(root, at(0.6), 0.007, c, 0.005, 3)
    b.beam(at(0.6), at(1), 0.005, c, 0.003, 3)
    for (let k = 0; k < 5; k++)
      blade(
        b,
        at(0.1 + k * 0.143),
        a + k * 2.49,
        0.135,
        0.062 + 0.09 * b.rand(),
        0.067,
        0.018,
        v === 2 ? (k % 2 ? '#d3a45a' : '#a58442') : k % 2 ? '#678f48' : '#9da654',
      )
    if (i % 3 === 0 || (!v && i % 2)) continue
    const hue = ['#bbb777', '#ffefcf', '#deb57e'][v]
    const tip = (t) =>
      offset(
        at(1),
        v ? 0.08 : 3,
        [0.094, 0.071, 0.107][v] * t * t,
        (v === 1 ? 0.246 : 0.205) * t - 0.029 * t * t,
      )
    seasonal(b, 'reeds', at(1), () => {
      b.path([tip(0), tip(0.5), tip(1)], '#aea176')
      for (let j = 0; j < 16; j++) {
        const t = j / 16
        blade(b, tip(t), j * 2.4, 0.044 * (1 - t) + 0.009, 0.08 - 0.031 * t, 0.009, 0.012, hue)
      }
    })
  }
}
export function specimen(b, t, v, baseTree) {
  if (!['pine', 'peach', 'plum', 'crabapple'].includes(t)) return drawPlant(b, t, v, baseTree)
  // These trees have long, seed-dependent branches. Keep their full height
  // and only narrow the canopy if its outer sprays reach the next lot.
  const faces = b.v.length,
    lines = b.l.length,
    marks = b.blooms?.length ?? 0,
    curves = b.curves.length
  drawPlant(b, t, v, baseTree)
  const [x, , z] = b.origin,
    edge = 0.494 * b.scale
  let radius = edge
  for (const [coords, start] of [
    [b.v, faces],
    [b.l, lines],
  ])
    for (let j = start; j < coords.length; j += 3)
      radius = Math.max(radius, Math.abs(coords[j] - x), Math.abs(coords[j + 2] - z))
  if (radius === edge) return
  const k = edge / radius
  const fit = (p, i) => {
    p[i] = x + (p[i] - x) * k
    p[i + 2] = z + (p[i + 2] - z) * k
  }
  for (let j = faces; j < b.v.length; j += 3) fit(b.v, j)
  for (let j = lines; j < b.l.length; j += 3) fit(b.l, j)
  for (let i = marks; i < (b.blooms?.length ?? 0); i++) fit(b.blooms[i].anchor, 0)
  for (let j = curves; j < b.curves.length; j++) {
    const curve = b.curves[j]
    fit(curve, 2)
    curve[5] *= k
    curve[7] *= k
  }
}
function drawPlant(b, t, v, baseTree) {
  if (['peony', 'chrysanthemum', 'narcissus', 'camellia', 'loquat'].includes(t)) return gardenFlower(b, t, v)
  if (t === 'reeds') return reeds(b, v)
  if (t === 'wisteria') return wisteria(b, v)
  if (t === 'cedar') return ancientCypress(b, v)
  if (t === 'bamboo') return bamboo(b, v)
  if (t === 'plum') return orchard(b, t, v)
  const one = () => {
    if (t === 'crabapple') orchard(b, t, v)
    else if (t === 'osmanthus') b.finish(5, () => shadeTree(b, t, v))
    else if (t === 'banana') b.finish(5, () => banana(b, v))
    else if (t === 'maple' || t === 'ginkgo') shadeTree(b, t, v)
    else baseTree(b, t)
  }
  if (t === 'crabapple' && v !== 1) return one()
  if (v === 1 && t !== 'rock') {
    b.at(-0.152, 0, 0.117, 0.67, 0.622, one)
    b.at(0.116, 0, -0.095, 2.261, 0.735, one)
  } else if (v === 1) {
    b.at(-0.159, 0, 0.124, 0.7, 0.781, one)
    b.at(0.18, 0, -0.134, 2.28, 0.94, one)
  } else if (v === 2 && t !== 'banana') {
    if (t === 'rock') {
      b.at(0.041, 0, -0.055, 0.19, 1.32, one)
      b.at(0.159, 0, 0.108, -0.52, 0.55, one)
      const x = -0.163,
        z = -0.016
      for (let i = 0; i < 11; i++) {
        const a = i * 2.39
        b.ball(
          x + 0.068 * Math.sin(a),
          0.893 + 0.024 * Math.cos(2 * a),
          z + 0.048 * Math.cos(a),
          0.041,
          0.022,
          0.038,
          i % 3 ? '#65824e' : '#9baa59',
        )
      }
      for (const a of [0, 1, 2]) spray(b, x, 0.916, z, a, 0.118, a % 2 ? '#899249' : '#476446', 6)
      return
    }
    // The trunk leans from ground level. Move its ink and normal centres
    // with the vertices, including when the plot faces the opposite bank.
    const first = b.v.length,
      line = b.l.length,
      marks = b.blooms?.length ?? 0,
      curve = b.curves.length
    b.at(-0.135, 0, 0, 0.36, 0.936, one)
    const shift = (coords, j) => {
      const dx = Math.min(0.2 * b.scale, Math.max(0, coords[j + 1] - b.origin[1]) * 0.289)
      coords[j] += b.cos * dx
      coords[j + 2] -= b.sin * dx
    }
    for (let j = first; j < b.v.length; j += 3) shift(b.v, j)
    for (let j = line; j < b.l.length; j += 3) shift(b.l, j)
    for (let i = marks; i < (b.blooms?.length ?? 0); i++) shift(b.blooms[i].anchor, 0)
    for (let j = curve; j < b.curves.length; j++) shift(b.curves[j], 2)
  } else one()
}
