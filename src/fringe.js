import { seasonal } from './phenology.js'
import { TAU } from './ink.js'
import { land, hash, bounds, CLIFF, CAPITAL, SNOW, AUTUMN, MARSH, PORT } from './land.js'
import { oldPine } from './relief.js'
import { blossom } from './botany.js'

// Small outcrops drawn with a broken rim rather than a spherical silhouette.
function outcrop(b, x, y, z, w, h, d, tint, turf) {
  const n = 9,
    rings = []
  for (let i = 0; i < n; i++) {
    const a = (TAU * (i + b.rand() * 0.33)) / n
    const u = w * Math.cos(a),
      v = d * Math.sin(a),
      r = 0.65 + 0.35 * b.rand()
    rings.push([
      [x + u, y - 0.04, z + v],
      [x + u * r, y + h * (0.28 + 0.33 * b.rand()), z + v * r],
      [x + u * 0.44 * r, y + h * (0.69 + 0.29 * b.rand()), z + v * 0.46 * r],
    ])
  }
  for (let i = 0; i < n; i++) {
    const a = rings[i],
      c = rings[(i + 1) % n]
    b.quad(a[0], a[1], c[1], c[0], tint, 0.78)
    b.quad(a[1], a[2], c[2], c[1], tint, 0.88 + 0.25 * b.rand())
    b.tri(a[2], [x, y + h, z], c[2], turf ?? tint, 1.08)
  }
}

// A narrow non-navigable ditch outside the rampart. The banks meet at
// mitred corners and the earth approaches line up with all six exits.
export function moat(b) {
  const { center, min, max } = bounds
  const n = (max - min) / 2
  for (let turn = 0; turn < 4; turn++)
    b.at(center, 0, center, (turn * Math.PI) / 2, 1, () => {
      // The moat follows the grid's half-cell offset. The imperial axis
      // and the two public avenues retain their original world coordinates.
      const origin = turn === 1 || turn === 2 ? center : -center
      const runs = turn % 2 ? [origin - 2.1, origin + 2.1] : [origin]
      const bands = [0.55, 0.68, 0.76, 1.027, 1.28, 1.37, 1.46]
      const levels = [0.006, 0.064, 0.014, 0.014, 0.014, 0.052, 0.006]
      const colors = ['#b29862', '#c9bc8d', '#66948a', '#749f92', '#cbba84', '#a49f64']
      const count = (n + 1) * 4
      const pt = (i, j) => {
        const u = i / count,
          t = n + bands[j] + 0.031 * Math.sin(i * 1.72 + j + turn) * Math.sin(u * Math.PI)
        return [t * (2 * u - 1), levels[j], t]
      }
      for (let i = 0; i < count; i++) {
        for (let j = 0; j < colors.length; j++) {
          const band = () =>
            b.quad(
              pt(i, j),
              pt(i, j + 1),
              pt(i + 1, j + 1),
              pt(i + 1, j),
              colors[j],
              1 + 0.035 * Math.sin(i * 0.73),
            )
          if (j === 2 || j === 3) b.finish(4, band)
          else band()
        }
        const [x] = pt(i, 3)
        if (runs.some((c) => Math.abs(x - c) < 0.78)) continue
        if (hash(i, turn) < 0.18) rushes(b, x, n + 1.279, 0.34, 4)
      }
      for (const x of runs) {
        const mid = n + 1.09
        b.box(x, 0, mid, 0.804, 0.075, 0.94, '#b29668', false)
        b.box(x, 0.075, mid, 0.706, 0.009, 0.945, '#e2c993', false)
        for (const d of [-1, 1]) {
          const a = mid + 0.47 * d,
            c = a + (d < 0 && turn % 2 === 0 ? 0.12 : 0.26) * d
          b.quad(
            [x - 0.353, 0.084, a],
            [x + 0.353, 0.084, a],
            [x + 0.353, 0.006, c],
            [x - 0.353, 0.006, c],
            '#e2c993',
          )
        }
      }
    })
}
// Keep the buildable plots and the two public avenues open. Group groves
// around the lower hills and leave gaps where the road reaches the edge.
export function outskirts(b, s, across) {
  const { min, max } = bounds,
    k = land.kind,
    walled = ['shuntian', 'daming'].includes(land.city)
  const snow = k === SNOW,
    autumn = k === AUTUMN,
    mountain = snow || autumn || k === CLIFF || k === 1
  const high = across && s < 0
  const colors = snow
    ? ['#a4b5bf', '#d5e0e2']
    : autumn
      ? ['#b89565', '#cbad71']
      : mountain
        ? ['#829373', '#91aa6e']
        : k === 3
          ? ['#c2ae69', '#cec074']
          : ['#94a56e', '#a6b675']
  const limit = s < 0 ? -min : max,
    sign = across ? s : s * 13
  for (let i = min; i <= max; i++) {
    const strength =
      (0.5 + 0.5 * Math.cos(i * 0.9 + hash(sign, 26) * TAU + hash(i, sign + 19) * 1.67)) * 0.68 +
      0.32 * hash(i, sign)
    if (strength < 0.25 || (!across && Math.abs(Math.abs(i) - 2) < 1)) continue
    const t = i + hash(i, sign) * 0.36
    if (walled && (across ? Math.abs(i) < 2 : Math.abs(Math.abs(i) - 2) < 2)) continue
    const edge =
      limit +
      (walled ? 2.23 + hash(i, sign + 53) * 0.1 : 1.48 + hash(i, sign + 53) * 0.46 + (max - limit) * 0.5)
    const x = across ? t : edge * s,
      z = across ? edge * s : t
    const elevation = (high ? 0.57 : 0.31) * (mountain ? 1.6 : 1) * strength
    const along = 0.44 + 0.86 * hash(i, sign + 88)
    outcrop(
      b,
      x,
      0,
      z,
      across ? along : 0.61 + strength * 0.3,
      elevation,
      across ? 0.61 + strength * 0.3 : along,
      ...colors,
    )
    if (strength > 0.44)
      for (let j = 0; j < 4; j++) {
        const a = hash(i + 69 * j, sign - 87) * TAU
        const u = x + Math.cos(a) * (across ? along : 0.69),
          v = z + Math.sin(a) * (across ? 0.69 : along)
        const size = 0.085 + 0.181 * hash(i - j, sign + 32)
        outcrop(b, u, 0, v, size, size * (0.48 + 0.48 * strength), size * 0.67, colors[0], colors[1])
      }
    for (let j = 0; j < 2 + Math.floor(strength * 2); j++) {
      const a = j * 2.41 + t,
        u = x + 0.51 * Math.cos(a),
        v = z + 0.45 * Math.sin(a)
      if (j !== 0 && hash(sign + i, j) > 0.52) {
        outcrop(b, u, 0.02, v, 0.26 + strength * 0.23, elevation * 0.68, 0.36, colors[0], colors[1])
        continue
      }
      if (j === 0 && strength < 0.39) continue
      const scale = (0.47 + 0.52 * hash(i - j, sign + j)) * (high ? 1.44 : 1)
      const root = elevation * 0.47
      b.beam([u, 0, v], [u, root + 0.031, v], 0.051 * scale, '#64533c', 0.035 * scale, 5)
      b.at(u, root, v, a, scale, () => {
        if (mountain || (k === CAPITAL && j === 0)) oldPine(b, true)
        else shrub(b, k === 3)
      })
    }
  }
}

