import { terraceFoot } from './terraces.js'
import { grade } from './land.js'
import { occupant, zAt } from './world.js'

const ink = '#736459',
  cap = '#c4baa1',
  stone = '#948f7d',
  sides = [-1, 1]

function foundation(b, w, drop) {
  // Offset the stone joints, keeping the ends of each course flush with
  // the next plot. The lowest course continues under hillside terraces.
  b.box(0, -0.044 - drop, 0, w, 0.17 + drop, 0.571, stone, false)
  for (const s of sides) {
    for (let row = 0; row < 2; row++) {
      const y = 0.005 + 0.06 * row,
        z = s * 0.286
      const n = Math.max(2, Math.round(w / 0.18))
      for (let i = 0; i < n; i++) {
        const cut = (j) => w * (j === 0 ? -0.5 : j === n ? 0.5 : (j + (row ? 0.24 : -0.18)) / n - 0.5)
        const x = cut(i),
          u = cut(i + 1)
        b.quad([x, y, z], [u, y, z], [u, y + 0.06, z], [x, y + 0.06, z], stone, 0.85 + 0.31 * b.rand())
        b.line([x, y, z], [x, y + 0.06, z], ink)
      }
      b.line([-w / 2, y, z], [w / 2, y, z], ink)
    }
  }
  b.box(0, 0.124, 0, w, 0.025, 0.58, '#b1a892', false)
}

function earth(b, w, h, v) {
  const color = ['#c39c6b', '#b57650', '#cfb891'][v]
  const count = 8
  for (const s of sides) {
    const point = (u, j) => {
      const y = j / count
      const drift = Math.sin(u * Math.PI) * (0.004 * Math.sin(j * 4.1 + u * 8) + 0.002 * Math.sin(j * 2 + u))
      return [w * (u - 0.5), 0.146 + (h - 0.17) * y + drift, s * (0.273 - 0.065 * y)]
    }
    // Subtle changes in tint and height pick out successive rammed lifts.
    for (let j = 0; j < count; j++) {
      const k = 0.91 + 0.063 * Math.sin(2.72 * j) + 0.11 * b.rand()
      for (let i = 0; i < 4; i++) {
        const a = i / 4,
          d = (i + 1) / 4
        b.quad(point(a, j), point(d, j), point(d, j + 1), point(a, j + 1), color, k + 0.044 * b.rand())
        if (j === 2 || j === 5) b.line(point(a, j), point(d, j), v === 1 ? '#985a3d' : '#af8c62')
      }
    }
    for (let i = 0; i < Math.floor(w * 4); i++) {
      const x = w * (0.5 - (i + 0.5) / Math.floor(w * 4))
      for (const t of [0.28, 0.78])
        b.box(x, 0.145 + (h - 0.17) * t, s * (0.273 - 0.065 * t), 0.019, 0.015, 0.01, '#885f46', false)
    }
    const p = (y, d) => [(s * w) / 2, y, d]
    b.quad(p(0.146, -0.273), p(0.146, 0.273), p(h - 0.024, 0.208), p(h - 0.024, -0.208), color)
    b.line([-w / 2, h - 0.034, 0.235 * s], [w / 2, h - 0.034, 0.235 * s], ink)
  }
}

function tileCap(b, w, h, wide) {
  const n = Math.max(3, Math.round(w / 0.053)),
    tile = b.snow ? '#e3eae7' : wide ? '#486365' : '#555f65'
  const depth = wide ? 0.327 : 0.296
  b.part('roof', () =>
    b.finish(3, () => {
      for (const s of sides) {
        const p = (j, t, r = 0) => [w * (j / n - 0.5), h + 0.125 * (1 - t) ** 1.6 + r, t * depth * s]
        for (let j = 0; j < n; j++) {
          for (const t of [0, 0.5]) {
            const u = t + 0.5
            b.quad(p(j, t), p(j + 1, t), p(j + 1, u), p(j, u), tile, j % 2 ? 0.95 : 1.07)
            b.line(p(j, t), p(j, u), '#394340')
            b.quad(p(j, t, -0.022), p(j, u, -0.022), p(j + 1, u, -0.022), p(j + 1, t, -0.022), '#594134')
          }
          b.quad(p(j, 1), p(j + 1, 1), p(j + 1, 1, -0.022), p(j, 1, -0.022), tile, 0.71)
          b.tri(p(j + 0.16, 1), p(j + 0.5, 1, -0.017), p(j + 0.84, 1), '#938265')
        }
        for (const j of [0, n])
          for (const t of [0, 0.5])
            b.quad(p(j, t), p(j, t + 0.5), p(j, t + 0.5, -0.022), p(j, t, -0.022), ink)
      }
      b.box(0, h + 0.108, 0, w, 0.036, 0.042, b.snow ? '#edece4' : '#6f7971', false)
    }),
  )
}

