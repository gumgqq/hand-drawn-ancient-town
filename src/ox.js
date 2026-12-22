import {
  Vector3,
  Color,
  Sphere,
  Mesh,
  BufferGeometry,
  BufferAttribute,
  Float32BufferAttribute,
  DynamicDrawUsage,
} from 'three'
import { AnimalInk, loft, mix, oval, profileAt, stroke } from './fauna.js'
import { TAU } from './ink.js'

// Part coordinates below are thousandths of one tile. The guide is shared
// with the driver's reins in cart space, and the bit moves with the head.
export const reinGuide = new Vector3(0.549, 0.299, 0.103)
const coat = '#ac6531',
  ink = '#3c281f',
  straw = '#e4b475',
  halter = '#612e1f',
  knot = '#ac4b2b',
  bronze = '#b47a3a'

function piece(draw) {
  const b = new AnimalInk()
  b.at(0, 0, 0, 0, 0.001, draw)
  return b.build()
}

function cord(b, path, radius, pigment) {
  for (let i = 1; i < path.length; i++) b.beam(path[i - 1], path[i], radius, pigment, radius, 6)
}

// Contours run from the dock of the tail to the poll. Each section
// specifies the spine, underbelly and half-breadth independently.
const barrel = [
  [307, 215, 213, 2],
  [312, 237, 180, 33],
  [317, 249, 155, 46],
  [326, 255, 143, 57],
  [339, 260, 134, 66],
  [354, 266, 131, 72],
  [367, 269, 130, 74],
  [381, 268, 131, 70],
  [398, 264, 131, 66],
  [414, 261, 127, 64],
  [427, 259, 120, 66],
  [441, 259, 114, 68],
  [456, 262, 111, 74],
  [473, 266, 110, 77],
  [489, 271, 111, 77],
  [501, 276, 113, 77],
  [515, 283, 114, 78],
  [529, 287, 115, 78],
  [542, 286, 114, 76],
  [555, 282, 113, 72],
  [569, 277, 112, 66],
  [581, 271, 112, 60],
]

const circles = 32,
  outer = 7,
  inner = 14
const sockets = [
  { x: 2, front: false },
  { x: 14, front: true },
]
const span = inner - outer,
  sides = 4 * span
const ring = Array.from({ length: sides }, (_, i) => {
  const a = ((i - span * 0.5) * TAU) / sides
  return [Math.sin(a), Math.cos(a)]
})

const falloff = (x, y) => Math.exp(-x * x - y * y)

// Dorsal stripe, burnished hip and withers, dark neck and warm pale
// undercoat. Washes follow the muscle planes rather than the grid.
function skinColor(x, y, width) {
  const rib = x - 452 + 0.22 * (y - 174)
  const hip = falloff((x - 360) / 32, (y - 220) / 50)
  const shoulder = falloff((x - 525 + 0.33 * (y - 220)) / 29, (y - 219) / 52)
  const flank = falloff((x - 404) / 22, (y - 207) / 40)
  const red = mix(
    '#b66933',
    '#642f1b',
    0.24 + 0.62 * Math.max(0, (x - 463) / 136) + 0.23 * flank + 0.07 * Math.cos(0.067 * x + 0.026 * y),
  )
  const glow = mix(
    red,
    '#d79d59',
    0.26 * hip + 0.16 * shoulder + 0.12 * Math.sin(y * 0.062 - x * 0.03) * width,
  )
  const ribs = falloff(rib / 42, (y - 172) / 69)
  const mane = falloff((x - 505) / 110, (y - 254) / 58) * (1 - width) ** 2
  const hide = mix(
    glow,
    '#46271b',
    0.51 * mane + 0.12 * ribs * (1 + 0.65 * Math.cos(0.352 * rib)) + 0.22 * flank,
  )
  const belly = falloff((x - 448) / 72, (y - 108) / 33)
  const wool = mix(hide, '#ddbc88', belly * (0.72 - 0.56 * width))
  const fold = (0.5 + 0.45 * Math.sin((x + 0.19 * y) * 0.62)) * falloff((x - 586) / 26, (y - 121) / 55)
  return mix(wool, '#371f18', fold * 0.75 + Math.max(0, (135 - y) / 74) * Math.max(0, (x - 515) / 75))
}

function trunk(i, t) {
  const [x, back, belly, r] = barrel[i],
    c = Math.cos(t),
    s = Math.sin(t)
  const h = (back + belly) * 0.5 + (back - belly) * c * 0.5
  if (i === 0) return [x, h, s * r]
  const hip = falloff((x - 363) / 27, (h - 234) / 29)
  const shoulder = falloff((x - 519 + 0.39 * (h - 226)) / 22, (h - 215) / 53)
  const ribs = falloff((x - 455) / 40, (h - 172) / 61) * Math.sin(0.352 * (x + 0.22 * (h - 174)))
  const spine = Math.max(0, c) ** 9 * (2 + 3 * shoulder)
  const flank = falloff((x - 403 - 0.26 * (h - 220)) / 20, (h - 209) / 33)
  // Keep the loose pleats continuous with the brisket and the jaw.
  const dewlap = falloff((x - 583) / 28, 0) * Math.max(0, -c) ** 18
  const ripple = Math.sin((x + 0.19 * h) * 0.62)
  const y = h + spine - dewlap * (19 + 4 * ripple)
  const z =
    s *
    (r * (1 - 0.034 * c) +
      (hip * 7 + shoulder * 6 - flank * 7 + ribs * 1.47) * s * s -
      2.7 * Math.sin(c * 3) +
      5.4 * ripple * falloff((x - 591) / 26, (h - 133) / 49))
  return [x, y, z]
}

