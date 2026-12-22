import { TAU, tone } from './ink.js'
import { masonryAxis, standOnPlinth } from './lotFit.js'

const sides = [-1, 1]
const stone = '#d2c3a4',
  clay = '#b88b64',
  umber = '#73503a',
  red = '#a3432a',
  timber = '#683324'
const oct = Math.tan(Math.PI / 8)

// Three treads, with the upper landing formed by the coping itself.
function stairs(b, h, side) {
  const run = (0.492 - 0.41) / 3
  const course = (i) => {
    const z = side * (0.492 - i * run)
    const center = masonryAxis(b, z)
    return (x, y) => [center + x, y, z]
  }
  const front = course(0)
  let a = front
  for (let i = 0; i < 3; i++) {
    const d = course(i + 1),
      lo = (h * i) / 4,
      hi = (h * (i + 1)) / 4
    b.quad(a(-0.135, lo), a(0.135, lo), a(0.135, hi), a(-0.135, hi), '#af9e82')
    b.quad(a(-0.135, hi), a(0.135, hi), d(0.135, hi), d(-0.135, hi), stone)
    b.line(a(-0.135, hi), a(0.135, hi), '#96826b')
    a = d
  }
  const back = a,
    ledge = h - 0.022
  b.quad(back(-0.135, h * 0.75), back(0.135, h * 0.75), back(0.135, ledge), back(-0.135, ledge), '#af9e82')
  for (const s of sides) {
    const low = h / 4 + 0.009,
      high = h + 0.009,
      u = 0.135 * s,
      v = 0.158 * s
    for (const x of [u, v]) b.quad(front(x, 0), back(x, 0), back(x, high), front(x, low), '#ac9a81')
    b.quad(front(u, low), back(u, high), back(v, high), front(v, low), stone)
    b.quad(front(u, 0), front(u, low), front(v, low), front(v, 0), '#ab977e')
  }
}

// The stone paving follows the plot. The tower resting on it is rigid.
function platform(b, h) {
  b.part('base', () => {
    b.box(0, 0, 0, 0.927, h - 0.025, 0.796, '#a8967d', false, 4)
    b.box(0, h - 0.036, 0, 0.936, 0.014, 0.801, '#887964', false, 4)
    b.box(0, h - 0.022, 0, 0.95, 0.022, 0.82, stone, '#917b61', 4)
    for (const side of sides) {
      for (let k = -2; k <= 2; k++) {
        const x = k * 0.168
        b.line([x, 0.003, 0.399 * side], [x, h - 0.036, 0.399 * side], '#86765e')
      }
      stairs(b, h, side)
    }
  })
  standOnPlinth(b)
}

// Draw just the visible skin between two successive mouldings on one face.
// Depth is the apothem, so adjoining corners meet even on the upper tiers.
function band(b, d, y, e, top, c, slope = oct) {
  b.quad([-d * slope, y, d], [d * slope, y, d], [e * slope, top, e], [-e * slope, top, e], c)
}

function spire(b, y, size) {
  b.part('finish', () =>
    b.at(0, y, 0, 0, size, () => {
      const rim = (v, r, h, t, c) => b.beam([0, v, 0], [0, v + h, 0], r, c, t, 10)
      rim(0, 0.086, 0.033, 0.061, '#514c3d')
      rim(0.033, 0.061, 0.048, 0.032, '#a58046')
      rim(0.081, 0.032, 0.21, 0.009, '#544433')
      for (let i = 0; i < 5; i++)
        rim(0.083 + i * 0.029, 0.082 - i * 0.01, 0.014, 0.066 - i * 0.01, i % 2 ? '#9a693b' : '#ba9051')
      b.ball(0, 0.263, 0, 0.032, 0.041, 0.032, '#cda051')
      rim(0.296, 0.014, 0.055, 0.002, '#6a5339')
    }),
  )
}