export function shrub(b, yellow = false) {
  const c = yellow ? ['#717f3c', '#9caa48', '#b6b654'] : ['#426e51', '#649355', '#839f55']
  if (bounds.count > 33) {
    // On open land there can be hundreds of these shrubs. Keep the
    // uneven outline and lit leaf tips with six overlapping sprays.
    b.beam([0, 0, 0], [0.018, 0.51, 0], 0.041, '#685135', 0.013, 4)
    for (let i = 0; i < 6; i++) {
      const angle = i * 2.4
      const x = 0.169 * Math.cos(angle),
        z = 0.169 * Math.sin(angle),
        y = 0.286 + i * 0.058
      const first = b.v.length
      const crown = [x, y + 0.153, z],
        base = [0, y - 0.204, 0]
      const edge = []
      for (let j = 0; j < 8; j++) {
        const a = angle + (TAU * j) / 8
        const reach = 0.16 + 0.067 * b.rand()
        edge.push([x + reach * Math.cos(a), y - 0.031 + 0.091 * b.rand(), z + reach * Math.sin(a)])
      }
      for (let j = 0; j < 8; j++) {
        const p = edge[j],
          q = edge[(j + 1) % 8]
        b.tri(base, p, q, c[i % 3], 0.74)
        b.tri(crown, q, p, c[i % 3], 0.92 + 0.23 * b.rand())
        if (j % 2 === 0) b.tri(p, [p[0] + 0.047, y + 0.126, p[2] - 0.024], q, c[(i + j + 1) % 3])
      }
      b.round(first, x, y, z, 0.205, 0.17, 0.22, 0.6)
    }
    return
  }
  b.beam([0, 0, 0], [0.032, 0.44, 0], 0.046, '#685135', 0.013, 5)
  for (let i = 0; i < 6; i++) {
    const x = 0.17 * Math.cos(i * 2.39),
      z = 0.17 * Math.sin(i * 2.39),
      y = 0.28 + i * 0.056
    b.beam([0.019, 0.15 + i * 0.037, 0], [x, y, z], 0.018, '#705238', 0.007, 4)
    b.ball(x, y, z, 0.205, 0.17, 0.22, c[i % 3], 0.29)
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4 + i,
        u = x + 0.163 * Math.cos(a),
        v = z + 0.164 * Math.sin(a)
      b.tri(
        [u - 0.052, y + 0.031, v],
        [u + 0.071, y + 0.101, v + 0.036],
        [u + 0.009, y + 0.112, v - 0.068],
        c[(i + j) % 3],
      )
    }
  }
}

