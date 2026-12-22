import { face } from './face.js'
import { headwear, robe, inRobe, wideSleeve, bands } from './robes.js'
import { luteGrip, strawHat } from './crafts.js'
import { rosette } from './basketry.js'
import { oval } from './ornament.js'
import { TAU, washPanel } from './ink.js'
import { commoners } from './residents.js'
import { garments } from './costume.js'

// Local units from the soles to the eyes. Hats and props do not change this scale.
export const eyeHeight = 0.207
export const adultFace = 0.032
export const childhood = ['child', 'pinwheel', 'youngster']
export const stature = (job) => (childhood.includes(job) ? 0.72 : 1)

const ink = '#312620',
  thread = '#f7e7c7'
const cotton = [
  ['#5d7977', '#425451'],
  ['#b28763', '#665340'],
  ['#807769', '#57483e'],
  ['#95827f', '#745952'],
  ['#6c8091', '#41556c'],
  ['#9c724f', '#675337'],
  ['#a9a27e', '#687149'],
  ['#ab7260', '#784a41'],
  ['#86998d', '#586a5d'],
  ['#c2ae82', '#876c48'],
  ['#727480', '#454c5a'],
  ['#789598', '#526e6d'],
]
const tones = ['#edb087', '#eeba95', '#da996d', '#f1be9a']
export function appearance(i, job) {
  const plain = commoners.includes(job),
    little = childhood.includes(job)
  const old = ['elder', 'granny'].includes(job),
    woman = ['woman', 'granny', 'lady', 'musician', 'florist', 'weaver'].includes(job)
  const long = woman || ['monk', 'scholar', 'clerk', 'teller', 'doctor', 'elder'].includes(job)
  const [color, trim] = garments[job] ?? cotton[(i * 7 + (woman ? 1 : 0)) % cotton.length]
  return {
    i,
    job,
    plain,
    little,
    old,
    woman,
    long,
    color,
    trim,
    skin: tones[(i * 7 + 1) % 4],
    hair: old ? (i % 2 ? '#837d70' : '#a6a398') : ink,
  }
}
// Horizontal sections of a garment, a face or a bun. Each band has a
// separate radius at the front and the sides, and a small horizontal shift.
function profile(b, rows, hue, sides = 14, pleats = 0) {
  const point = ([y, a, d, x = 0], j) => {
    const t = (TAU * j) / sides
    const k = 1 + (j % 2 ? pleats : -pleats)
    return [x + Math.cos(t) * a * k, y, Math.sin(t) * d * k]
  }
  for (let k = 1; k < rows.length; k++) {
    for (let j = 0; j < sides; j++) {
      const a = rows[k - 1],
        d = rows[k]
      b.quad(
        point(a, j),
        point(d, j),
        point(d, j + 1),
        point(a, j + 1),
        hue,
        1 + (j % 2 ? 1 : -1) * pleats * 0.95,
      )
    }
  }
}
export { face }

