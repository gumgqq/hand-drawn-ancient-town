// +Z faces the street. Leave the middle of the deck open for the door.
// The same goods can be placed on the wider facade of a merged shop.
import { table, vessel } from './bazaarHouses.js'

const dark = '#583829',
  wood = '#8a5133',
  bamboo = '#ba864b',
  flax = '#e4c78e'
const green = '#466d64',
  jade = '#a4c8b1',
  cream = '#ece6cc',
  gold = '#d4a963',
  red = '#a24535'
const sides = [-1, 1]

export function shopShade(b, tea, v, width = 0.726) {
  const mat = v === 1
  const color = mat ? '#c89c5f' : tea ? (v === 2 ? '#477972' : '#629890') : v === 2 ? '#9e4237' : '#b24e40'
  // Cambered lengths of sewn cloth meet at their selvedges. The bamboo
  // fastening, piped edge and dyed border all follow the same curve.
  b.part('roof', () => {
    const count = Math.round(width * (v === 2 ? 7 : 9)),
      reach = mat ? 0.09 : v === 2 ? 0.084 : 0.129
    const hem = (i, t, u) => [
      ((i + t) / count - 0.5) * width,
      0.342 - 0.049 * u - 0.012 * Math.sin(u * Math.PI) - Math.sin(Math.PI * t) * 0.006,
      0.014 + u * reach,
    ]
    b.beam([-width / 2 - 0.022, 0.281, reach], [width / 2 + 0.022, 0.281, reach], 0.008, bamboo, 0.008, 6)
    for (const s of sides)
      b.beam([s * width * 0.47, 0.195, 0.014], [s * width * 0.47, 0.281, reach], 0.009, wood, 0.006)
    for (let j = 0; j < count; j++) {
      const p = (t, u) => hem(j, t, u)
      for (const u of [0, 0.5])
        for (const t of [0, 0.5])
          b.quad(
            p(t, u),
            p(t + 0.5, u),
            p(t + 0.5, u + 0.5),
            p(t, u + 0.5),
            b.snow ? '#d7e1d9' : color,
            (j % 2 ? 0.92 : 1.05) - 0.084 * t,
          )
      if (mat) {
        for (let k = 0; k <= 6; k++) b.line(p(0, k / 6), p(1, k / 6), k % 2 ? flax : wood)
      } else b.path([p(0, 0), p(0, 0.5), p(0, 1)], dark)
      const edge = (t, u, lift = 0) => {
        const [x, y, z] = p(t, 1)
        return [x, y - (0.043 + Math.sin(Math.PI * t) * 0.009) * u, z + 0.008 * u + lift]
      }
      for (const t of [0, 0.5]) {
        b.quad(edge(t, 0), edge(t + 0.5, 0), edge(t + 0.5, 1), edge(t, 1), color, t ? 0.96 : 1.09)
        b.line(edge(t, 0.86), edge(t + 0.5, 0.86), flax)
      }
      b.quad(
        edge(0.36, 0.41, 0.002),
        edge(0.5, 0.25, 0.002),
        edge(0.64, 0.41, 0.002),
        edge(0.5, 0.6, 0.002),
        flax,
      )
    }
  })
}

function cup(b, x, z) {
  b.at(x, 0.115, z, 0, 1, () => {
    vessel(
      b,
      [
        [0, 0.019],
        [0.005, 0.033, green],
        [0.009, 0.03, jade],
        [0.009, 0.015, cream],
        [0.033, 0.026, cream],
        [0.036, 0.026, green],
        [0.036, 0.022, cream],
        [0.032, 0, '#945523'],
      ],
      9,
    )
  })
}
function kettle(b, iron) {
  const c = iron ? '#524a41' : jade,
    lip = iron ? '#94704c' : green
  vessel(b, [
    [0, 0.029],
    [0.008, 0.034, lip],
    [0.029, 0.049, c],
    [0.058, 0.046, c],
    [0.079, 0.028, c],
    [0.084, 0.031, lip],
    [0.093, 0.012, c],
    [0.103, 0.009, lip],
    [0.104, 0, lip],
  ])
  const elbow = [0.066, 0.053, 0.004]
  b.beam([0.032, 0.032, 0], elbow, 0.015, c, 0.011, 7)
  b.beam(elbow, [0.081, 0.084, 0.007], 0.011, c, 0.007, 7)
  b.beam([0.08, 0.083, 0.007], [0.082, 0.088, 0.008], 0.007, lip, 0.008, 7)
  const arc = (i) => {
    const a = (i * Math.PI) / 9
    return iron
      ? [0.043 * Math.cos(a), 0.059 + 0.077 * Math.sin(a), 0]
      : [-0.034 - 0.035 * Math.sin(a), 0.05 + 0.026 * Math.cos(a), 0]
  }
  for (let i = 0; i < 9; i++) b.beam(arc(i), arc(i + 1), 0.0043, lip, 0.0043, 4)
}
function teaThings(b, v) {
  const s = v === 1 ? 1 : -1
  b.at(s * 0.247, 0, 0.171, 0, 0.944, () => {
    table(b, 0.35, 0.153, 0.115)
    if (v === 2) {
      b.beam([-0.095, 0.115, 0], [-0.095, 0.152, 0], 0.046, red, 0.057, 9)
      b.at(-0.095, 0.152, 0, 0.138, 1, () => kettle(b, true))
    } else b.at(-0.077, 0.115, 0, 0.19, 1, () => kettle(b, false))
    cup(b, 0.035, 0.022)
    cup(b, 0.116, -0.007)
  })
  b.at(-s * 0.267, 0, 0.151, 0.15 * s, 1, () => {
    if (v === 1) {
      vessel(b, [
        [0, 0.061],
        [0.017, 0.069, dark],
        [0.112, 0.09, '#835136'],
        [0.154, 0.077, wood],
        [0.162, 0.063, green],
        [0.17, 0.069, jade],
        [0.17, 0.061, green],
        [0.154, 0, '#425c56'],
      ])
      b.beam([-0.036, 0.173, 0.01], [0.092, 0.178, -0.028], 0.006, bamboo, 0.005)
      b.beam([-0.038, 0.152, 0.01], [-0.039, 0.185, 0.01], 0.022, wood, 0.03, 9)
    } else {
      table(b, 0.207, 0.147, 0.074)
      for (const d of sides) {
        const h = d < 0 ? 0.162 : 0.2
        b.beam([d * 0.048, 0.074, 0], [d * 0.048, h, 0], 0.043, d < 0 ? green : '#955439', 0.043, 10)
        b.beam([d * 0.048, h, 0], [d * 0.048, h + 0.013, 0], 0.046, bamboo, 0.045, 10)
        b.box(d * 0.048, 0.096, 0.043, 0.034, 0.044, 0.003, flax, false)
        b.line([d * 0.048, 0.106, 0.045], [d * 0.048, 0.129, 0.045], dark)
      }
    }
  })
}