function rushes(b, x, z, h, amount) {
  for (let k = 0; k < amount; k++) {
    const u = x + 0.183 * (b.rand() - 0.5),
      v = z + 0.135 * (b.rand() - 0.5)
    const y = h * (0.57 + 0.62 * b.rand()) - 0.157
    const sway = b.rand() * 0.111
    const tone = k % 3 === 0 ? '#a3a951' : '#648054'
    b.tri([u - 0.012, -0.16, v], [u + 0.014, -0.16, v + 0.01], [u + sway, y, v + 0.04], tone)
    b.tri([u, -0.16, v - 0.014], [u, -0.16, v + 0.013], [u - sway * 0.8, y - 0.043, v - 0.06], '#7a944f')
    if (k % 5 === 0) {
      b.beam(
        [u + sway * 0.93, y - 0.027, v + 0.038],
        [u + sway * 1.13, y + 0.057, v + 0.041],
        0.014,
        '#97643d',
        0.007,
        4,
      )
    }
  }
}

// Foreshore details stay outside the central passage and the coastal
// route followed by the larger boats.
export function shoal(b, x, z, s) {
  const k = land.kind
  const reach = s < 0 ? -bounds.min : bounds.max
  if (Math.abs(z) > reach + 1.19 || Math.abs(z) < 3.23 || k === CAPITAL || k === PORT) return
  const wet = k === 2 || k === MARSH
  const seed = hash(x, z)
  if (seed > (wet ? 0.54 : 0.29)) return
  const ice = k === SNOW
  if (!ice && wet) rushes(b, x, z, 0.31 + seed * 0.25, 13)
  if (!wet || seed < 0.23)
    for (let j = 0; j < 3; j++) {
      const a = hash(x + j, z - 2),
        r = 0.086 + 0.146 * a
      outcrop(
        b,
        x + 0.195 * (j - 1),
        -0.15,
        z + s * 0.142 * a,
        r,
        r * (0.69 + seed),
        r * 0.87,
        ice ? '#91a3ad' : k === AUTUMN ? '#a57753' : '#7e897b',
        ice ? '#cfdfdf' : undefined,
      )
    }
  if (wet && seed < 0.35) {
    for (let j = 0; j < 7; j++) {
      const u = x + (b.rand() - 0.5) * 0.44,
        v = z + s * (0.15 + 0.32 * b.rand())
      if (Math.abs(v) > reach + 1.42) continue
      const y = -0.142 + b.rand() * 0.019
      const a = j * 2.39,
        radius = 0.056 + b.rand() * 0.062
      const petal = (k) => [
        u + Math.cos(a + (TAU * k) / 10) * radius,
        y + 0.019,
        v + Math.sin(a + (TAU * k) / 10) * radius,
      ]
      for (let k = 0; k < 9; k++)
        b.tri([u, y, v], petal(k), petal(k + 1), j % 3 ? '#608b57' : '#93a751', 0.9 + 0.18 * b.rand())
      if (j === 1)
        seasonal(b, 'lotus', [u, y + 0.032, v], () => blossom(b, u, y + 0.032, v, 0.058, '#f6ac9f'))
    }
  }
}

// Ebonised timber, a narrow inlay and corner fittings. All decoration
// stays below the waterline, outside the selectable city.
export function plinth(b, w, d) {
  b.box(0, -0.527, 0, w - 0.06, 0.309, d - 0.06, '#703e2c', false)
  b.box(0, -0.512, 0, w - 0.012, 0.05, d - 0.012, '#563327', false)
  b.box(0, -0.446, 0, w - 0.048, 0.013, d - 0.048, '#cf9e59', false)
  b.box(0, -0.288, 0, w - 0.032, 0.053, d - 0.032, '#b78146', false)
  b.box(0, -0.243, 0, w + 0.014, 0.072, d + 0.014, '#56372e', false)
  b.box(0, -0.186, 0, w + 0.018, 0.019, d + 0.018, '#e1b56f', false)
  for (let j = 0; j < 4; j++)
    b.at(0, 0, 0, (j * TAU) / 4, 1, () => {
      const edge = (j % 2 ? w : d) * 0.5 - 0.007
      for (const s of [-1, 1]) {
        const x = s * ((j % 2 ? d : w) * 0.5 - 0.162)
        b.box(x, -0.458, edge, 0.289, 0.163, 0.021, '#b88546', false)
        b.box(x - s * 0.177, -0.416, edge, 0.082, 0.071, 0.017, '#bf8f58', false)
        for (const off of [-0.092, 0.092])
          b.ball(x + off, -0.38, edge + 0.017, 0.018, 0.018, 0.009, '#785033')
      }
    })
}