function drawBody(b) {
  const point = (u, t) => {
    const i = Math.floor(u),
      a = trunk(i, t),
      c = trunk(i + 1, t)
    return [
      a[0] + (c[0] - a[0]) * (u - i),
      a[1] + (c[1] - a[1]) * (u - i) + 0.73 * Math.cos(t),
      a[2] + (c[2] - a[2]) * (u - i) + 0.73 * Math.sin(t),
    ]
  }
  // Small clusters of short strokes turn in the direction of the coat.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 73; j++) {
      const start = 2.8 + 16.9 * b.rand()
      const t = (start > 10 && start < 13 ? 1.83 : 1) * b.rand() + 0.095
      for (let k = 0; k < 3; k++) {
        const l = 0.27 + 0.55 * b.rand()
        const a = start + b.rand() * 0.17
        stroke(
          b,
          (u, v) => point(a - l * u, s * (t + 0.027 * k + 0.12 * u + 0.019 * Math.sin(3 * u) + v * 0.0065)),
          j % 3 === 0 ? '#874823' : j % 3 === 1 ? '#9d5227' : '#b67139',
          4,
        )
      }
    }
    for (let j = 0; j < 74; j++) {
      const start = 12.3 + 8.9 * b.rand()
      const l = 0.44 + 0.58 * b.rand()
      const t = b.rand() * 0.16
      stroke(
        b,
        (u, v) => {
          const [x, y, z] = point(start - l * u, s * (t + 0.14 * u + 0.015 * v))
          return [x, y + 0.86 * Math.sin(u * 3.16), z]
        },
        j % 3 === 0 ? '#623620' : '#793f24',
        5,
      )
    }
  }
}

// The jaw shares the neck's vertices. A nod gradually turns each ring
// above the collar, leaving the withers and the foot tracks undisturbed.
function neckPoint(u, t, head) {
  const start = trunk(barrel.length - 1, t)
  const end = skull(4, t)
  const c = Math.cos(t),
    s = Math.sin(t)
  const a = 1 - u
  const neck = new Vector3().fromArray(start).multiplyScalar(0.001)
  const first = neck.clone().add(new Vector3(0.011, -0.004 * c, -0.008 * s))
  const jaw = new Vector3().fromArray(end).multiplyScalar(0.001).add(head.position)
  const last = jaw.clone().add(new Vector3(-0.014, 0.006 * c - 0.004, -0.011 * s))
  const p = neck
    .multiplyScalar(a * a * a)
    .addScaledVector(first, 3 * u * a * a)
    .addScaledVector(last, 3 * u * u * a)
    .addScaledVector(jaw, u * u * u)
  const fold = Math.sin(u * 15.5 + c * 0.85) * Math.sin(u * Math.PI)
  const curve = Math.sin(u * Math.PI)
  p.y -= 0.008 * curve * c * c
  p.x += 0.006 * curve * Math.max(0, -c) ** 3
  p.z += 0.0026 * s * fold
  return {
    offset: p.sub(head.position),
    weight: u * u * (3 - 2 * u),
    color: mix(skinColor(start[0], start[1], Math.abs(s)), faceWash(4 / 13, t), u).multiplyScalar(
      0.96 + 0.06 * fold,
    ),
  }
}

function torso(points, colors, faces, head) {
  // Leave an opening on each lower flank. The limbs share the vertices
  // around each opening, so there is no seam as weight shifts between feet.
  const jaw = [],
    neckRows = 7,
    faceRows = 27
  const rows = barrel.length + neckRows + faceRows
  const slots = new Uint16Array(rows * circles)
  const vertex = (i, j) => slots[i * circles + ((j + circles) % circles)]
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < circles; j++) {
      const arc = Math.min(j, circles - j)
      if (arc > outer && arc < inner && sockets.some((o) => i > o.x && i < o.x + span)) continue
      slots[i * circles + j] = points.length / 3
      const t = (j * TAU) / circles
      if (i >= barrel.length) {
        const k = i - barrel.length + 1
        const f = 4 + (9 * (k - neckRows)) / faceRows
        const joint =
          k <= neckRows
            ? neckPoint(k / neckRows, t, head)
            : {
                offset: new Vector3().fromArray(skull(f, t)).multiplyScalar(0.001),
                weight: 1,
                color: faceWash(f / 13, t),
              }
        jaw.push(joint)
        points.push(0, 0, 0)
        const { r, g, b } = joint.color
        colors.push(r, g, b)
        continue
      }
      const [x, y, z] = trunk(i, t)
      points.push(x * 0.001, y * 0.001, z * 0.001)
      const c = skinColor(x, y, Math.abs(Math.sin(t)))
      colors.push(c.r, c.g, c.b)
    }
  }
  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < circles; j++) {
      const arc = Math.min(j, circles - 1 - j)
      if (arc >= outer && arc < inner && sockets.some((o) => i >= o.x && i < o.x + span)) continue
      const a = vertex(i, j),
        b = vertex(i, j + 1),
        c = vertex(i + 1, j),
        d = vertex(i + 1, j + 1)
      faces.push(a, b, c, b, d, c)
    }
  }
  for (const i of [0, rows - 1])
    for (let j = 1; j < circles - 1; j++)
      faces.push(vertex(i, 0), vertex(i, i ? j : j + 1), vertex(i, i ? j + 1 : j))
  const p = new Vector3()
  function nod(vertices) {
    let slot = vertex(barrel.length, 0)
    for (const { offset, weight } of jaw) {
      p.copy(offset).applyQuaternion(head.quaternion)
      if (weight < 1) p.lerp(offset, 1 - weight)
      p.add(head.position)
      vertices.setXYZ(slot++, p.x, p.y, p.z)
    }
  }
  return { vertex, nod }
}