export function coiffure(b, a) {
  const { job, i, plain, old, woman, little, hair, skin } = a
  const w = little ? 0.035 : adultFace
  b.beam([0, 0.153, 0], [0.003, 0.2, 0], 0.015, skin, 0.013, 9)
  face(b, 0.005, eyeHeight, w, skin, little, old, a)
  if (job === 'monk') return
  // Layer the locks over the skull. Dip just in front of each ear,
  // then sweep back towards the bun. The glazes follow the same curves.
  b.at(0.005, eyeHeight, 0, 0, w, () => {
    const n = 28
    function lock(j, band, extra = 0) {
      const a = (TAU * j) / n,
        c = Math.cos(a),
        s = Math.sin(a)
      const temple = Math.exp(-52 * (c - 0.25) ** 2)
      const edge =
        0.545 - 0.428 * (1 - c) - 0.26 * Math.max(0, -c) - 0.24 * temple - 0.046 * Math.cos(a * 5 + 0.21)
      const r = 0.988 - 0.31 * Math.max(0, edge) ** 2
      const [x, y, width, depth] = [
        [-0.03, edge, r - 0.053, r - 0.05],
        [-0.044, edge + 0.034, r + 0.037, r + 0.016],
        [-0.099, 0.45 + 0.41 * edge, 1.045 - 0.23 * Math.max(0, edge), 1.005 - 0.18 * Math.max(0, edge)],
        [-0.147, 0.875 + 0.045 * c, 0.841, 0.835],
        [-0.206, 1.081, 0.574, 0.564],
        [-0.232, 1.165, 0.298, 0.297],
        [-0.24, 1.19, 0, 0],
      ][band]
      return [x + c * (width + extra), y, s * (depth + extra)]
    }
    const start = b.v.length
    for (let j = 0; j < n; j++) {
      for (let k = 1; k <= 6; k++) {
        const hue = 0.885 + 0.127 * Math.cos(j * 2.39) + 0.045 * k
        if (k === 6) b.tri(lock(j, 5), lock(j, 6), lock(j + 1, 5), hair, hue)
        else b.quad(lock(j, k - 1), lock(j, k), lock(j + 1, k), lock(j + 1, k - 1), hair, hue)
      }
    }
    for (const s of [-1, 1]) {
      for (let j = 1; j < 11; j++) {
        // Taper individual strands to a point below the crown.
        const glint = old ? '#c1b7a2' : j % 2 ? '#573e31' : '#473329'
        const p = (k, offset) => lock(s * (j + 0.15 * k + offset), k, 0.012)
        for (let k = 1; k < 5; k++) {
          b.quad(p(k, 0), p(k + 1, 0), p(k + 1, k === 4 ? 0 : 0.058), p(k, k === 1 ? 0 : 0.058), glint)
        }
      }
      b.tri([0.399, 0.212, s * 0.918], [0.16, -0.205, s * 0.95], [0.176, 0.134, s * 0.998], hair)
    }
    b.round(start, -0.092, 0.094, 0, 1.01, 1.14, 1, 0.84)
  })
  if (job === 'youngster') {
    for (const s of [-1, 1]) {
      b.ball(-0.007, 0.238, s * 0.026, 0.015, 0.014, 0.014, hair)
      b.beam([-0.007, 0.231, s * 0.026], [-0.007, 0.235, s * 0.026], 0.011, '#7f5039', 0.012)
    }
  } else if (woman) {
    const low = plain ? old || i % 3 !== 0 : job === 'weaver'
    const tx = low ? -0.036 : -0.016,
      ty = low ? 0.207 : job === 'musician' ? 0.249 : 0.241
    oval(b, tx, ty, 0, 0.018, low ? 0.017 : 0.023, 0.022, hair)
    oval(b, tx - 0.009, ty + 0.004, 0, 0.015, 0.014, 0.023, hair)
    if (!plain) {
      b.beam([tx, ty - 0.005, -0.036], [tx + 0.004, ty + 0.003, 0.036], 0.0022, '#c28a48', 0.0018, 5)
      const c = { weaver: '#ebe8cb', florist: '#e65552', musician: '#f5bc72', lady: '#f3a99b' }[job] ?? thread
      for (const s of [-1, 1]) {
        const p = [tx + 0.004, ty + 0.003, 0.028 * s]
        b.at(...p, 0, 0.001, () => rosette(b, 0, 0, 0, s === 1 ? 11 : 7, c, -s * 1.25))
        if (job === 'musician' || job === 'lady') {
          b.line(p, [tx + 0.009, ty - 0.021, 0.038 * s], '#d7a358')
          oval(b, tx + 0.009, ty - 0.021, 0.038 * s, 0.0035, 0.006, 0.0035, '#d4e0be', 6)
        }
      }
    }
  } else if (plain) {
    if (!old && i % 3 === 1) {
      profile(
        b,
        [
          [0.218, 0.038, 0.037],
          [0.228, 0.037, 0.037],
          [0.243, 0.032, 0.031, -0.004],
          [0.252, 0.021, 0.019, -0.01],
          [0.254, 0, 0, -0.015],
        ],
        a.trim,
        12,
      )
      b.tri([-0.025, 0.238, 0], [-0.033, 0.224, 0.013], [-0.061, 0.176, 0.003], a.trim)
    } else {
      b.ball(-0.011, 0.247, 0, 0.016, 0.017, 0.016, hair)
      b.beam([-0.011, 0.238, 0], [-0.011, 0.244, 0], 0.016, a.trim, 0.015, 10)
    }
    if (old) {
      for (let i = -3; i <= 3; i++) {
        const tip = [0.036 - 0.001 * Math.abs(i), 0.15 + 0.0016 * i * i, i * 0.0021]
        const root = [0.03 - 0.0008 * Math.abs(i), 0.184, i * 0.0036]
        b.beam(root, tip, 0.0047, i % 2 ? hair : '#9b9385', 0.0007, 7)
      }
      for (const s of [-1, 1]) {
        b.beam([0.037, 0.194, 0.0007 * s], [0.033, 0.193, 0.011 * s], 0.0015, hair, 0.0018)
        b.beam([0.033, 0.193, 0.011 * s], [0.026, 0.185, 0.017 * s], 0.0018, hair, 0.0006)
      }
    }
  } else if (['farmer', 'angler', 'herbalist', 'porter'].includes(job)) {
    b.at(0, 0, 0, 0, 0.001, () => strawHat(b, job))
  } else if (inRobe(job)) {
    b.at(0, 0, 0, 0, 0.001, () => headwear(b, job))
  } else if (['traveller', 'fan', 'light'].includes(job)) {
    const dye = job === 'traveller' ? '#685243' : job === 'fan' ? '#36535c' : '#25384a'
    profile(
      b,
      [
        [0.219, 0.037, 0.037],
        [0.231, 0.037, 0.036],
        [0.245, 0.034, 0.034, -0.004],
        [0.253, 0.024, 0.025, -0.009],
        [0.258, 0, 0, -0.012],
      ],
      dye,
      12,
    )
    b.beam([0, 0.222, 0], [0, 0.228, 0], 0.038, job === 'traveller' ? '#a8794d' : '#48636a', 0.038, 12)
    for (const s of [-1, 1]) {
      b.tri([-0.025, 0.228, 0.025 * s], [-0.034, 0.222, 0.013 * s], [-0.049, 0.184, 0.029 * s], dye)
    }
    if (job === 'fan') oval(b, 0.039, 0.226, 0, 0.002, 0.004, 0.004, '#b7d5bd', 7)
  }
}
export function clothes(b, a) {
  if (inRobe(a.job)) return b.at(0, 0, 0, 0, 0.001, () => robe(b, a))
  const { color, trim, plain, woman, long, little, i, job } = a
  const hem = long ? 0.022 : little ? 0.064 : plain ? 0.049 + (i % 3) * 0.007 : 0.059
  const hemWidth = long ? 0.046 : 0.04
  const skirt =
    woman && plain
      ? cotton[(i * 5 + 6) % cotton.length][0]
      : ({ lady: '#8f5046', musician: '#663755', florist: '#8c4f48', weaver: '#464e6d' }[job] ?? color)
  const pleat = long ? 0.04 : 0.025
  const row = (y, w, hue, fold = 0) => [y, w * 0.88, w, 0, hue, fold]
  const skirtStart = b.v.length
  bands(
    b,
    [
      row(hem, hemWidth, skirt, pleat),
      row(hem + 0.003, hemWidth, skirt, pleat),
      row(0.089, 0.033, skirt, pleat),
      row(0.113, 0.03, skirt, 0.021),
    ],
    long ? 20 : 16,
    [0.39, 0.84, 1, 0.46],
  )
  b.round(skirtStart, 0, (hem + 0.113) * 0.5, 0, hemWidth * 0.88, 0.12, hemWidth, 0.64)
  const jacket = b.v.length
  bands(
    b,
    [
      row(0.105, 0.028, color),
      row(0.124, 0.029, color),
      row(0.151, 0.0355, color),
      row(0.162, 0.033, color),
      row(0.171, 0.019, color),
      row(0.171, 0.014, color),
    ],
    12,
    [0.46, 0.76, 1, 1, 0.79, 0.64],
  )
  bands(b, [row(0.104, 0.035, trim), row(plain ? 0.113 : 0.116, 0.034, trim)], 12, [0.45, 0.97])
  b.round(jacket, 0, 0.131, 0, 0.031, 0.062, 0.035, 0.71)
  // Each lapel has an inked return, a light linen lining and a narrow
  // facing dyed to match the sash. The outer band passes over the seam.
  const collar = plain ? '#d9c8a7' : '#ebd9b7'
  const band = (points, sign) => {
    const start = b.v.length
    const edges = points.map(([y, r, t]) =>
      [-0.145, -0.088, 0.067, 0.118].map((k) => {
        const theta = (t + k) * sign
        const lift = sign < 0 ? 0.00083 : 0.00149
        return [(r * 0.88 + lift) * Math.cos(theta), y, (r + lift) * Math.sin(theta)]
      }),
    )
    for (let j = 1; j < edges.length; j++) {
      const [p, q, r, s] = edges[j - 1],
        [u, v, w, x] = edges[j]
      washPanel(b, p, q, v, u, color, 0.89, 0.78, 0.42, 0.79)
      washPanel(b, q, r, w, v, collar, 0.89, 0.86, 0.66, 1)
      washPanel(b, r, s, x, w, trim, 0.87, 0.77, 0.9, 0.53)
    }
    b.round(start, 0, 0.138, 0, 0.031, 0.051, 0.036, 0.76)
  }
  const neck = [
    [0.171, 0.019, -1.14],
    [0.167, 0.027, -0.84],
    [0.162, 0.033, -0.56],
    [0.151, 0.0355, -0.265],
    [0.142, 0.0334, 0],
  ]
  band(neck, -1)
  band([...neck, [0.133, 0.031, 0.34], [0.124, 0.029, 0.64], [plain ? 0.112 : 0.115, 0.029, 0.97]], 1)
  // Tapered strokes pull inward at the knot, following the creases of the fabric.
  b.tri([0.022, 0.113, -0.017], [0.024, 0.113, -0.014], [0.028, 0.135, -0.011], color, 0.61)
  for (const side of [-1, 1]) {
    b.tri(
      [0.024, 0.104, 0.018 * side],
      [0.023, 0.104, 0.0195 * side],
      [0.022, 0.086, 0.023 * side],
      skirt,
      0.55,
    )
  }
  if (!plain && job !== 'monk') b.beam([0.028, 0.104, 0.012], [0.029, 0.116, 0.012], 0.004, trim)
  if (!plain && woman) outerRobe(b, a)
  if (a.old || a.woman) {
    const y = a.old ? 0.079 : 0.093
    b.tri([-0.027, 0.112, 0.017], [-0.033, y, 0.015], [-0.025, y + 0.007, 0.023], trim)
  }
}
// The split sides hang away from the pleated skirt. A contrasting inner
// facing and continuous piping follow the actual cloth, including at the hem.
function outerRobe(b, a) {
  const rows = [
    [0.169, 0.027, 0.95],
    [0.15, 0.037, 0.59],
    [0.115, 0.034, 0.47],
    [0.094, 0.036, 0.5],
    [0.058, 0.044, 0.64],
    [a.job === 'florist' ? 0.049 : 0.036, 0.049, 0.78],
  ]
  const piping = '#cba478'
  const wash = [0.77, 1, 0.69, 0.97, 0.86, 0.5]
  const at = (i, j, s) => {
    const [y, r, opening] = rows[i],
      t = opening + ((Math.PI - opening) * j) / 10
    const f = r * (j % 2 ? 1.02 : 1)
    return [
      0.9 * f * Math.cos(t),
      y - (i === 5 ? 0.004 * Math.sin((Math.PI * j) / 10) : 0),
      s * f * Math.sin(t),
    ]
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 10; j++) {
      for (let k = 0; k < 5; k++) {
        const p = at(k, j, s),
          q = at(k + 1, j, s),
          u = at(k + 1, j + 1, s),
          v = at(k, j + 1, s)
        if (!j) {
          const r = at(k, 0.2, s),
            t = at(k + 1, 0.2, s)
          washPanel(b, p, r, t, q, a.trim, wash[k], wash[k + 1], 0.82, 0.43)
          washPanel(b, r, v, u, t, a.color, wash[k], wash[k + 1], 0.73, 1)
        } else washPanel(b, p, v, u, q, a.color, wash[k], wash[k + 1], j % 2 ? 1 : 0.85, j % 2 ? 0.85 : 1)
      }
    }
    washPanel(
      b,
      [0.031, 0.113, 0.004 * s],
      [0.031, 0.113, 0.008 * s],
      [0.036, 0.066, 0.018 * s],
      [0.036, 0.066, 0.016 * s],
      piping,
      0.65,
      0.94,
      0.75,
      1,
    )
    b.ball(0.036, 0.063, 0.017 * s, 0.004, 0.005, 0.004, a.trim)
  }
}
export function sleeve(b, a, s, hold) {
  if (inRobe(a.job)) return b.at(0, 0, 0, 0, 0.001, () => wideSleeve(b, a, s))
  const loose = a.woman || a.long,
    music = a.job === 'musician'
  const target = music ? luteGrip(s) : null
  const hand =
    a.job === 'porter' && hold
      ? [0.066, 0.01, 0.014]
      : music
        ? [target[0] * 0.001, target[1] * 0.001 - 0.157, target[2] * 0.001 - s * 0.032]
        : hold
          ? [0.073, -0.016, s * 0.015]
          : [0.028, -0.077, s * 0.011]
  if (a.job === 'potter') hand.splice(0, 3, 0.084, -0.046, s * 0.001)
  if (a.job === 'baker') hand.splice(0, 3, 0.079, -0.039, s * 0.014)
  const wrist = hold
    ? [hand[0] - 0.015, hand[1] - (music && s < 0 ? 0.014 : 0.002), hand[2] + (music ? 0.009 * s : 0)]
    : [0.022, -0.066, s * 0.012]
  const elbow = music ? (s > 0 ? [0.026, -0.042, 0.028] : [0.017, -0.015, -0.025]) : [0.009, -0.038, s * 0.01]
  const cuff = a.plain ? a.trim : thread
  // The shoulder cap, bent elbow and cuff share rings, so the outline
  // remains continuous whether carrying a basket or walking empty-handed.
  const rings = Array.from({ length: 12 }, (_, j) => {
    const angle = (j * TAU) / 12,
      h = Math.cos(angle),
      w = Math.sin(angle)
    const radius = loose ? 0.02 : 0.014
    const sag = (1 - h) * (loose ? 0.012 : 0.003)
    const bend = hold ? 0.012 : 0.004
    const from = [elbow[0] + (hold ? 0.01 : 0.017) * h, elbow[1] + bend * h, elbow[2] + 0.017 * w]
    const to = [
      wrist[0] + (hold ? -0.004 : radius) * h,
      wrist[1] + (hold ? radius * h - sag : 0.004 * h),
      wrist[2] + radius * w,
    ]
    const at = (t) => from.map((v, i) => v + (to[i] - v) * t)
    return [
      [h * 0.014, 0.007, w * 0.014 - 0.005 * s],
      [h * 0.02, -0.004, w * 0.02 - 0.005 * s],
      from,
      at(0.76),
      at(0.86),
      at(0.96),
      to,
    ]
  })
  const cloth = b.v.length
  const wash = [1.03, 0.97, 0.71, 1, 0.89, 0.76, 0.44]
  const shade = loose ? 0.77 : 0.89
  for (let j = 0; j < rings.length; j++) {
    const a0 = rings[j],
      a1 = rings[(j + 1) % rings.length]
    b.tri(a0[0], a1[0], [0, 0.011, -0.005 * s], a.color)
    for (let i = 1; i < a0.length; i++) {
      const edge = i === 4 || i === 6
      washPanel(
        b,
        a0[i - 1],
        a1[i - 1],
        a1[i],
        a0[i],
        edge ? a.trim : a.color,
        edge ? 0.52 : wash[i - 1],
        wash[i],
        j % 2 ? shade : 1,
        j % 2 ? 1 : shade,
      )
    }
    b.tri(a0[6], a1[6], wrist, a.trim, 0.42)
  }
  b.round(cloth, 0.005, -0.023, 0.005 * s, hold ? 0.047 : 0.025, hold ? 0.042 : 0.067, 0.025, 0.55)
  // Two fine folds taper from the elbow. Tint them with the cloth's own
  // dye so they share the sleeve's lighting and thin out in distant views.
  const edge = (i, t) => {
    const ring = rings[(12 + s * i) % 12]
    const point = ring[2].map((v, k) => v + (ring[3][k] - v) * t)
    point[2] += 0.00052 * s
    return point
  }
  for (const i of [2, 4]) {
    const u = edge(i, 0.04),
      v = edge(i + 1, 0.04)
    b.tri(
      u,
      u.map((x, j) => x + (v[j] - x) * 0.16),
      edge(i, i === 2 ? 0.79 : 0.51),
      a.color,
      0.53,
    )
  }
  if (a.woman && !a.plain) {
    // Fine lozenges stitched inside the facing, following the cuff as it turns.
    const stitch = (u, v) => [(u[0] + v[0]) * 0.5, (u[1] + v[1]) * 0.5, (u[2] + v[2]) * 0.5 + s * 0.00036]
    for (let j = 1; j < 5; j++) {
      const near = rings[(12 + j * s) % 12],
        far = rings[(12 + (j + 1) * s) % 12]
      b.quad(
        stitch(near[3], far[3]),
        stitch(far[3], far[4]),
        stitch(near[4], far[4]),
        stitch(near[4], near[3]),
        '#d5ad78',
        0.75,
      )
    }
  }
  const end = wrist.map((v, i) => v * 0.39 + hand[i] * 0.61)
  b.beam(wrist, end, 0.013, cuff, 0.011, 9)
  oval(b, ...hand, 0.011, 0.0105, 0.01, a.skin, 8)
  b.ball(hand[0] + 0.007, hand[1] + 0.005, hand[2] - 0.004 * s, 0.005, 0.006, 0.005, a.skin)
  if (music)
    for (let j = -1; j <= 1; j++) {
      const p = [hand[0] + 0.004, hand[1] + j * 0.004, hand[2] - 0.003 * s]
      b.beam(p, [p[0] + (s > 0 ? -0.008 : 0.004), p[1] - 0.002, p[2] - 0.014 * s], 0.0026, a.skin, 0.0018)
    }
}