// Jianfu's south and north openings are actual recessed arches. The front
// brickwork, reveals and recessed screen share a single arch profile.
function arch(b, radius, top, h, gate, light) {
  const w = gate ? 0.081 : h * 0.207,
    spring = h * (gate ? 0.52 : 0.48),
    shadow = gate ? 0.037 : 0.012
  const n = gate ? 13 : 7,
    trim = gate ? 0.033 : w * 0.365
  const face = (x, y, dz = 0) => [x, y, radius + ((top - radius) * y) / h + dz]
  const point = (k, r, dz = 0) => {
    const a = (k * Math.PI) / n
    return face(Math.cos(a) * r, spring + Math.sin(a) * r, dz)
  }
  for (const s of sides) {
    b.quad(face(s * w, 0), face(s * radius, 0), face(s * top, h), face(s * w, h), clay)
    b.quad(face(s * w, 0), face(s * w, spring), face(s * w, spring, -shadow), face(s * w, 0, -shadow), umber)
    b.quad(
      face(s * w, 0, 0.002),
      face(s * (w + trim), 0, 0.002),
      face(s * (w + trim), spring, 0.002),
      face(s * w, spring, 0.002),
      '#ccac82',
    )
  }
  for (let k = 0; k < n; k++) {
    const a = point(k, w),
      d = point(k + 1, w)
    b.quad(a, d, face(d[0], h), face(a[0], h), clay)
    b.quad(a, d, point(k + 1, w, -shadow), point(k, w, -shadow), '#593d30')
    b.quad(
      point(k, w, 0.002),
      point(k + 1, w, 0.002),
      point(k + 1, w + trim, 0.002),
      point(k, w + trim, 0.002),
      ['#bf9268', '#d6ae7e', '#bd986d'][k % 3],
    )
  }
  const opening = tone(light, gate ? '#563728' : '#49322a', gate ? '#9a5631' : '#e2a659')
  const screen = () => {
    b.quad(
      face(-w, 0, -shadow),
      face(w, 0, -shadow),
      face(w, spring, -shadow),
      face(-w, spring, -shadow),
      opening,
    )
    for (let k = 0; k < n; k++)
      b.tri(face(0, spring, -shadow), point(k, w, -shadow), point(k + 1, w, -shadow), opening)
  }
  if (gate) {
    screen()
    const slat = (x, y) => face(x, y, 0.001 - shadow)
    for (let i = -3; i <= 3; i++) b.line(slat((i * w) / 4, 0), slat((i * w) / 4, spring), '#332c24')
    for (const y of [0.034, 0.169, 0.224]) b.line(slat(-w, y), slat(w, y), '#ad8155')
    for (const s of sides) b.ball(s * 0.019, 0.114, radius - shadow, 0.008, 0.011, 0.007, '#c49650')
    b.box(0, 0, radius - 0.006, 2 * w, 0.014, 0.062, stone, false)
  } else {
    b.finish(2, screen)
    b.quad(face(-w, 0, -shadow), face(w, 0, -shadow), face(w, 0), face(-w, 0), '#c3a07b')
  }
}

// Sparse, broken joints distinguish the masonry from the even timber
// courses on the neighbouring towers. Leave the arch stones unmarked.
function brickwork(b, r, t, h, gate, opening) {
  const rows = gate ? 12 : 3,
    setback = opening ? (gate ? 0.12 : h * 0.3) : 0
  const p = (x, v) => [x, v * h, r + (t - r) * v + 0.001]
  for (let j = 1; j < rows; j++) {
    const v = j / rows,
      edge = r + (t - r) * v
    for (const s of sides) {
      const start = gate && j >= 10 ? 0 : setback
      b.line(p(start * s, v), p(edge * s, v), '#9a7151')
      const shift = (j % 2) * 0.043
      for (let x = 0.065 + shift; x < edge - 0.009; x += 0.12)
        if (x > start + 0.003) b.line(p(x * s, v), p(x * s, v - 1 / rows), '#a17754')
    }
  }
}