function rim(vertex, x, s) {
  const edge = []
  for (let j = 0; j < span; j++) edge.push(vertex(x + j, s * outer))
  for (let j = 0; j < span; j++) edge.push(vertex(x + span, s * (outer + j)))
  for (let j = 0; j < span; j++) edge.push(vertex(x + span - j, s * inner))
  for (let j = 0; j < span; j++) edge.push(vertex(x, s * (inner - j)))
  return edge
}

function yoke(b) {
  // Recessed centre rests on the padded neck. Both pins reach the shafts.
  const x = reinGuide.x * 1000,
    z = reinGuide.z * 1000,
    y = reinGuide.y * 1000
  const height = (u) => 281 + 15 * Math.exp(-((u / 55) ** 2))
  // Sweep the timber in one continuous strip; separate cylindrical
  // lengths can leave slits between the joints in the front view.
  const railPoint = (u, t) => {
    const f = (u - 0.5) * 240
    const r = 11 - 0.65 * Math.cos(t * 4)
    return [x + r * Math.cos(t), height(f) + r * Math.sin(t), f]
  }
  loft(b, 24, 12, railPoint, (u, t) =>
    mix('#56311d', '#936038', 0.36 + 0.42 * Math.sin(t) + 0.074 * Math.cos(5 * t + 0.72 * Math.sin(u * 14))),
  )
  loft(
    b,
    16,
    8,
    (u, t) => {
      const f = (u - 0.5) * 152
      return [x + 10 * Math.cos(t), height(f) - 10 + 9 * Math.sin(t), f]
    },
    () => ink,
  )
  for (const s of [-1, 1]) {
    const rail = (u) => [x, height(u), s * u]
    b.beam(rail(118), rail(120), 11, ink, 10, 12)
    b.beam([x, height(77) - 10, 76 * s], [x, height(77) - 10, 77 * s], 10, ink, 9, 8)
    for (const j of [78, 86, 115]) b.beam(rail(j), rail(j + 4), 12, j === 115 ? ink : bronze, 12, 8)
    b.beam([x, 279, 98 * s], [x, 188, 98 * s], 7, '#603721', 7, 8)
    for (let j = 0; j < 4; j++) {
      const h = 194 + 5 * j
      b.beam([x, h, 98 * s], [x, h + 4, 98 * s], 15, j % 2 ? '#b0804a' : straw, 15, 7)
    }
    // Two brass eyes hold the driving lines clear of the animal's back.
    loft(
      b,
      14,
      6,
      (u, t) => {
        const r = 8 + 2.3 * Math.cos(t)
        return [x + 2.3 * Math.sin(t), y + r * Math.cos(u * TAU), s * (z + r * Math.sin(u * TAU))]
      },
      (u, t) => mix(bronze, '#dbaf6a', Math.cos(t) * 0.5 + 0.1),
    )
    const collar = [
      [557, 276, 64 * s],
      [565, 238, 78 * s],
      [577, 196, 72 * s],
      [589, 152, 54 * s],
      [591, 121, 33 * s],
      [592, 99, 0],
    ]
    cord(b, collar, 6.6, halter)
    for (const [a, h, w] of collar.slice(1, 4)) b.ball(a, h, w + s * 5, 3.2, 3.2, 3.2, bronze)
  }
  b.beam([592, 100, 0], [592, 94, 0], 5, ink)
  b.beam([592, 83, 0], [592, 96, 0], 13, bronze, 7, 10)
  b.beam([592, 80, 0], [592, 83, 0], 13, straw, 13, 10)
  b.ball(592, 79, 0, 5, 6, 5, ink)
}

