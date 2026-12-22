import { TAU } from './ink.js'
import { oval } from './ornament.js'

// Local +X is the bow, Y=0 the loaded waterline. Keep the tiller's side
// of the raised afterdeck open throughout the sweep of the long oar.
export const freighterLength = 3.04
export const freighterWidth = 0.72
export const freighterHelm = [-1.17, 0.285, 0.16]

const sides = [-1, 1]
const keel = '#412e26',
  timber = '#784226',
  cane = '#b1814a',
  cord = '#755539',
  brass = '#be9250'
const deck = 0.237
const livery = [
  { wood: '#91472b', rail: '#83402b', awning: '#ba8d53', cloth: '#edd5ad', flag: '#b63925' },
  { wood: '#78503b', rail: '#385557', awning: '#547172', cloth: '#cfaa76', flag: '#35575a' },
  { wood: '#8e432a', rail: '#663328', awning: '#826148', cloth: '#c0784e', flag: '#bd792e' },
]

// The broad transom runs down to a narrow forefoot. Every chine,
// rubbing strake and deck plank uses the same transverse sections.
function hull(b, { wood, rail }) {
  const half = freighterLength / 2
  const stations = [
    [-half, 0.35, 0.187],
    [-1.4, 0.285, 0.234],
    [-1.23, 0.285, 0.268],
    [-1.06, 0.285, 0.294],
    [-0.9, 0.285, 0.31],
    [-0.76, deck, 0.323],
    [-0.48, deck, 0.335],
    [-0.23, deck, 0.34],
    [0.05, deck, 0.34],
    [0.34, deck, 0.337],
    [0.61, deck, 0.325],
    [0.87, deck, 0.31],
    [1.08, 0.248, 0.285],
    [1.27, 0.273, 0.231],
    [1.41, 0.328, 0.159],
    [half, 0.407, 0.062],
  ]
  const section = (i, s) => {
    const [x, h, w] = stations[i]
    const rise = s > 0 && i >= 1 && i <= 4 ? 0.007 : 0.061
    const point = (y, width, cut = 0) => [x * (1 - cut * (x / half) ** 4), y, s * width]
    return [
      point(-0.078, w * 0.58, 0.092),
      point(0.025, w * 0.79, 0.07),
      point(h * 0.48, w * 0.927, 0.034),
      point(h * 0.55, w * 0.953, 0.029),
      point(h * 0.82, w, 0.008),
      point(h * 0.88, w + 0.008, 0.006),
      point(h + rise - 0.014, w + 0.01),
      point(h + rise, w + 0.015),
      point(h + rise, w - 0.012),
      point(h, w - 0.012),
    ]
  }
  const colors = [keel, '#683a29', '#ad7340', wood, '#4f3025', rail, cane, '#a86e3a', timber]
  for (let i = 1; i < stations.length; i++) {
    for (const s of sides) {
      const a = section(i - 1, s),
        c = section(i, s)
      for (let j = 0; j < colors.length; j++)
        b.quad(a[j], c[j], c[j + 1], a[j + 1], colors[j], 0.98 + 0.053 * Math.sin(i * 9 + j))
      if (i % 3 === 1) b.line(a[3], a[4], '#55392b')
    }
    const board = (k, j) => {
      const [x, y, w] = stations[k]
      return [x, y, (w - 0.012) * (j / 4 - 1)]
    }
    for (let j = 0; j < 8; j++)
      b.quad(board(i - 1, j), board(i, j), board(i, j + 1), board(i - 1, j + 1), '#b28152', j % 2 ? 0.94 : 1)
  }
  for (const i of [0, stations.length - 1]) {
    const a = section(i, 1),
      c = section(i, -1)
    for (let j = 0; j < 7; j++) b.quad(a[j], c[j], c[j + 1], a[j + 1], colors[j])
    const [x, y, w] = stations[i]
    b.box(x - Math.sign(x) * 0.01, y + 0.052, 0, 0.02, 0.009, w * 2 + 0.02, cane, false)
  }
  // A pair of painted eyes follows the rake of the bow.
  for (const s of sides)
    b.at(1.336, 0.213, s * 0.196, s * 0.458, 1, () => {
      oval(b, 0, 0, 0, 0.063, 0.046, 0.014, '#d1ac70')
      oval(b, 0.009, -0.003, s * 0.009, 0.032, 0.032, 0.011, '#392f29')
    })
}

