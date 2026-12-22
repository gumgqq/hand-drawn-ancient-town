import { TAU } from './ink.js'
import { paintedPeak, terrace, terraceProfile, verge } from './terraces.js'
import { terrainLot, zAt } from './world.js'
import { hash, land, hasRiver, grade, peakHeight, bounds, SNOW, AUTUMN, CLIFF } from './land.js'
import { roots } from './botany.js'

// Short, layered fans of needles. The dark underside is visible from
// street level while the tips break the silhouette at the skyline.
function needles(b, x, y, z, radius, phase, small) {
  const n = small ? 9 : 14
  const ground = [x, y - radius * 0.26, z],
    tip = [x, y + radius * 0.44, z]
  const fan = []
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n + phase
    const r = radius * (0.76 + b.rand() * 0.39)
    fan.push([x + Math.cos(a) * r, y + radius * (b.rand() - 0.5) * 0.29, z + Math.sin(a) * r * 0.89])
  }
  const up = fan.map(([u, h, v]) => [
    x + 0.64 * (u - x),
    h + radius * (0.19 + 0.19 * b.rand()),
    z + 0.63 * (v - z),
  ])
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    b.tri(ground, fan[j], fan[i], '#234f46')
    b.quad(fan[i], up[i], up[j], fan[j], i % 3 ? '#346654' : '#29594c', 0.86 + b.rand() * 0.32)
    b.tri(up[i], tip, up[j], i % 4 ? '#537b59' : '#779363')
    if (small && i % 2) continue
    const [u, h, v] = fan[i]
    for (let k = 0; k < (small ? 1 : 3); k++) {
      const a = phase + (TAU * i) / n + (k - 1) * 0.55
      const f = radius * (0.28 + 0.38 * b.rand()),
        dx = Math.cos(a) * f,
        dz = Math.sin(a) * f
      b.tri(
        up[i],
        [u + dx * 0.4, h + f * 0.28, v + dz * 0.4],
        [u - dz * 0.22, h - f * 0.21, v + dx * 0.22],
        k === 1 ? '#335f50' : '#5c855d',
      )
    }
  }
}

export function oldPine(b, small = false) {
  const tilt = (b.rand() - 0.5) * 0.27
  const limb = [
    [0, 0, 0],
    [-0.05, 0.28, 0.03],
    [0.042, 0.52, 0.018],
    [tilt - 0.04, 0.71, -0.05],
    [tilt + 0.047, 0.9, 0.012],
    [tilt + 0.018, 1.05, 0.03],
  ]
  if (!small) roots(b)
  for (let i = 0; i < 5; i++) {
    const r = 0.061 - 0.0097 * i
    b.beam(limb[i], limb[i + 1], r, i % 2 ? '#644532' : '#59402d', r - 0.008, small ? 4 : 6)
  }
  b.finish(5, () => {
    const n = small ? 6 : 9
    const offset = b.rand() * TAU
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1),
        a = offset + i * 2.39
      const start = limb[1 + Math.floor(t * 3)]
      const reach = (1 - t ** 2) * (0.24 + 0.087 * b.rand())
      const x = start[0] * 0.79 + reach * Math.sin(a),
        z = reach * Math.cos(a),
        y = 0.47 + 0.598 * t + b.rand() * 0.059
      const elbow = [x * 0.75, y - 0.094, z * 0.76]
      b.beam(start, elbow, 0.023, '#523625', 0.015, 4)
      b.beam(elbow, [x, y, z], 0.015, '#775238', 0.006, 4)
      needles(b, x, y, z, (small ? 0.195 : 0.156) + 0.057 * b.rand(), a, small)
      if (!small || i === n - 1)
        needles(b, x + 0.104 * Math.cos(a), y + 0.061, z - 0.104 * Math.sin(a), 0.126, a + 0.6, small)
    }
  })
}