// The horn grows sideways from the poll, sweeps back and then up.
// The widely spaced ridges close up as the sheath thickens at its base.
function horn(b, s) {
  const profile = [
    [13, 41, 35, 14],
    [11, 45, 53, 14.9],
    [3, 50, 71, 12.5],
    [-4, 57, 90, 9.4],
    [-5, 68, 105, 7.1],
    [3, 82, 113, 4.5],
    [20, 96, 115, 0.18],
  ]
  const surface = (u, t) => {
    const [x, y, z, r] = profileAt(profile, u * 6)
    const w = r * (1 + 0.063 * Math.sin(55 * u + 1.6 * Math.cos(t)) * (1 - u) + 0.021 * Math.cos(t * 5))
    const a = 1.44 * u,
      f = Math.cos(t) * w,
      h = Math.sin(t) * w
    return [x + f, y + Math.cos(a) * h - f * u * u, s * (z - Math.sin(a) * h)]
  }
  loft(b, 28, 12, surface, (u, t) => {
    const ridge = 0.12 * Math.sin(55 * u + 1.6 * Math.cos(t)) * (1 - u)
    const warm = mix('#705237', '#ead0a0', 0.58 + 0.25 * Math.sin(t) + ridge + 0.057 * Math.sin(4 * t))
    return mix(warm, '#342619', Math.max(0.81 - 3.76 * u, (u - 0.52) * 2.47))
  })
  const ear = (u, t) => {
    const width = 0.15 + 0.85 * Math.sin(Math.PI * u) ** 0.62
    const v = Math.sin(t),
      c = Math.cos(t)
    const bowl = (10 * v * v + 5 * c - 8) * width
    // The outer rim curls toward the cheek and clears the driving lines.
    return [
      14 - 33 * u + bowl + v * 6 * width,
      15 + 14 * u + 3.8 * Math.sin(3.24 * u) + v * 18 * width,
      s * (48 + 67 * u + bowl * 0.45 - v * 3 * width),
    ]
  }
  loft(b, 19, 18, ear, (u, t) => {
    const rose = mix('#6b3122', '#ad6448', 0.2 + 0.61 * Math.sin(3.28 * u) + 0.17 * Math.sin(t))
    const warm = mix('#975528', '#3d231a', u * 0.84 + 0.32 * Math.cos(t))
    const rim = mix(warm, '#d39152', Math.max(0, Math.sin(t)) * 0.52)
    return mix(rim, rose, Math.cos(t) * 1.37 - u * u * 0.49)
  })
  for (let j = 0; j < 21; j++) {
    const a = 0.11 + b.rand() * 0.21,
      t = 0.87 - b.rand() * 1.77
    const l = 0.29 + b.rand() * 0.33
    stroke(
      b,
      (u, v) => {
        const [x, y, z] = ear(a + u * l, t * (1 - 0.42 * u) - 0.08 * Math.sin(3 * u) + v * 0.022)
        return [x + 0.78, y, z + s * 0.64]
      },
      j % 3 ? '#a06343' : '#d09469',
      6,
    )
  }
}

// Oblique rings join the poll to the nose. The lower ends trace the
// jaw independently from the forehead so the cheek sits behind the eye.
const face = [
  [3, 64, -16, -58, 56],
  [23, 64, -5, -64, 60],
  [42, 53, 8, -66, 60],
  [56, 37, 22, -65, 57],
  [65, 16, 36, -69, 47],
  [74, -2, 51, -78, 39],
  [83, -18, 63, -88, 36],
  [93, -31, 79, -94, 38],
  [101, -41, 91, -93, 37],
  [108, -53, 100, -87, 32],
  [109, -69, 107, -72, 2],
]

function skull(i, t, offset = 0) {
  const [a, h, b, y, w] = profileAt(face, i - 3)
  const c = Math.cos(t),
    s = Math.sin(t)
  const brow = 5 * falloff((i - 5.83) / 0.98, (c - 0.51) * 4.4)
  const eye = 2.9 * falloff((i - 5.92) / 0.7, (c - 0.36) * 5.1)
  const cheek = 5 * falloff((i - 4.88) / 1.47, (c + 0.4) * 3.2)
  const hollow = 4 * falloff((i - 6.63) / 0.88, (c + 0.12) * 3.08)
  const bridge = 3.1 * falloff((i - 7.84) / 1.94, (c - 0.86) * 8.1)
  const x = (a + b + (a - b) * c) * 0.5
  return [
    x + offset * c * 0.72,
    (h + y + (h - y) * c) * 0.5 + offset * c * 0.7,
    s * (w + offset + brow - eye + cheek - hollow + bridge),
  ]
}

function faceWash(u, t) {
  const i = u * 13,
    c = Math.cos(t)
  const brow = falloff((i - 5.6) / 1.16, (c - 0.58) * 3.8)
  const socket = falloff((i - 5.88) / 0.9, (c - 0.36) * 5.13)
  const cheek = falloff((i - 5.3) / 1.46, (c + 0.46) * 2.83)
  const nose = falloff((i - 8) / 0.93, (c - 0.04) * 1.2)
  const temple = falloff((i - 3.84) / 1.86, (c - 0.16) * 1.63)
  const base = mix(
    '#994e27',
    '#532d1c',
    0.26 - 0.13 * Math.cos(i * 1.49 - 1.63 * c) + 0.37 * temple + 0.44 * nose,
  )
  const warmth = mix(base, '#d39453', 0.29 * brow + 0.33 * cheek + 0.06 * Math.cos(i * 3.25 + c))
  const orbital = falloff((i - 6.13) / 1.16, (c - 0.37) * 3.61)
  const lid = mix(warmth, '#cc904e', 0.42 * orbital)
  const umber = mix(lid, '#301d16', 0.78 * socket + 0.55 * falloff((i - 2.36) / 1.7, (c - 0.71) * 2.4))
  const blaze = falloff((i - 5.65) / 1.23, (c - 1) * 8.2)
  const ridge = mix(umber, '#ca8d4e', 0.38 * blaze + 0.09 * Math.cos(t * 4 + i * 0.92))
  const muzzle = (i - 8.36 - 0.23 * Math.cos(7 * t) - 0.13 * Math.cos(4 * i + t)) * 0.57
  return mix(ridge, '#e3bf90', Math.max(muzzle, -1.36 * c - 0.78))
}