function cabin(b, { awning, rail }, variant) {
  // Small shuttered windows sit under a barrel roof of bound woven mat.
  const arch = [0.133, 0.087, 0.151][variant]
  const rib = (x, i, k = 0) => {
    const a = (Math.PI * i) / 14
    return [x, 0.497 + (arch + k) * Math.sin(a), (0.241 + k) * Math.cos(a)]
  }
  for (let i = 0; i < 14; i++) {
    const strip = (x, length, k, c) =>
      b.quad(
        rib(x, i, k),
        rib(x + length, i, k),
        rib(x + length, i + 1, k),
        rib(x, i + 1, k),
        c,
        i % 2 ? 1 : 0.95,
      )
    strip(-0.883, 0.662, 0, awning)
    for (const x of [-0.883, -0.725, -0.561, -0.397, -0.237]) strip(x, 0.016, 0.002, rail)
    for (const x of [-0.828, -0.269]) b.tri(rib(x, i), rib(x, i + 1), [x, 0.497, 0], timber)
  }
  for (const x of [-0.828, -0.269]) {
    b.box(x, deck, 0, 0.018, 0.26, 0.4, keel, false)
    for (const s of sides) b.box(x, deck, 0.136 * s, 0.028, 0.26, 0.126, timber, false)
  }
  for (const s of sides) {
    const z = s * 0.203
    b.box(-0.55, deck, z, 0.589, 0.114, 0.021, rail, false)
    b.box(-0.55, 0.351, z, 0.576, 0.149, 0.014, '#493124', false)
    for (let j = 0; j < 5; j++) {
      const x = -0.83 + 0.14 * j
      b.box(x, deck, z * 1.045, 0.022, 0.261, 0.024, timber, false)
      if (j === 4) break
      for (let k = 0; k < 3; k++)
        b.box(x + 0.07, 0.371 + 0.045 * k, z * 1.047, 0.115, 0.022, 0.015, '#ab7843', false)
    }
    for (const y of [0.345, 0.49]) b.box(-0.55, y, z * 1.055, 0.61, 0.017, 0.04, cane, false)
  }
}

function cargo(b, variant) {
  if (variant === 2) {
    // A triangular stack of bundled poles below the foresail.
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5 - j; i++) {
        const z = (i + j / 2 - 2) * 0.089,
          y = deck + 0.046 + 0.077 * j
        const x = 0.694 + 0.021 * Math.sin(i + j)
        b.beam([0.006, y, z], [x, y, z], 0.045, i % 2 ? cane : '#a5864e', 0.039, 8)
        for (const k of sides) {
          const end = k > 0 ? x : 0.006
          b.beam([end, y, z], [end + k * 0.002, y, z], 0.032, '#765334', 0.031, 8)
        }
      }
    for (const x of [0.14, 0.56])
      for (const s of sides) {
        b.beam([x, deck, s * 0.259], [x, 0.482, s * 0.106], 0.009, keel)
        b.beam([x, 0.482, s * 0.106], [x, 0.482, 0], 0.009, keel)
      }
    return
  }
  for (let i = 0; i < 3; i++) {
    const x = 0.133 + 0.22 * i
    for (const s of sides) {
      const z = 0.115 * s
      if (variant === 1) {
        // Glazed wine jars, stopped with red cloth and cord.
        oval(b, x, 0.347, z, 0.1, 0.124, 0.1, i % 2 ? '#675042' : '#526465', 12)
        b.beam([x, 0.441, z], [x, 0.48, z], 0.061, '#a2412a', 0.044, 10)
        b.beam([x, 0.455, z], [x, 0.464, z], 0.057, cane, 0.053, 10)
      } else {
        for (let j = 0; j < (i === 1 ? 2 : 1); j++) {
          const h = deck + j * 0.149
          b.box(x, h, z, 0.205, 0.14, 0.207, i === 1 ? '#c28b50' : '#b57843', false)
          b.box(x, h + 0.12, z, 0.213, 0.022, 0.215, '#d4a467', false)
          b.box(x, h + 0.04, z + s * 0.105, 0.037, 0.074, 0.004, '#ebd9ad', false)
          b.box(x, h + 0.072, z + s * 0.108, 0.019, 0.024, 0.003, '#973e27', false)
          for (const k of sides) b.box(x + 0.058 * k, h, z, 0.014, 0.149, 0.219, cord, false)
        }
      }
    }
  }
  if (variant === 1) {
    for (const s of sides) {
      b.box(0.353, deck, 0.227 * s, 0.653, 0.054, 0.024, timber, false)
      b.box(0.353 + s * 0.337, deck, 0, 0.023, 0.054, 0.477, timber, false)
    }
  }
}

function stay(b, a, c) {
  const mid = a.map((v, i) => (v + c[i]) / 2 - (i === 1 ? 0.032 : 0))
  b.beam(a, mid, 0.004, cord, 0.004, 4)
  b.beam(mid, c, 0.004, cord, 0.004, 4)
}