export function littleGoose(b, light) {
  let y = 0.12
  platform(b, y)
  const width = (i) => 0.334 - 0.23 * (i / 15) ** 1.85
  for (let i = 0; i < 15; i++) {
    const r = width(i),
      next = width(i + 1),
      t = r + (next - r) * 0.58
    const h = i ? 0.136 - 0.0038 * i : 0.406,
      lip = 0.071 - 0.0011 * i
    b.at(0, y, 0, 0, 1, () => {
      b.part('wall', () => {
        for (let k = 0; k < 4; k++)
          b.at(0, 0, 0, (k * TAU) / 4, 1, () => {
            if (k % 2 === 0) arch(b, r, t, h, !i, light)
            else band(b, r, 0, t, h, clay, 1)
            brickwork(b, r, t, h, !i, k % 2 === 0)
          })
      })
      b.part('roof', () => {
        const out = 0.061 - i * 0.0017
        for (let k = 0; k < 4; k++)
          b.at(0, h, 0, (k * TAU) / 4, 1, () => {
            const rim = t + out
            band(b, t, 0, t + 0.28 * out, lip * 0.16, '#8d6144', 1)
            band(b, t + 0.28 * out, lip * 0.16, t + 0.28 * out, lip * 0.33, clay, 1)
            band(b, t + 0.28 * out, lip * 0.33, t + 0.65 * out, lip * 0.44, umber, 1)
            band(b, t + 0.65 * out, lip * 0.44, t + 0.65 * out, lip * 0.58, '#b8885f', 1)
            band(b, t + 0.65 * out, lip * 0.58, rim, lip * 0.62, '#906346', 1)
            band(b, rim, lip * 0.62, rim, lip * 0.8, '#c79869', 1)
            band(b, rim, lip * 0.8, next, lip, '#bd946c', 1)
            b.line([-rim, lip * 0.8, rim], [rim, lip * 0.8, rim], '#996640')
            for (let j = -3; j <= 3; j++)
              b.line([(rim * j) / 4, lip * 0.8, rim], [(next * j) / 4, lip, next], '#ac815c')
          })
      })
    })
    y += h + lip
  }
  b.part('roof', () => {
    for (let i = 0; i < 4; i++)
      b.at(0, y, 0, (i * TAU) / 4, 1, () => band(b, width(15), 0, 0.038, 0.042, '#a0724e', 1))
  })
  spire(b, y + 0.042, 0.66)
}

// One bay of the open octagonal timber walk around Liuhe's brick core.
// One corner post per bay, shared with the next section of the gallery.
function gallery(b, i, face, core, d, h, light) {
  const post = d - 0.025,
    x = post * oct,
    gate = !i && face % 4 === 0
  b.part('wall', () => {
    band(b, d - 0.017, 0, d, 0.021, '#773926')
    band(b, d, 0.021, d, 0.036, red)
    band(b, d, 0.036, core, 0.036, '#985b3e')
    band(b, core, 0.036, core, h - 0.05, '#ae6747')
    b.line([-d * oct, 0.036, d], [d * oct, 0.036, d], timber)
  })
  b.part('post', () => {
    b.beam([x, 0.036, post], [x, h - 0.035, post], 0.014, red, 0.011, 6)
    b.beam([x, 0.036, post], [x, 0.055, post], 0.017, i ? timber : stone, 0.016, 4)
    if (!gate) {
      const edge = d - 0.006
      band(b, edge, 0.036, edge, 0.052, '#ac5332')
      band(b, edge, 0.091, edge, 0.105, '#bb653b')
      band(b, edge, 0.105, edge - 0.018, 0.105, '#d39a5a')
      for (const s of sides) {
        const px = (edge * oct * s) / 3
        b.quad(
          [px - 0.005, 0.052, edge],
          [px + 0.005, 0.052, edge],
          [px + 0.005, 0.091, edge],
          [px - 0.005, 0.091, edge],
          red,
        )
      }
      b.line([-edge * oct, 0.091, edge], [edge * oct, 0.091, edge], timber)
    }
  })
  b.part('window', () => {
    const w = core * 0.258,
      y = gate ? 0.036 : h * 0.25,
      top = h * 0.73
    const p = (u, v, z = 0) => [u, v, core + 0.003 + z]
    b.quad(p(-w, y), p(w, y), p(w, top), p(-w, top), timber)
    const paper = tone(
      light,
      gate ? '#522e26' : face % 2 ? '#97673e' : '#b7834a',
      i === 6 ? '#ffce83' : '#d88e4b',
    )
    b.finish(2, () =>
      b.quad(
        p(-w * 0.82, y + 0.008, 0.002),
        p(w * 0.82, y + 0.008, 0.002),
        p(w * 0.82, top - 0.009, 0.002),
        p(-w * 0.82, top - 0.009, 0.002),
        paper,
      ),
    )
    for (let j = -1; j <= 1; j++) {
      const u = w * j * 0.43
      b.line(p(u, y, 0.004), p(u, top, 0.004), '#492c21')
    }
    for (const v of [y + 0.03, top - 0.032]) b.line(p(-w, v, 0.004), p(w, v, 0.004), timber)
    if (gate) for (const s of sides) b.ball(s * 0.018, 0.131, core + 0.009, 0.007, 0.008, 0.006, '#be9257')
  })
  b.part('beam', () => {
    band(b, core, h - 0.05, post, h - 0.076, timber)
    band(b, post, h - 0.076, post, h - 0.038, '#3a6861')
    band(b, post, h - 0.038, d + 0.01, h - 0.024, red)
    b.line([-x, h - 0.067, post], [x, h - 0.067, post], '#aa8658')
    b.box(x, h - 0.094, post, 0.044, 0.029, 0.044, '#773c2a', false)
    b.box(x, h - 0.066, post, 0.066, 0.018, 0.055, '#508278', false)
    b.box(0, h - 0.083, post, 0.054, 0.024, 0.041, '#508278', false)
  })
}