function oxEye(b, s) {
  // All lids follow the orbit. Give the eye a long dark cornea beneath
  // the heavy upper lid, a horizontal pupil and a narrow sky reflection.
  const draw = (x, y, d) => {
    const i = 6.13 + x * 0.063
    const [, h, , base] = profileAt(face, i - 3)
    const t = Math.acos((2 * (y + 4) - h - base) / (h - base))
    const [a, v, z] = skull(i, t)
    return [a + d * 0.31, v + d * 0.13, s * (z + d * 0.87)]
  }
  const arc = (u) => Math.sin(u * Math.PI)
  const tilt = (u) => -1.24 + 2.48 * u
  stroke(b, (u, v) => draw(-13 + 26 * u, tilt(u) + v * 8.9, 1.25), '#92582e', 17)
  stroke(b, (u, v) => draw(-10 + 20 * u, tilt(u) + v * 6.52, 2.54), '#281b15', 16)
  stroke(b, (u, v) => draw(-7 + 15 * u, 0.27 - u + v * 5.09, 3.28), '#613a23', 12)
  stroke(b, (u, v) => draw(-6 + 13 * u, 0.35 - u + v * 3.54, 3.92), '#221815', 12)
  stroke(b, (u, v) => draw(-4.7 + 8 * u, 1.39 + 1.23 * arc(u) + 0.69 * v, 4.61), '#a48062', 10)
  stroke(b, (u, v) => draw(0.19 + 3.2 * u, 2.67 + 1.36 * v, 5.12), '#ffefcc', 9)
  stroke(b, (u, v) => draw(-12 + 23 * u, tilt(u) + 5.93 * arc(u) + 1.29 * v, 3.46), '#271911', 16)
  stroke(b, (u, v) => draw(-14 + 27 * u, tilt(u) + 2.97 + 5.31 * arc(u) + 0.87 * v, 1.95), '#75432c', 15)
  stroke(b, (u, v) => draw(-11 + 23 * u, tilt(u) - 1.37 - 4.87 * arc(u) + 0.74 * v, 2.31), '#c18b61', 13)
  stroke(b, (u, v) => draw(-12 + 27 * u, tilt(u) - 4.24 - 4.94 * arc(u) + 0.59 * v, 1.05), '#6d3922', 13)
  for (let j = 0; j < 18; j++) {
    const start = b.rand() * 21 - 13
    const y = 8.22 + 0.53 * b.rand() + 4.51 * Math.cos(0.1 * start)
    stroke(
      b,
      (u, v) => draw(start + 4.16 * u, y - 1.77 * u + 0.32 * v, 1.37),
      j % 3 ? '#b97b44' : '#935328',
      5,
    )
  }
  for (let j = 0; j < 9; j++)
    stroke(
      b,
      (u, v) =>
        draw(-13 + j * 1.48 - 3.6 * u, 2 + Math.sin(0.24 * j) * 4 - 1.63 * u + 0.39 * v, 2.6 + 1.1 * u),
      '#3a2117',
      4,
    )
}