const stone = {
  0: ['#4a5848', '#656d61', '#858679', '#aba88f', '#486547'],
  2: ['#3c5852', '#526c61', '#779485', '#96a88b', '#466c59'],
  1: ['#405956', '#627e72', '#839a83', '#a2b28a', '#567959'],
  [CLIFF]: ['#384c4b', '#566f69', '#70867c', '#92a894', '#4a694b'],
  [SNOW]: ['#576378', '#748ca0', '#92a7ba', '#dbe7ed', '#f9faf1'],
  [AUTUMN]: ['#794138', '#9c5542', '#c3774f', '#dc986a', '#969052'],
}

// Continuous rings share their vertices across neighbouring rock faces.
// Faults displace the entire contour. Smaller ridges vary independently
// along the same contour, so a side view has as much relief as the front.
function crag(b, seed, height, w, d, main, kind) {
  const ice = kind === SNOW,
    red = kind === AUTUMN
  const colors = stone[kind] ?? stone[1]
  const rnd = (n) => hash(seed, n)
  const axis = rnd(1) * TAU,
    dx = (rnd(9) - 0.5) * 0.46 * w,
    dz = (rnd(20) - 0.5) * 0.39 * d
  const n = main ? 16 : 10
  const profile = ice
    ? [
        [0, 1.19],
        [0.22, 1.03],
        [0.39, 0.89],
        [0.48, 0.77],
        [0.64, 0.62],
        [0.77, 0.44],
        [0.866, 0.29],
        [0.93, 0.13],
      ]
    : red
      ? [
          [0, 1.2],
          [0.23, 1],
          [0.27, 0.84],
          [0.54, 0.7],
          [0.57, 0.77],
          [0.66, 0.66],
          [0.79, 0.53],
          [0.89, 0.57],
          [0.98, 0.49],
        ]
      : [
          [0, 1.19],
          [0.18, 1],
          [0.33, 0.89],
          [0.39, 0.71],
          [0.61, 0.67],
          [0.72, 0.52],
          [0.76, 0.57],
          [0.92, 0.37],
          [0.989, 0.22],
        ]
  const last = profile.length - 1
  const bands = profile.map(([t, rad], j) => {
    const bend = Math.sin(6 * t + axis) * t * (1 - t)
    const row = []
    for (let i = 0; i < n; i++) {
      const a = axis + (TAU * (i + 0.3 * rnd(i + 67))) / n + 0.073 * Math.sin(5 * t)
      const width = (rad + 0.11 * bend) * (0.7 + 0.44 * rnd(30 + i) + 0.23 * rnd(178 * i + j))
      const notch = (rnd(i + 90) - 0.5) * 0.69 + (rnd(202 + i * 51 + j) - 0.5) * 0.31
      const rough = red ? 0.047 : ice ? 0.176 : 0.102
      const y = j === 0 ? -0.026 : height * (t + rough * notch * (j === last ? 0.36 : 1))
      row.push([w * width * Math.cos(a) + dx * t + w * bend * 0.36, y, d * width * Math.sin(a) + dz * t])
    }
    return row
  })
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n
    const tone = rnd(23 + i)
    const snowLine = 2 + Math.floor(rnd(156 + i) * 3)
    for (let j = 0; j < last; j++) {
      const a = bands[j][i],
        c = bands[j][k],
        u = bands[j + 1][i],
        v = bands[j + 1][k]
      const layer = red && (j === 1 || j === 5 || j === 7)
      let col = colors[tone > 0.63 ? 2 : 1]
      if (ice && j >= snowLine) col = j === snowLine ? colors[3] : colors[4]
      else if (!ice && j === last - 1 && rnd(178 + i) > 0.42) col = red ? colors[3] : colors[4]
      else if (layer) col = colors[3]
      else if (j === 0 || tone < 0.18) col = colors[tone > 0.5 ? 1 : 0]
      const gain = 0.88 + 0.18 * rnd(i + 11 * j)
      b.tri(a, u, c, col, gain)
      b.tri(c, u, v, col, gain + 0.13)
      if (layer || (!ice && j === 2 && i % 3 === 0)) b.line(u, v, red ? '#8b503c' : '#506452')
      if ((j < 3 || !red) && tone < 0.36 && !(ice && j >= snowLine)) {
        b.line(a, u, colors[0])
        if (main && j % 2 === 0)
          b.tri(
            a,
            u,
            [a[0] * 0.87 + c[0] * 0.13, a[1] * 0.87 + c[1] * 0.13, a[2] * 0.87 + c[2] * 0.13],
            colors[0],
          )
      }
    }
    b.tri(
      bands[last][i],
      [dx, height, dz],
      bands[last][k],
      ice ? colors[4] : colors[red ? 3 : 4],
      0.86 + 0.29 * rnd(124 + i),
    )
  }
  return [dx, height, dz]
}