export function rampart(b, w = 1, h = 0.61, drop = 0) {
  const v = b.look ?? 0
  b.part('base', () => foundation(b, w, drop))
  b.part('wall', () => {
    earth(b, w, h, v)
    b.box(0, h - 0.034, 0, w, 0.044, 0.47, cap, false)
    b.box(0, h + 0.005, 0, w, 0.019, 0.443, '#958573', false)
  })
  if (v === 0) {
    const n = Math.max(1, Math.round(w / 0.235))
    b.part('finish', () => {
      for (const s of sides) {
        b.box(0, h + 0.021, s * 0.171, w, 0.066, 0.098, '#a09478', false)
        for (let j = 0; j < n; j++) {
          const x = w * ((j + 0.5) / n - 0.5)
          b.box(x, h + 0.084, s * 0.171, (0.63 * w) / n, 0.094, 0.095, '#afa287', false)
          b.box(x, h + 0.177, s * 0.171, (0.69 * w) / n, 0.021, 0.113, b.snow ? '#e5ecea' : cap, false)
          b.line(
            [x - (0.294 * w) / n, h + 0.121, s * 0.219],
            [x + (0.294 * w) / n, h + 0.121, s * 0.219],
            ink,
          )
        }
        b.line([-w / 2, h + 0.06, s * 0.22], [w / 2, h + 0.06, s * 0.22], ink)
      }
      for (let j = 1; j < 2 * n; j++) {
        const x = w * (j / (2 * n) - 0.5)
        b.line([x, h + 0.025, -0.12], [x, h + 0.025, 0.12], ink)
      }
    })
    return
  }
  if (v === 1) {
    const n = Math.max(1, Math.round(w / 0.34))
    for (const s of sides) {
      const z = s * 0.172
      b.box(0, h + 0.024, z, w, 0.038, 0.052, '#813d2b', false)
      b.box(0, h + 0.117, z, w, 0.017, 0.024, '#993d27', false)
      b.box(0, h + 0.283, z, w, 0.044, 0.052, '#823a2a', false)
      for (let i = 0; i < n; i++) {
        const x = w * ((i + 0.5) / n - 0.5)
        b.box(x, h, z, 0.042, 0.306, 0.042, '#a33f2a', false)
        b.box(x, h + 0.237, z, 0.063, 0.038, 0.07, '#ae6b3c', false)
        b.box(x, h + 0.27, z, 0.135, 0.025, 0.099, '#753522', false)
        b.box(x, h + 0.299, z, 0.039, 0.028, 0.196, '#874228', false)
        for (const u of sides)
          b.box(x + (u * 0.29 * w) / n, h + 0.06, z, 0.012, 0.057, 0.017, '#a44e39', false)
      }
    }
    tileCap(b, w, h + 0.336, true)
  } else {
    b.box(0, h + 0.014, 0, w, 0.123, 0.398, '#e1d2ae', false)
    b.box(0, h + 0.128, 0, w, 0.031, 0.481, '#825644', false)
    for (const s of sides) {
      b.box(0, h + 0.058, 0.199 * s, w, 0.02, 0.016, '#b39062', false)
      for (let i = 0, n = Math.ceil(w / 0.117); i < n; i++)
        b.box(w * ((i + 0.5) / n - 0.5), h + 0.144, s * 0.248, 0.029, 0.032, 0.084, '#633c2d', false)
    }
    tileCap(b, w, h + 0.18, false)
  }
}

const directions = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]
export function wallLinks(map, x, r) {
  const links = []
  for (const [dx, dr] of directions) {
    const t = occupant(map, x + dx, r + dr)?.t
    if (t === 'wall' || t === 'gate' || t === 'sentry') links.push([dx, dr, t])
  }
  return links
}