function muzzle(b) {
  // Model the nose leather and both inset nostrils on the same surface.
  // Each nostril leans outward, with a raised rim and a darker inner edge.
  const leather = [
    [102, -82, 0.2, 0.3],
    [104, -80, 8.4, 26],
    [104, -74, 13.8, 36],
    [103, -66, 16.3, 40],
    [102, -56, 17.9, 41],
    [100, -47, 15, 37],
    [97, -41, 10.8, 25],
    [95, -38, 1.2, 0.35],
  ]
  const hollow = (i, t) => {
    const a = Math.acos(Math.cos(t))
    return Math.hypot((i - 3.68) * 1.16, (a - 0.742 - 0.132 * (i - 3.68)) * 2.79)
  }
  const pad = (i, t, d = 0) => {
    const [x, y, h, w] = profileAt(leather, i)
    const n = hollow(i, t),
      c = Math.cos(t),
      s = Math.sin(t)
    const depth = 2.57 * Math.exp(-((n - 1) ** 2) * 5) - 8.6 * Math.exp(-n * n * 1.29)
    const cleft = 1.66 * falloff((i - 2.1) / 1.47, s * 11.3)
    return [x + c * (h + depth - cleft + d), y - 0.5 * Math.sin(t * 3), s * (w + 0.57 * depth + d)]
  }
  loft(
    b,
    27,
    44,
    (u, t) => pad(u * 7, t),
    (u, t) => {
      const n = hollow(u * 7, t)
      const base = mix('#342626', '#8b7262', 0.08 + 0.49 * u + 0.15 * Math.cos(7 * t + u * 4))
      const rim = mix(base, '#b69780', 0.36 * Math.exp(-((n - 1.08) ** 2) * 8) * u)
      return mix(rim, '#181617', 1.8 - 1.86 * n)
    },
  )
  for (let j = 0; j < 51; j++) {
    const i = 2.12 + b.rand() * 3.17,
      t = (b.rand() - 0.5) * 2.32
    if (hollow(i, t) < 0.98) continue
    stroke(b, (u, v) => pad(i + 0.06 * v, t + 0.051 * u, 0.63), j % 3 ? '#796357' : '#4d3934', 3)
  }
  // Separate lower lip and chin, with a hairline of ink along the mouth.
  oval(b, 87, -87, 0, 18.6, 10.5, 31, '#bd9167', 16)
  for (const s of [-1, 1]) {
    stroke(b, (u, v) => pad(3.48 + u * 0.48 + v * 0.46, s * (0.424 + u * 0.618), 1.06), '#171314', 10)
    stroke(
      b,
      (u, v) => pad(3.98 + 0.54 * u + 0.29 * Math.sin(u * 3.18) + 0.062 * v, s * (0.414 + 0.712 * u), 0.71),
      '#b89f8d',
      12,
    )
    stroke(
      b,
      (u, v) => pad(4.19 + 0.12 * Math.sin(u * 2.95) + 0.038 * v, s * (0.041 + 0.21 * u), 0.61),
      '#957a6b',
      9,
    )
    stroke(b, (u, v) => pad(2.02 + 0.4 * u + 0.063 * v, s * (0.075 + 0.65 * u), 0.91), '#684a3a', 11)
    const lip = (u, v) => skull(11.87 - 2.69 * u, s * (2.17 + 0.024 * Math.sin(u * 3.14) + 0.032 * v), 1.15)
    stroke(b, lip, '#5c3927', 14)
    for (let j = 0; j < 9; j++) {
      const i = 8.84 + b.rand() * 1.34
      const t = 1.56 + 0.67 * b.rand()
      stroke(b, (u, v) => skull(i - u * 0.43, s * (t + u * 0.12 + v * 0.019), 1.17 + u * 0.76), '#ad7c4e', 4)
    }
  }
}

function features(b, anchor) {
  muzzle(b)
  // Short poll hairs split at the cowlick and sweep down the forehead.
  for (let j = 0; j < 80; j++) {
    const a = 4.01 + 1.13 * b.rand(),
      t = b.rand() * 1.42 - 0.71
    const length = 0.54 + 0.74 * b.rand()
    stroke(
      b,
      (u, v) =>
        skull(
          a + u * length,
          t * (1 - u * 0.19) + 0.039 * Math.sin(4 * u + 1.2 * t) + 0.012 * v,
          1.01 + 0.63 * Math.sin(u * 3.1),
        ),
      j % 3 ? '#804324' : '#a56538',
      6,
    )
  }
  for (const s of [-1, 1]) {
    const p = (x, y, z) => [x, y, s * z]
    horn(b, s)
    oxEye(b, s)
    const cheek = p(anchor.x * 1000, anchor.y * 1000, anchor.z * 1000)
    const loop = (t) => skull(8.72 + 0.16 * Math.cos(t), s * t, 2.52)
    cord(
      b,
      [p(-7, 38, 43), p(1, 23, 55), p(7, 6, 61), p(16, -13, 64), cheek, p(49, -38, 46), loop(TAU * 0.25)],
      3.16,
      halter,
    )
    for (let j = 0; j < 14; j++)
      b.beam(loop((j * TAU) / 28), loop(((j + 1) * TAU) / 28), 2.88, halter, 2.88, 7)
    b.ball(...cheek, 5.95, 5.95, 5, bronze)
    b.ball(cheek[0], cheek[1], cheek[2] + s * 4, 3.28, 3.28, 2.6, knot)
  }
}

function switchTail(b) {
  const profile = [
    [0, 0, 8],
    [-15, -19, 6.7],
    [-22, -58, 4.5],
    [-24, -105, 3.8],
    [-26, -135, 5.5],
    [-33, -157, 10.3],
    [-40, -187, 0.25],
  ]
  loft(
    b,
    18,
    10,
    (u, t) => {
      const [x, y, r] = profileAt(profile, u * 6)
      return [x + r * Math.cos(t), y, r * Math.sin(t)]
    },
    (u, t) => mix(coat, ink, u * 0.94 + 0.13 * Math.cos(5 * t)),
  )
  for (let j = -4; j <= 4; j++) {
    stroke(
      b,
      (u, v) => [
        -25 - 17 * u + j * 1.63 * Math.sin(u * 2) + v * 1.89,
        -127 - 62 * u + 2.3 * Math.sin(5 * j) + j * j * 0.45,
        j * 2.1 + 2 * Math.sin(u * 4),
      ],
      j % 2 ? '#362118' : '#6c3e29',
      8,
    )
  }
}

