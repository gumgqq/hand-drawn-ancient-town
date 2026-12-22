import { TAU } from './ink.js'
import { blade, offset } from './flora.js'
import { pondLotus } from './lotus.js'
import { lantern } from './craft.js'

const grass = '#879859',
  path = '#ac996e',
  stone = '#9f9982'

// Three irregular bands soften the outline of the little groves without
// changing their detail level as the island is scaled for the map.
function tuft(b, p, width, rise, hue) {
  const start = b.v.length
  const sides = width < 0.038 ? 6 : 7
  const high = offset(p, 0, 0, rise),
    low = offset(p, 0, 0, -rise * 0.76)
  const edge = (i, up) => {
    const a = (i * TAU) / sides
    const reach = width * (1 + 0.17 * Math.sin(3 * a + p[0] * 9)) * (up ? 0.68 : 1)
    return offset(p, a + (up ? 0.33 : 0), reach, rise * ((up ? 0.62 : -0.08) + 0.19 * Math.cos(a * 4)))
  }
  for (let i = 0; i < sides; i++) {
    const l = edge(i, false),
      r = edge(i + 1, false)
    const u = edge(i, true),
      v = edge(i + 1, true)
    b.tri(l, low, r, hue, 0.75)
    b.quad(l, r, v, u, hue, i % 2 ? 0.91 : 1)
    b.tri(u, v, high, hue, 1.12)
  }
  b.round(start, ...p, width, rise, width, 0.74)
}

// The tree is seen across the water behind the stone lanterns. Keep its
// crown airy, with long, separate strands falling either side of the bank.
function bankWillow(b) {
  const bark = '#64503e'
  const root = [0, -0.017, 0],
    knee = [0.027, 0.068, 0.006],
    fork = [0.021, 0.14, -0.01],
    top = [0.048, 0.235, 0.008]
  b.beam(root, knee, 0.027, bark, 0.019, 6)
  b.beam(knee, fork, 0.019, '#786044', 0.014, 6)
  b.beam(fork, top, 0.015, bark, 0.008, 6)
  for (let j = 0; j < 7; j++) {
    const a = j * 2.4,
      origin = j < 4 ? fork : top
    const end = offset(top, a, j < 4 ? 0.105 : 0.067, 0.017 * (j - 2) + 0.012 * b.rand())
    const elbow = offset(origin, a, 0.046, j < 4 ? 0.072 : 0.047)
    b.beam(origin, elbow, 0.01, bark, 0.006, 4)
    b.beam(elbow, end, 0.006, bark, 0.003, 4)
    tuft(b, end, 0.067, 0.04, j < 4 ? '#607d45' : '#829c48')
    tuft(b, offset(end, a + 1.06, 0.043, -0.014), 0.038, 0.031, j < 4 ? '#789449' : '#99a850')
    for (let i = -1; i <= 1; i++) {
      const dir = a + i * 0.94
      const fall = (0.107 + b.rand() * 0.071) * (j < 4 ? 1 : 0.81)
      const strand = (t) =>
        offset(end, dir, 0.058 * Math.sin(1.88 * t), 0.024 * Math.sin(Math.PI * t) - fall * t * t, 0.013 * t)
      for (let k = 0; k < 6; k++) {
        const node = strand(k / 6)
        b.line(node, strand((k + 1) / 6), '#586936')
        const side = k % 2 ? -1 : 1
        const tip = offset(strand((k + 1) / 6), dir + side, 0.021, 0.009 - 0.008 * k)
        const fold = offset(strand((k + 0.7) / 6), dir + side, 0.014, 0.006 - 0.004 * k)
        const hue = ['#839c49', '#94ac56', '#718d47'][(j + k) % 3]
        for (const sign of [-1, 1])
          b.tri(node, offset(fold, dir, 0, 0, sign * 0.008), tip, hue, 1 + sign * 0.12)
      }
    }
  }
}

// Separate fingers of land run out into West Lake and back into the
// ponds. The path follows the higher ground rather than the waterline.
// Stations give the path centre, inner bank width and outer bank width.
const banks = [
  [0.78, 0, 0.095, 0.155],
  [0.737, 0.115, 0.126, 0.129],
  [0.593, 0.234, 0.105, 0.176],
  [0.416, 0.265, 0.072, 0.104],
  [0.268, 0.311, 0.086, 0.159],
  [0.114, 0.338, 0.067, 0.116],
  [-0.031, 0.326, 0.08, 0.105],
  [-0.182, 0.285, 0.059, 0.083],
  [-0.335, 0.315, 0.123, 0.142],
  [-0.545, 0.282, 0.089, 0.157],
  [-0.638, 0.197, 0.066, 0.103],
  [-0.748, 0.132, 0.124, 0.165],
  [-0.8, 0, 0.096, 0.106],
  [-0.758, -0.133, 0.157, 0.161],
  [-0.606, -0.235, 0.075, 0.123],
  [-0.459, -0.248, 0.077, 0.167],
  [-0.334, -0.314, 0.137, 0.116],
  [-0.17, -0.351, 0.087, 0.093],
  [0.014, -0.328, 0.066, 0.108],
  [0.165, -0.295, 0.093, 0.149],
  [0.331, -0.33, 0.089, 0.105],
  [0.503, -0.287, 0.09, 0.15],
  [0.645, -0.18, 0.111, 0.112],
  [0.755, -0.113, 0.068, 0.146],
]