function sweepingEave(b, i, d, h, rise, crown) {
  const outer = d + 0.104,
    inner = i === 6 ? 0.047 : crown - 0.017
  const edge = (u, t, v = 0) => {
    const z = outer + (inner - outer) * t
    const up = (0.047 - 0.002 * i) * u * u * (1 - t)
    return [z * oct * u, h + up + rise * (0.52 * t + 0.48 * t * t) + v, z]
  }
  b.part('roof', () => {
    for (let k = 0; k < 6; k++) {
      const u = k / 3 - 1,
        w = (k + 1) / 3 - 1
      const a = edge(u, 0),
        b1 = edge(w, 0),
        s = edge(u, 0, -0.017),
        t = edge(w, 0, -0.017)
      const base = d + 0.01
      b.quad([u * base * oct, h - 0.024, base], [w * base * oct, h - 0.024, base], t, s, '#703925')
      b.quad(s, t, b1, a, '#485553')
      b.line(s, t, timber)
      b.finish(3, () => {
        const tile = ['#526966', '#465f61', '#496565'][k % 3]
        b.quad(a, b1, edge(w, 0.5), edge(u, 0.5), tile)
        b.quad(edge(u, 0.5), edge(w, 0.5), edge(w, 1), edge(u, 1), tile)
      })
      b.path([a, edge(u, 0.5), edge(u, 1)], '#324648')
    }
    // Both flanks meet on the arris shared by neighbouring roof segments.
    for (const t of [0, 0.5])
      for (const s of sides)
        b.quad(
          edge(s * 0.917, t),
          edge(s, t, 0.018),
          edge(s, t + 0.5, 0.018),
          edge(s * 0.917, t + 0.5),
          '#6a7970',
        )
    const [x, y, z] = edge(1, 0)
    b.path([[x, y + 0.018, z], edge(1, 0.5, 0.018), edge(1, 1, 0.018)], '#687267')
    b.ball(x, y + 0.012, z, 0.011, 0.015, 0.011, '#987952')
    b.line([x, y - 0.01, z], [x, y - 0.052, z], timber)
    b.beam([x, y - 0.045, z], [x, y - 0.071, z], 0.006, '#b2844a', 0.014, 4)
  })
}

export function riverTower(b, light) {
  let y = 0.136
  platform(b, y)
  for (let i = 0; i < 7; i++) {
    const d = 0.344 - i * 0.016,
      h = 0.319 - i * 0.013,
      rise = i === 6 ? 0.221 : 0.11 - i * 0.003
    for (let k = 0; k < 8; k++)
      b.at(0, y, 0, (k * TAU) / 8, 1, () => {
        gallery(b, i, k, 0.25 - i * 0.014, d, h, light)
        sweepingEave(b, i, d, h, rise, d - 0.016)
      })
    y += h + rise
  }
  spire(b, y, 1)
}