// Longitudinal station, height and radii. The last three columns describe
// how much each section follows the planted hoof, bends and lifts. The
// forward-pointing carpus and rear-facing hock flex in opposite directions.
const fore = [
  [535, 99, 21, 17, 0.28, 0, 0.085],
  [538, 92, 17, 15, 0.36, 2, 0.18],
  [541, 82, 14, 12, 0.46, 5, 0.31],
  [543, 75, 12, 11, 0.54, 7, 0.41],
  [544, 69, 13, 11, 0.59, 8, 0.49],
  [544, 63, 11, 10, 0.65, 7, 0.58],
  [544, 56, 10, 9, 0.71, 6, 0.68],
  [544, 43, 8.5, 8, 0.81, 3, 0.85],
  [544, 33, 9, 8, 0.89, 1, 0.96],
  [544, 28, 10, 9.5, 0.92, 0, 1],
  [545.2, 24, 9.2, 9, 0.95, 0, 1],
  [548, 18, 8, 8, 0.99, 0, 1],
  [550, 12, 9, 8, 1, 0, 1],
]
const hind = [
  [365, 104, 23, 18, 0.28, 1, 0.09],
  [358, 96, 18, 15, 0.36, 0, 0.15],
  [350, 87, 14, 12, 0.44, -2, 0.23],
  [346, 80, 12, 11, 0.5, -4, 0.34],
  [344, 75, 13, 11, 0.55, -5, 0.43],
  [344, 69, 12, 11, 0.6, -5, 0.5],
  [345, 59, 10, 9, 0.67, -4, 0.65],
  [346, 45, 8.5, 8, 0.8, -3, 0.84],
  [345, 34, 9, 8, 0.89, -2, 0.95],
  [345.9, 28, 10, 9, 0.93, -1, 1],
  [347.2, 24, 9.5, 9, 0.95, 0, 1],
  [350, 18, 8, 8, 0.99, 0, 1],
  [352, 12, 9, 8, 1, 0, 1],
]

const cadence = 1.23
const blendRows = 6

function addLimb(body, feet, points, colors, indices, s, front, edge) {
  const profile = front ? fore : hind
  const first = points.length / 3
  const tint = front ? '#964d26' : '#834124'
  const root = edge.map((j, k) => {
    const [u, v] = ring[k]
    const [cx, h, w] = profile[0]
    const p = points.slice(j * 3, j * 3 + 3).map((v) => v * 1000)
    // Bias the upper flank outward at the shoulder and hip, but keep the
    // inside of the limb tight to the rib cage.
    const middleX = front ? 533 : 367
    const middleZ = front ? 63 : 61
    const qx = middleX + u * (front ? 39 : 44) + (front ? 4 : 3) * Math.max(0, v)
    const qz = middleZ + v * (front ? 22 : 23) + Math.max(0, v) * (front ? 5 : 6) * Math.sin(u * 6 + 0.8)
    const zx = front ? 45 : 36
    return [p[0], p[1], s * p[2], qx, qz, cx + u * w, h, zx + v * profile[0][3]]
  })
  const rows = blendRows + profile.length
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < sides; j++) {
      const [, v] = ring[j]
      points.push(0, 0, 0)
      const n = (j + 1) % sides
      const a = i === 0 ? edge[j] : first + (i - 1) * sides + j
      const b = i === 0 ? edge[n] : first + (i - 1) * sides + n
      const p = first + i * sides + j,
        q = first + i * sides + n
      if (s > 0) indices.push(a, p, b, p, q, b)
      else indices.push(a, b, p, p, b, q)
      const height = profile[Math.max(0, i - blendRows)][1]
      const u = ring[j][0]
      const form = Math.cos(u * 5 + 0.085 * height)
      const muscle = mix(tint, '#d49752', 0.25 * Math.max(0, v) * (0.5 + 0.5 * form))
      const leg = mix(
        muscle,
        '#41251b',
        0.32 * (1 - v) + Math.max(0, 76 - height) * 0.012 + (front ? 0 : 0.12),
      )
      const wash = mix(leg, '#b08352', falloff((height - 22) / 9, u * 0.88) * 0.39)

      const origin = edge[j] * 3
      const warm = mix(new Color().fromArray(colors, origin), wash, Math.min(1, (i + 1) / (blendRows + 1)))
      colors.push(warm.r, warm.g, warm.b)
    }
  }
  const foot = piece(hoof)
  foot.name = '牛蹄'
  body.add(foot)
  feet.push(foot)
  return {
    profile,
    front,
    s,
    first,
    foot,
    root,
    x: new Float32Array(profile.length),
    y: new Float32Array(profile.length),
  }
}

function oxSkin(body, feet, head) {
  const limbs = [],
    points = [],
    colors = [],
    indices = []
  const { vertex, nod } = torso(points, colors, indices, head)
  for (const s of [-1, 1])
    for (const { x, front } of sockets)
      limbs.push(addLimb(body, feet, points, colors, indices, s, front, rim(vertex, x, s)))
  const geometry = new BufferGeometry()
  const vertices = new Float32BufferAttribute(points, 3).setUsage(DynamicDrawUsage)
  geometry.setAttribute('position', vertices)
  geometry.setAttribute(
    'normal',
    new BufferAttribute(new Float32Array(points.length), 3).setUsage(DynamicDrawUsage),
  )
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.boundingSphere = new Sphere(new Vector3(0.492, 0.147, 0), 0.27)
  const surface = new Mesh(geometry, body.children[0].material)
  surface.name = '肩胛与四肢'
  body.add(surface)
  return (t) => {
    nod(vertices)
    for (const limb of limbs) stride(limb, t, vertices)
    vertices.needsUpdate = true
    geometry.computeVertexNormals()
  }
}