// A wall owns the span between the two shared cell edges. All layers are
// mapped to the same endpoints, including the ink and the tiles on a bend.
export function joinedWall(b, x, r, links, roof) {
  const z = zAt(x, r),
    base = grade(x, r),
    drop = base - terraceFoot(x, r)
  // Extend the wall's own base down to the hill, following each turn.
  function edge([dx, dr, t]) {
    const reach = t === 'sentry' ? 0.7 : t === 'gate' ? 0.551 : 0.5
    return [dx * reach, (grade(x + dx, r + dr) - base) * reach, (zAt(x + dx, r + dr) - z) * reach]
  }
  function span(a, d, vertical) {
    const width = vertical ? d[2] - a[2] : d[0] - a[0]
    if (width < 0.02) return
    const start = b.v.length,
      line = b.l.length
    const crossSection = (end) => {
      if (!end[3]) return () => end[2]
      const offsets = new Map()
      return (side) => {
        if (!offsets.has(side)) offsets.set(side, zAt(x - side, r + end[3]) - z)
        return offsets.get(side)
      }
    }
    const left = crossSection(a),
      right = crossSection(d)
    rampart(b, width, 0.61, drop)
    for (const coords of [b.v, b.l]) {
      for (let j = coords === b.v ? start : line; j < coords.length; j += 3) {
        const t = coords[j] / width + 0.5,
          side = coords[j + 2]
        const delta = a[1] * (1 - t) + d[1] * t
        coords[j] = a[0] * (1 - t) + d[0] * t - (vertical ? side : 0)
        coords[j + 1] += coords[j + 1] < 0 ? Math.min(0, delta) : delta
        // A free return ends on a curved row, not on a constant world
        // depth. Keep linked ends on their common cross-section.
        coords[j + 2] = left(side) * (1 - t) + right(side) * t + (vertical ? 0 : side)
      }
    }
  }
  const across = !links.length || links.some(([dx]) => dx)
  if (!across || links.every(([dx]) => dx)) {
    const ends = across
      ? [
          [-0.5, 0, zAt(x - 0.5, r) - z],
          [0.5, 0, zAt(x + 0.5, r) - z],
        ]
      : [
          [0, 0, zAt(x, r - 0.48) - z, -0.48],
          [0, 0, zAt(x, r + 0.48) - z, 0.48],
        ]
    for (const link of links) ends[link[0] + link[1] > 0 ? 1 : 0] = edge(link)
    span(...ends, !across)
    return
  }
  // At an elbow or a junction each arm terminates inside a single pier.
  for (const link of links) {
    const [dx, dr] = link,
      outer = edge(link),
      inner = [dx * 0.219, 0, zAt(x + dx * 0.219, r + dr * 0.219) - z, dr * 0.219]
    if (dx + dr > 0) span(inner, outer, !dx)
    else span(outer, inner, !dx)
  }
  const start = b.v.length,
    line = b.l.length,
    curves = b.curves.length
  b.part('base', () => b.box(0, -drop, 0, 0.67, 0.136 + drop, 0.67, stone, false, 4))
  b.part('wall', () => {
    b.box(0, 0.125, 0, 0.608, 0.54, 0.608, '#ae9977', false)
    b.box(0, 0.626, 0, 0.654, 0.059, 0.654, cap)
    for (const s of sides)
      for (const u of sides) b.box(s * 0.273, 0.129, u * 0.273, 0.079, 0.504, 0.079, '#b1a48b', false)
  })
  if (!b.look) {
    for (const s of sides)
      for (const u of sides) b.box(s * 0.23, 0.684, u * 0.23, 0.164, 0.137, 0.164, cap, false)
  } else {
    b.box(0, 0.684, 0, 0.562, 0.287, 0.562, '#98563d', false)
    roof(b, 0.966, 0.819, 0.819, 0.221, 0, '#526663')
  }
  // Fit only the corner pier here. The arms were already placed above.
  const place = (points, i) => {
    points[i + 2] = zAt(x + points[i], r + points[i + 2]) - z
  }
  for (let i = start; i < b.v.length; i += 3) place(b.v, i)
  for (let i = line; i < b.l.length; i += 3) place(b.l, i)
  for (let i = curves; i < b.curves.length; i++) place(b.curves[i], 2)
}