// Preserve the rock folds and their ink outlines as the foot of each
// outcrop contracts to fit the terrain. Only snow saddles join two plots.
export function mountain(b, x, r, height) {
  if (paintedPeak(x, r)) {
    const points = terrace(b, x, r, true)
    // Jingshan's five summits carry their own pavilions and pines.
    if (land.city === 'shuntian' && r === -11 && Math.abs(x) <= 2) return
    const seed = x * 53 + r * 67
    if (hash(seed, 3) > 0.46) {
      const i = 3 + Math.round(2 * hash(seed, 2)),
        j = 3 + Math.round(2 * hash(seed, 7))
      const [u, y, v] = points[i][j].pos
      b.at(u, y - 0.033, v, hash(seed, 55) * TAU, 0.24 + 0.16 * hash(seed, 23), () => oldPine(b, true))
    }
    return
  }
  const h = grade(x, r),
    z = zAt(x, r)
  const v0 = b.v.length,
    l0 = b.l.length,
    c0 = b.curves.length
  const saddle = {}
  b.at(x, h, z, 0, 1, () => outcrop(b, x, r, height, saddle))
  const profile = terraceProfile(x, r)
  const straight = Math.abs(r) > 6 && !hasRiver()
  const limit = (t) =>
    Math.abs(t) <= 0.3 ? t : Math.sign(t) * (0.3 + 0.165 * Math.tanh((Math.abs(t) - 0.3) / 0.165))
  function fit(buffer, i) {
    const across = buffer === b.v && i >= saddle.start && i < saddle.end
    const u = across ? buffer[i] - x : limit(buffer[i] - x)
    const v = limit(buffer[i + 2] - z)
    buffer[i] = x + u
    buffer[i + 2] = straight ? r + v : zAt(x + u, r + verge(r, v))
    if (!across && buffer[i + 1] < h) buffer[i + 1] += profile(u, v) - h
  }
  for (let i = v0; i < b.v.length; i += 3) fit(b.v, i)
  for (let i = l0; i < b.l.length; i += 3) fit(b.l, i)
  for (let i = c0; i < b.curves.length; i++) fit(b.curves[i], 2)
}