function stride({ front, s, profile, first, foot, x, y, root }, t, vertices) {
  const phase = (t * cadence) / TAU + (s < 0 ? 0.5 : 0) + (front ? 0 : 0.195)
  const cycle = phase - Math.floor(phase)
  // Convert the quay speed (tiles per second) to thousandths per step.
  // The cubic return matches the planted speed at both ends.
  const stance = 0.57,
    distance = (298 * TAU) / (7.42 * cadence)
  const swing = Math.max(0, (cycle - stance) / (1 - stance))
  const reach = distance * stance * 0.5
  const dx = swing
    ? reach * (2 * swing * swing * (3 - 2 * swing) - 1) -
      distance * (1 - stance) * swing * (1 - swing) * (1 - 2 * swing)
    : reach - distance * cycle
  const flex = Math.sin(Math.PI * swing) ** 2,
    lift = (front ? 23 : 21) * flex
  const base = profile[profile.length - 1][0],
    z = (front ? 50 : 26) + 2.5 * flex
  foot.position.set((base + dx) * 0.001, (15 + lift) * 0.001, s * z * 0.001)
  foot.rotation.z = -0.39 * flex * (0.28 + 0.86 * Math.cos(Math.PI * swing))
  let slot = first
  // Blend from the fixed torso rim through the shoulder or hip to the
  // moving lower limb. Ease in the displacement to avoid a pinch line.
  for (let i = 1; i <= blendRows; i++) {
    const u = i / (blendRows + 1),
      a = (1 - u) ** 2,
      b = 2 * u * (1 - u),
      c = u * u
    for (let k = 0; k < root.length; k++) {
      const [x0, y0, z0, x1, z1, x2, y2, z2] = root[k]
      vertices.setXYZ(
        slot++,
        0.001 * (a * x0 + b * x1 + c * x2 + c * (profile[0][4] * dx + flex * profile[0][5])),
        0.001 * (y0 + (y2 - y0) * u + c * lift * profile[0][6]),
        0.001 * s * (a * z0 + b * z1 + c * z2),
      )
    }
  }
  for (let i = 0; i < profile.length; i++) {
    const [x0, y0, , , u, bend, raise] = profile[i]
    x[i] = x0 + u * dx + flex * bend
    y[i] = y0 + lift * raise
  }
  for (let i = 0; i < profile.length; i++) {
    const [, h, w, d] = profile[i]
    const a = Math.max(0, i - 1),
      b = Math.min(profile.length - 1, i + 1)
    const angle = Math.atan2(x[b] - x[a], y[a] - y[b]) * (h > 95 ? 0.1 : h < 23 ? 0.08 : 0.35)
    const c = Math.cos(angle) * w,
      k = Math.sin(angle) * w
    const spread = z + Math.max(0, (h - 24) / 80) * ((front ? 45 : 36) - z)
    for (const [u, v] of ring)
      vertices.setXYZ(slot++, (x[i] + u * c) * 0.001, (y[i] + u * k) * 0.001, s * (spread + d * v) * 0.001)
  }
}

function hoof(b) {
  // Both claws start within the fetlock. The wall slopes forward from
  // the coronet into a broader toe, with a visible cleft in the front.
  const sections = [
    [-2, 5, 4, 2.3, 2.6],
    [-1, 1, 8, 3.9, 4.1],
    [0, -3, 10.3, 4.75, 4.91],
    [2, -8, 12.4, 5.55, 5.73],
    [4, -13, 14, 5.8, 6.11],
    [4.3, -15, 13.06, 5.65, 6.16],
  ]
  for (const s of [-1, 1]) {
    const claw = (u, t) => {
      const [x, y, w, d, h] = profileAt(sections, u * 5)
      return [x + w * Math.cos(t), y, s * (h + d * Math.sin(t) + u * Math.cos(t) * 0.45)]
    }
    loft(b, 9, 10, claw, (u, t) => {
      const band = mix('#987250', '#524034', u * 1.76 + 0.042 * Math.cos(t * 4))
      return mix(band, '#211f1c', 0.8 * u + 0.053 * Math.cos(5 * t) - 0.21 * Math.sin(t))
    })
    for (let i = 0; i < 10; i++)
      b.tri([4, -15, s * 6], claw(1, (i * TAU) / 10), claw(1, ((i + 1) * TAU) / 10), ink)
  }
}

export function draughtOx(wagon) {
  const anchor = new Vector3(0.032, -0.027, 0.059)
  const body = piece((b) => {
    drawBody(b)
    yoke(b)
  })
  const head = piece((b) => features(b, anchor))
  head.position.set(0.615, 0.207, 0)
  const tail = piece(switchTail)
  tail.name = '牛尾'
  tail.position.set(0.326, 0.247, 0)
  const feet = []
  const walk = oxSkin(body, feet, head)
  body.add(head, tail)
  wagon.add(body)
  const step = (t) => {
    head.rotation.z = -0.047 + 0.053 * Math.cos(t * cadence * 2)
    head.rotation.y = 0.043 * Math.sin(t * 0.57)
    tail.rotation.x = 0.27 * Math.sin(t * 0.72) + 0.15 * Math.sin(t * 1.26)
    tail.rotation.z = 0.027 * Math.sin(t * 0.57 + 0.22)
    walk(t)
  }
  step(0)
  return { body, head, anchor, feet, step }
}