function grove(b, root, size) {
  const knee = offset(root, 0.6, 0.018 * size, 0.071 * size)
  b.beam(root, knee, 0.014 * size, '#574538', 0.011 * size, 5)
  for (let i = 0; i < 5; i++) {
    const p = offset(knee, i * 2.4, (i === 4 ? 0.009 : 0.042) * size, (0.034 + 0.022 * i) * size)
    b.beam(knee, p, 0.006 * size, '#534937', 0.003, 4)
    tuft(b, p, 0.067 * size, 0.048 * size, ['#4b6844', '#677f45', '#657c41', '#809249', '#97a455'][i])
  }
}

function shore(b) {
  const section = (j) => {
    const u = j / 3,
      i = Math.floor(u),
      t = u - i,
      a = (TAU * u) / banks.length
    const station = (n) => banks[(i + n + banks.length) % banks.length]
    const [x, z, inside, outside] = station(0).map((v, k) => {
      const left = station(-1)[k],
        right = station(1)[k],
        end = station(2)[k]
      return (
        v +
        0.5 *
          t *
          (right - left + t * (2 * left - 5 * v + 4 * right - end + t * (3 * (v - right) + end - left)))
      )
    })
    const edge = (d, y) => [x + Math.cos(a) * d, y, z + Math.sin(a) * d]
    const ripple = 0.012 * Math.sin(a * 17) + 0.007 * Math.sin(a * 29)
    const top = 0.032 + 0.005 * Math.sin(a * 5)
    const trail = 0.011 + 0.002 * Math.cos(a * 8)
    return [
      edge(-inside, -0.013),
      edge(-inside * 0.77 + ripple * 0.6, 0.011 + ripple * 0.28),
      edge(-inside * 0.44, top * 0.92),
      edge(-trail, top),
      edge(trail, top),
      edge(outside * 0.42, top + ripple * 0.4),
      edge(outside * 0.78 + ripple, 0.008 + ripple * 0.38),
      edge(outside + ripple, -0.013),
    ]
  }
  const colors = ['#8a8463', '#778750', grass, path, grass, '#7a8b50', '#908a69']
  let last = section(0)
  for (let j = 1; j <= 3 * banks.length; j++) {
    const row = section(j)
    for (let k = 0; k < colors.length; k++)
      b.quad(last[k], row[k], row[k + 1], last[k + 1], colors[k], 0.93 + 0.13 * b.rand())
    last = row
    // Keep the four paths onto the island free of stones and planting.
    if (Math.abs(row[3][0]) < 0.088 || Math.abs(row[3][2]) < 0.058) continue
    if (j % 3 !== 1) b.line(row[3], row[4], '#9a8b69')
    if (j % 5 < 2) {
      const p = j % 5 ? row[1] : row[6]
      const size = 0.023 + 0.017 * b.rand()
      b.ball(...p, size, size * 0.72, size * 0.68, j % 2 ? '#737b71' : stone, 0.45)
      if (j % 2) b.ball(...offset(p, j, 0.025, 0.006), 0.019, 0.016, 0.017, '#677e48', 0.36)
    }
    if (j % 3 === 2) {
      const p = j % 4 ? row[6] : row[1]
      for (let k = 0; k < 7; k++) {
        const h = b.rand() * 0.059 + 0.031
        blade(b, p, 2.4 * k + j, 0.027, h, 0.012, 0.006, k % 2 ? '#637741' : '#95a556')
      }
    }
    if (j % 8 === 2 || j % 8 === 3) {
      const p = j % 16 < 8 ? row[1] : row[6]
      for (let k = 0; k < 3; k++) {
        const h = 0.047 + 0.028 * Math.sin(j + 2 * k)
        tuft(
          b,
          offset(p, j + k * 2.4, 0.022, h * 0.32),
          0.033,
          h * 0.73,
          ['#475e45', '#668341', '#788e47'][k],
        )
      }
    }
  }
}