// Each summit has a dominant fold, sloped shoulders and short buttresses.
function outcrop(b, x, r, height, saddleRange) {
  const kind = land.kind,
    red = kind === AUTUMN,
    ice = kind === SNOW
  const salt = x * 53 + r * 119
  const towards = -Math.sign(r)
  const top = crag(b, salt, height, 0.49, 0.44, true, kind)
  // A saddle joins neighbouring snow peaks only over reserved mountain
  // plots. The ridge cannot run across a road, house or empty building lot.
  if (ice && x < bounds.max && terrainLot(x + 1, r) && peakHeight(x + 1, r) && !paintedPeak(x + 1, r)) {
    saddleRange.start = b.v.length
    const next = peakHeight(x + 1, r),
      delta = grade(x + 1, r) - grade(x, r)
    const other = (x + 1) * 53 + r * 119
    const end = [
      1 + (hash(other, 9) - 0.5) * 0.46 * 0.49,
      delta + next,
      (hash(other, 20) - 0.5) * 0.39 * 0.44,
    ]
    const saddle = 0.78 + 0.13 * hash(salt, 276)
    for (const sign of [-1, 1]) {
      let prev
      for (let i = 0; i <= 10; i++) {
        const t = i / 10
        const blend = (a, b) => a + (b - a) * t
        const level = 1 - Math.sin(t * Math.PI) * (1 - saddle + 0.052 * hash(salt + 46, i))
        const ridge = blend(height, next) * level + delta * t
        const u = blend(top[0], end[0]),
          v = blend(top[2], end[2]) + 0.103 * Math.sin(t * 6.28)
        const row = [[u, ridge, v]]
        for (let j = 1; j <= 4; j++) {
          const f = j / 4,
            rough = hash(salt + 71 * i, j + sign * 7) - 0.5
          row.push([
            u + 0.113 * rough,
            blend(ridge, delta * t - 0.056, f) + rough * 0.18,
            v + sign * (0.455 + rough * 0.134) * f,
          ])
        }
        if (prev)
          for (let j = 0; j < 4; j++) {
            const tint = stone[SNOW][j === 0 ? 4 : j === 1 && i % 3 ? 3 : 2]
            b.quad(prev[j], row[j], row[j + 1], prev[j + 1], tint, 0.94 + 0.16 * hash(salt + i, j))
          }
        prev = row
      }
    }
    saddleRange.end = b.v.length
  }
  for (const side of [-1, 1]) {
    const k = salt + side * 11
    const ledge = height * (0.29 + 0.51 * hash(k, 74))
    b.at(side * 0.305, 0, -0.11 * towards, 0, 1, () => {
      const tip = crag(b, k, ledge, 0.269, 0.335, false, kind)
      if (!ice && hash(k, 47) > 0.52)
        b.at(tip[0], tip[1] - 0.026, tip[2], hash(k, 32) * TAU, 0.32, () => oldPine(b, true))
    })
    b.at(side * 0.238, 0, towards * 0.26, 0.25, 1, () =>
      crag(b, k + 4, height * (0.125 + 0.21 * hash(k, 39)), 0.238, 0.168, false, kind),
    )
  }
  if (!ice && hash(salt, 73) > (red ? 0.61 : 0.38)) {
    b.at(top[0], top[1] - 0.023, top[2], hash(salt, 99) * TAU, 0.28 + 0.21 * hash(salt, 40), () =>
      oldPine(b, true),
    )
  }
  const fall = kind === CLIFF && Math.abs(x) === 5 && r < 0 && height > 1
  if (fall) {
    const pt = (t, u) => [
      0.03 * Math.sin(7 * t) + u * (0.087 + 0.11 * t),
      height * (0.64 - 0.633 * t),
      0.253 + 0.27 * Math.sqrt(t) + 0.009 * Math.sin(8 * u + 6 * t),
    ]
    for (let i = 0; i < 12; i++) {
      const t = i / 12,
        end = (i + 1) / 12
      for (let j = -3; j < 3; j++) {
        const u = j / 3,
          v = (j + 1) / 3
        b.quad(
          pt(t, u),
          pt(end, u),
          pt(end, v),
          pt(t, v),
          ['#6f999a', '#afcfbf', '#e4ecd9', '#93c3c1', '#c6e1d1', '#7da4a5'][j + 3],
        )
      }
    }
    for (let j = -4; j <= 4; j++)
      b.ball(j * 0.05, 0.037, 0.512, 0.063, 0.025 + hash(salt, j) * 0.056, 0.065, '#d2e6d7')
  } else if (!ice && height > 0.93) b.at(0.077, -0.013, towards * 0.29, 0.2, 0.42, () => oldPine(b, true))
}