const cloths = ['#bc5544', '#699b94', '#c79347', '#506989', '#bc7669', '#dfb777']
function roll(b, x, y, z, w, c) {
  const left = x - w * 0.5,
    right = x + w * 0.5
  b.beam([left, y, z], [right, y, z], 0.028, c, 0.028, 10)
  for (const a of [left + 0.024, right - 0.029]) b.beam([a, y, z], [a + 0.005, y, z], 0.029, gold, 0.029, 10)
  for (const a of [left, right]) {
    const end = a === left ? -0.006 : 0.006
    b.beam([a, y, z], [a + end, y, z], 0.01, bamboo, 0.009, 7)
  }
}

// Brocade swatches wrap over a wooden pole, with weighted folds and a
// woven diamond motif. Both the pattern and the selvage move with the hem.
function drape(b, x, z, k, hue) {
  const point = (u, t, lift = 0) => [
    x + (u - 0.5) * 0.082,
    0.272 - t * (0.155 + 0.034 * (k % 2)) + 0.004 * Math.sin(u * 6),
    z + 0.018 * t * t + (0.005 + 0.006 * t) * Math.cos(u * 7.5 + k) + lift,
  ]
  for (let i = 0; i < 6; i++) {
    const a = i / 6,
      d = (i + 1) / 6,
      levels = [0, 0.36, 0.71, 0.764, 0.916, 0.946, 1]
    for (let j = 1; j < levels.length; j++) {
      const p = levels[j - 1],
        q = levels[j]
      b.quad(
        point(a, p),
        point(d, p),
        point(d, q),
        point(a, q),
        j === 3 || j === 5 ? flax : hue,
        0.95 + 0.16 * Math.sin(i + k),
      )
    }
    b.line(point(a, 1), point(a, 1.039), bamboo)
  }
  for (const t of [0.32, 0.54, 0.84]) {
    const p = (u, y) => point(u, y, 0.003)
    b.quad(p(0.32, t), p(0.51, t - 0.054), p(0.69, t), p(0.5, t + 0.054), gold)
  }
}
function fabrics(b, v) {
  const s = v === 1 ? 1 : -1
  b.at(s * 0.249, 0, 0.171, 0, 0.942, () => {
    table(b, 0.338, 0.174, 0.097)
    for (let j = 0; j < 3; j++)
      roll(
        b,
        0,
        0.126 + (j === 2 ? 0.045 : 0),
        j === 2 ? 0 : j ? 0.039 : -0.039,
        0.29 - j * 0.009,
        cloths[(v * 2 + j) % 6],
      )
    if (v === 2) roll(b, 0, 0.22, 0, 0.272, cloths[1])
  })
  b.at(-s * 0.245, 0, 0.19, 0, 0.946, () => {
    if (v === 0) {
      table(b, 0.313, 0.133, 0.074)
      for (let j = 0; j < 4; j++) {
        const x = j * 0.071 - 0.11
        b.beam([x, 0.074, 0], [x, 0.205 + j * 0.011, -0.01], 0.031, cloths[j + 2], 0.031, 10)
        b.beam([x, 0.205 + j * 0.011, -0.01], [x, 0.215 + j * 0.011, -0.011], 0.013, bamboo, 0.012, 8)
        b.beam([x, 0.115, -0.006], [x, 0.123, -0.007], 0.032, flax, 0.032, 10)
      }
    } else {
      for (const d of sides) {
        b.box(0.153 * d, 0, 0, 0.016, 0.29, 0.016, wood, false)
        b.box(0.153 * d, 0, 0, 0.036, 0.022, 0.135, wood, false)
      }
      b.beam([-0.182, 0.27, 0], [0.182, 0.27, 0], 0.009, bamboo, 0.009)
      for (let i = -1; i <= 1; i++) drape(b, i * 0.097, 0.005, i + 1, cloths[(v * 2 + i + 1) % 6])
    }
  })
}

export function shopGoods(b, tea, v) {
  b.part('finish', () => (tea ? teaThings(b, v) : fabrics(b, v)))
}