// A little open pavilion anchors both bridge landings. The curved roof
// is low enough to keep the distant bank visible between the willows.
function bridgePavilion(b) {
  b.box(0, -0.014, 0, 0.18, 0.057, 0.159, stone, '#7f7966')
  b.box(0, 0.043, 0, 0.186, 0.009, 0.164, '#d7c69f', false)
  const red = '#98472b'
  // A single low light on the crossing, dimmer than the five-hole stones.
  lantern(b, 0, 0.15, 0.06, 0.185, 0.18)
  for (let i = 0; i < 4; i++)
    b.at(0, 0, 0, (i * Math.PI) / 2, 1, () => {
      b.box(0.063, 0.052, 0.063, 0.012, 0.106, 0.012, red, false)
      b.box(0.063, 0.128, 0.063, 0.026, 0.017, 0.025, '#863c26', false)
      b.box(0, 0.14, 0.063, 0.154, 0.019, 0.021, '#73503e', false)
      b.line([-0.068, 0.146, 0.074], [0.068, 0.146, 0.074], '#c79957')
      b.beam([0.063, 0.133, 0.063], [0.106, 0.165, 0.106], 0.008, red, 0.004, 4)
      const edge = (u, t, h = 0) => [
        0.114 * u * t,
        0.159 + 0.085 * (1 - t) ** 1.78 + 0.026 * u ** 4 * t * t + h,
        0.114 * t,
      ]
      for (let k = -3; k < 3; k++) {
        const u = k / 3,
          v = (k + 1) / 3
        for (let j = 0; j < 3; j++) {
          const t = j / 3,
            q = (j + 1) / 3
          const tile = k % 2 ? '#516969' : '#5c7674'
          if (j) b.quad(edge(u, t), edge(v, t), edge(v, q), edge(u, q), tile)
          else b.tri(edge(u, t), edge(v, q), edge(u, q), tile)
          b.line(edge(u, t), edge(u, q), '#364f50')
        }
        b.quad(edge(u, 1), edge(v, 1), edge(v, 1, -0.01), edge(u, 1, -0.01), '#75412a')
      }
    })
  b.ball(0, 0.249, 0, 0.014, 0.016, 0.014, '#c39651')
  b.beam([0, 0.254, 0], [0, 0.283, 0], 0.009, '#a2773b', 0.001, 6)
}

function crossing(b) {
  const section = (j) => {
    const x = j * 0.066
    const p = (z, y) => [x, y, z + 0.037 * Math.sin(x * 7.8)]
    const d = 0.081 + 0.017 * Math.cos(j * 1.8)
    return [p(-d, -0.009), p(-0.015, 0.034), p(0.015, 0.034), p(d, -0.009)]
  }
  let last = section(-12)
  for (let j = -11; j <= 12; j++) {
    const row = section(j)
    for (let k = 0; k < 3; k++)
      b.quad(last[k], row[k], row[k + 1], last[k + 1], k === 1 ? path : grass, 0.93 + 0.1 * b.rand())
    if (j % 2) b.line(row[1], row[2], '#998963')
    if (Math.abs(j) > 2 && j % 3) {
      const p = section(j)[j % 2 ? 1 : 2]
      tuft(b, offset(p, 1.57, j % 2 ? -0.024 : 0.024, 0), 0.033, 0.027, j % 2 ? '#697d3e' : '#778742')
    }
    last = row
  }
  bridgePavilion(b)
  // Bent spans meet on shared lintels. Both ends land on the rim path,
  // with a break in the rail at the east-west walk.
  for (const s of [-1, 1]) {
    const rail = '#80503a'
    const turns = [
      [0, 0.078],
      [0.033, 0.154],
      [-0.031, 0.22],
      [-0.028, 0.279],
      [0, 0.328],
    ]
    const p = (j, side, h) => [s * turns[j][0] + 0.026 * side, h, s * turns[j][1]]
    for (let j = 0; j < turns.length; j++) {
      for (const side of [-1, 1]) {
        b.box(...p(j, side, -0.01), 0.008, 0.094, 0.009, rail, false)
        b.box(...p(j, side, 0.083), 0.01, 0.005, 0.01, '#c39a60', false)
        if (j === 0) continue
        b.quad(p(j - 1, side, 0.029), p(j - 1, side, 0.046), p(j, side, 0.046), p(j, side, 0.029), stone)
        b.beam(p(j - 1, side, 0.077), p(j, side, 0.077), 0.003, rail, 0.003, 4)
      }
      if (j) b.quad(p(j - 1, -1, 0.046), p(j - 1, 1, 0.046), p(j, 1, 0.046), p(j, -1, 0.046), '#c6b58d')
    }
  }
}

// Local water level is zero. North and south are compressed to leave the
// ferries a clear route between Gushan and the little island.
export function xiaoying(b) {
  shore(b)
  crossing(b)
  b.at(-0.691, 0.023, -0.137, 0.37, 1.19, () => bankWillow(b))
  b.at(0.608, 0.022, 0.213, 0.66, 1.04, () => bankWillow(b))
  for (const [x, z, size] of [
    [-0.774, 0.07, 0.7],
    [-0.472, 0.32, 0.54],
    [-0.417, -0.316, 0.95],
    [-0.311, -0.27, 1.17],
    [0.218, -0.323, 0.74],
    [0.548, -0.203, 1.31],
    [0.635, -0.21, 0.94],
    [0.743, 0.022, 0.59],
    [0.29, 0.35, 0.76],
  ])
    grove(b, [x, 0.005, z], size)
  for (const [x, z, flower] of [
    [-0.437, 0.119, true],
    [-0.366, 0.146],
    [-0.509, 0.151],
    [0.489, -0.14],
    [0.424, -0.114, true],
    [0.376, -0.156],
    [0.55, 0.065],
    [0.484, 0.101, true],
    [0.391, 0.158],
    [-0.295, -0.149],
  ])
    b.at(x, 0, z, 0, 0.56, () => pondLotus(b, 0, 0, 0, 0.061 + 0.016 * b.rand(), flower, x < 0))
}