function sail(b, fore, { cloth, flag }, variant) {
  const x = fore ? 0.828 : -0.109,
    height = (fore ? [1.53, 1.64, 1.41] : [2.024, 1.933, 1.988])[variant]
  const mast = (h) => [x - 0.046 * (h - deck), h, 0]
  b.beam(mast(deck), mast(height), fore ? 0.023 : 0.029, timber, 0.012, 10)
  for (const h of [0.25, 0.295, height - 0.1])
    b.beam(mast(h), mast(h + 0.019), h > 1 ? 0.017 : 0.034, cane, h > 1 ? 0.017 : 0.034, 8)
  const bays = fore ? 5 : 7
  // Each horizontal batten is straight. Canvas bellies out in the
  // spaces between them, tapering into the high aft peak.
  function panel(t, u) {
    const base = (fore ? 0.616 : 0.682) - u * 0.109
    const h = base + t * (height - 0.167 - 0.183 * u - base)
    const span = ((1 - 0.34 * t) * u - 0.539 + 0.09 * t) * (fore ? 0.77 : 1)
    const belly = 0.047 + 0.043 * Math.sin(t * Math.PI) + 0.019 * Math.sin(t * bays * Math.PI) ** 2
    return [mast(h)[0] + 0.86 * span + 0.5 * belly, h, 0.5 * span - 0.86 * belly]
  }
  for (let i = 0; i <= bays; i++) {
    const t = i / bays
    const heavy = i === 0 || i === bays
    const r = heavy ? 0.012 : 0.007
    b.beam(panel(t, -0.019), panel(t, 1.019), r, heavy ? timber : '#946037', r, 6)
    const tie = panel(t, (0.539 - 0.09 * t) / (1 - 0.34 * t))
    b.beam(mast(tie[1]), tie, 0.009, cord, 0.007, 5)
    if (i === bays) break
    for (let j = 0; j < 3; j++) {
      const start = t + j / (3 * bays),
        end = t + (j + 1) / (3 * bays)
      for (let k = 0; k < 7; k++) {
        const l = k / 7,
          u = (k + 1) / 7
        b.quad(
          panel(start, l),
          panel(start, u),
          panel(end, u),
          panel(end, l),
          cloth,
          0.98 + 0.042 * Math.cos(k * 5 + i),
        )
      }
      for (const u of [0, 1]) b.beam(panel(start, u), panel(end, u), 0.004, cane, 0.004, 4)
    }
  }
  const peak = mast(height - 0.072)
  // Lead each shroud past the near face of the cloth, and take the
  // forward stay from the yardarm to keep it clear of the filling sail.
  if (fore) stay(b, panel(1, 1.017), [1.41, 0.366, -0.16])
  else stay(b, peak, [-1.344, 0.338, -0.216])
  stay(b, peak, [x + 0.022, deck, 0.287])
  stay(b, panel(0, 0), fore ? [0.488, 0.278, -0.333] : [-0.604, 0.28, -0.331])
  for (const u of [0.083, 0.836]) stay(b, peak, panel(1, u))
  // Two tapered streamers curl independently from the masthead.
  const tip = (t, j) => [
    mast(height)[0] - t * (fore ? 0.265 : 0.388),
    height - 0.04 + 0.034 * Math.sin(6 * t) + 0.04 * j * (1 - 0.65 * t),
    0.039 * Math.sin(8 * t),
  ]
  for (let j = 0; j < 9; j++) {
    const a = j / 9,
      c = (j + 1) / 9
    b.quad(tip(a, -1), tip(c, -1), tip(c, 1), tip(a, 1), flag)
  }
}

function fittings(b) {
  // Raised stern rail and mooring posts, clear of the rower's blade.
  for (const x of [-1.344, -0.936]) {
    b.box(x, 0.285, -0.216, 0.032, 0.162, 0.033, timber, false)
    b.box(x, 0.447, -0.216, 0.039, 0.011, 0.039, brass, false)
  }
  b.beam([-1.344, 0.418, -0.216], [-0.936, 0.418, -0.216], 0.012, timber)
  for (const s of sides) {
    b.box(1.236, 0.264, s * 0.113, 0.041, 0.146, 0.04, timber, false)
    b.beam([1.236, 0.379, s * 0.105], [1.236, 0.379, s * 0.154], 0.032, keel, 0.032, 8)
  }
  b.beam([1.236, 0.379, -0.106], [1.236, 0.379, 0.106], 0.038, cane, 0.038, 10)
  for (let i = -2; i <= 2; i++)
    b.beam([1.236, 0.379, i * 0.026], [1.236, 0.379, i * 0.026 + 0.015], 0.04, cord, 0.04, 8)
  const spiral = (j, side) => {
    const r = 0.027 + 0.0014 * j + side * 0.0065,
      a = (TAU * j) / 15
    return [-1.135 + r * Math.cos(a), 0.292, -0.066 + r * Math.sin(a)]
  }
  for (let j = 0; j < 45; j++) b.quad(spiral(j, -1), spiral(j + 1, -1), spiral(j + 1, 1), spiral(j, 1), cane)
}

export function riverFreighter(b, variant = 0) {
  const colors = livery[variant]
  hull(b, colors)
  cabin(b, colors, variant)
  cargo(b, variant)
  fittings(b)
  sail(b, false, colors, variant)
  sail(b, true, colors, variant)
}
