import * as T from 'three'
import { AnimalInk, loft, mix, oval, profileAt, stroke } from './fauna.js'

// +X is forward. All measurements below are in thousandths of a tile.
const white = '#fff9ec',
  ash = '#a9a5a0'
const { sin, cos, PI, atan2, hypot, min, max } = Math
const ease = T.MathUtils.smoothstep
function part(draw) {
  const pen = new AnimalInk()
  pen.at(0, 0, 0, 0, 0.001, draw)
  return pen.build()
}

// Cross sections run from rump to nape, and from nape to nose. Tapered
// strokes use the identical surface so they stay against the fur in motion.
function wash(b, rows, shade, count) {
  const last = rows.length - 1
  const point = (j, t, lift = 0) => {
    const [x, y, r, d] = profileAt(rows, j)
    return [x, y + (r + lift) * cos(t), (d + lift) * sin(t)]
  }
  loft(
    b,
    last * 3,
    32,
    (u, t) => point(u * last, t),
    (u, t, p) => shade(u * last, t, p),
  )
  for (const s of [-1, 1])
    for (let i = 0; i < count; i++) {
      const a = 1.8 + b.rand() * (last - 3.1),
        k = 0.12 + b.rand() * 2.12
      const length = ((0.35 + b.rand() * 0.64) * last) / 9
      const tone = shade(a, k, point(a, k))
      stroke(
        b,
        (u, v) => point(a - u * length, s * (k + u * (0.09 + 0.09 * sin(a)) + 0.011 * v), 0.51),
        mix(tone, i % 4 ? white : '#927861', i % 4 ? 0.58 : 0.2),
        4,
      )
    }
  return point
}
function back(b, coat) {
  wash(
    b,
    [
      [-139, -2, 0.1, 0.1],
      [-134, 2, 33, 29],
      [-120, 6, 58, 48],
      [-92, 8, 77, 61],
      [-62, 9, 83, 66],
      [-27, 6, 78, 64],
      [6, 2, 69, 58],
      [39, 1, 63, 55],
      [66, 6, 58, 49],
      [87, 17, 47, 41],
      [102, 29, 32, 33],
      [108, 37, 18, 20],
      [110, 38, 0.1, 0.1],
    ],
    (a, t) =>
      mix(
        mix(white, coat, 0.18 + 0.27 * cos(t) + 0.07 * cos(1.8 * a)),
        ash,
        0.17 - 0.17 * cos(t) + 0.12 * sin(0.93 * a),
      ),
    124,
  )
}
function scut(b) {
  wash(
    b,
    [
      [-46, 25, 0.12, 0.12],
      [-42, 19, 12, 11],
      [-31, 10, 22, 21],
      [-17, 4, 25, 25],
      [2, 1, 21, 20],
      [22, 0, 0.1, 0.1],
    ],
    (a, t) => mix(white, '#898480', 0.1 + 0.12 * cos(t) + 0.1 * sin(3 * a)),
    24,
  )
}
function earShell(b, s, young) {
  // The two rims roll towards the viewer. A darker winter tip wraps
  // from the back onto the rim, leaving a fine pale line inside the ear.
  const h = young ? 113 : 130
  const point = (u, t, l = 0) => {
    const w = sin(PI * u) ** 0.66 * (19 + 9 * u) + 0.22
    const k = cos(t),
      r = sin(t)
    const a =
      -24 * u - 17 * u * u + 8 * sin(PI * u) + w * (0.42 * k + 0.45 * r * r - 0.23 * max(0, k) ** 2) + l
    const z = 28 * u + r * w
    return [a - 0.46 * r * w, h * u + 4 * r * sin(u * PI), s * z]
  }
  loft(b, 32, 24, point, (u, t) => {
    const tip = ease(u + 0.049 * cos(t) + 0.018 * sin(t * 5), 0.82, 0.977)
    const outer = mix(mix(white, '#aea19a', 0.16 + 0.33 * max(0, -cos(t))), '#4b413d', tip)
    const shell = mix('#c18074', '#f5d1bd', 0.62 - 0.34 * cos(t * 3) + 0.19 * sin(u * PI))
    return mix(outer, shell, ease(cos(t), 0.43, 0.69) * ease(u, 0.085, 0.19) * (1 - ease(u, 0.79, 0.93)))
  })
  for (let j = 0; j < 24; j++) {
    const a = 0.11 + 0.6 * b.rand(),
      t = (j % 2 ? 1 : -1) * (0.69 + b.rand() * 0.46)
    stroke(
      b,
      (u, v) => point(a + u * 0.137, t * (1 - 0.39 * u) + 0.038 * v, 0.56),
      j % 3 ? '#fce4d2' : '#d8ac99',
      4,
    )
  }
}
function face(b, coat, gaze) {
  const point = wash(
    b,
    [
      [-27, 24, 0.1, 0.1],
      [-21, 25, 27, 29],
      [-6, 25, 41, 42],
      [16, 27, 50, 50],
      [39, 26, 52, 52],
      [57, 24, 47, 49],
      [73, 19, 39, 44],
      [88, 15, 30, 35],
      [101, 11, 21, 27],
      [110, 12, 13, 17],
      [114, 13, 0.1, 0.1],
    ],
    (a, t) => mix(mix(white, coat, 0.28 + 0.26 * cos(t) + 0.08 * sin(3 * a)), ash, 0.14 - 0.13 * cos(t)),
    94,
  )
  for (const s of [-1, 1]) {
    // The eyelid and iris are inlaid into the curved cheek. The aperture
    // narrows at both canthi, with a light tear line and a single catchlight.
    const xy = (x, y, d) => {
      const p = point(5.34 + 0.63 * x, s * (1.34 - 0.192 * y - 0.05 * x), d)
      p[1] -= 33
      return p
    }
    const eye = (size, d, color) => {
      const p = (u, v) => xy(size * (u * 2 - 1), v * size - 0.115 * (u - 0.5), d + 0.32 * sin(PI * u))
      stroke(gaze, p, color, 16)
    }
    eye(1.62, 0.73, '#faf3df')
    eye(1.28, 1.16, '#9d8976')
    eye(1.12, 1.7, '#443933')
    eye(0.93, 2.32, '#945636')
    eye(0.79, 2.94, '#2c211e')
    eye(0.65, 3.44, '#201b1a')
    stroke(gaze, (u, v) => xy(-1.39 + 2.54 * u, 0.25 + 0.96 * sin(PI * u) + 0.08 * v, 2.47), '#594039', 10)
    stroke(gaze, (u, v) => xy(-0.65 + 1.31 * u, -0.39 - 0.38 * sin(PI * u) + 0.055 * v, 3.21), '#ce9263', 8)
    oval(gaze, ...xy(0.25, 0.39, 4.31), 1.82, 1.74, 1.37, '#fffde9', 10)
    oval(gaze, ...xy(-0.4, -0.27, 4.36), 0.74, 0.72, 0.6, '#bea681', 8)
    for (let i = 0; i < 6; i++)
      stroke(
        gaze,
        (u, v) => xy(0.7 - 2.6 * u, 1.33 + i * 0.097 + 0.55 * sin(PI * u) + 0.049 * v, 0.93),
        i % 2 ? '#e6dfcd' : '#c7b9a5',
      )
    // Muzzle folds, split lip and vibrissae, slightly drooping at their tips.
    stroke(b, (u, v) => point(9.29 - 0.96 * u, s * (2.96 - 1.04 * u + 0.05 * v), 0.97), '#8c685b', 9)
    for (let j = 0; j < 5; j++) {
      const root = point(8.08 + 0.19 * (j % 3), s * (1.51 + j * 0.139), 0.6)
      oval(b, ...root, 1.3, 0.67, 0.66, '#b7a291', 6)
      stroke(
        b,
        (u, v) => [
          root[0] + (17 - j * 6) * u,
          root[1] + (14 - 3 * j) * u - 10 * u * u + 0.5 * v,
          root[2] + s * (40 + 3 * j) * u,
        ],
        '#9d8e7b',
        7,
      )
    }
  }
  oval(b, 112, 16, 0, 3.3, 4.42, 8.6, '#b47a72', 14)
  for (const s of [-1, 1]) {
    stroke(b, (u, v) => [115.46 - u * u * 3, 15 + 3 * u + v, 7 * u * s], '#714b43')
    stroke(b, (u, v) => [113.92 - u * u * 5.3, 14 - 12 * u, s * (0.17 + v * 0.59)], '#85584d')
  }
}

// The heel rises around the toes at push-off. The long hind foot swings
// beneath a folded hock, while the foreleg bends back at the elbow.
function limb(root, hind, side, coat) {
  const z = side * (hind ? 43 : 28)
  const length = hind ? 80 : 39
  const radius = hind ? 16 : 13
  const upper = part((b) => {
    const rows = hind
      ? [
          [-0.6, 0, 0.05, 0.05],
          [-0.44, 3, 24, 15],
          [-0.13, 6, 42, 26],
          [0.21, 7, 48, 31],
          [0.57, 6, 44, 30],
          [0.89, 2, 33, 24],
          [1.15, 0, 20, 17],
          [1.25, 0, 0.05, 0.05],
        ]
      : [
          [-0.61, 0, 0.05, 0.05],
          [-0.31, 1, 18, 15],
          [0.1, 1, 24, 20],
          [0.51, 1, 22, 19],
          [0.91, 0, 17, 16],
          [1.19, 0, 11, 11],
          [1.31, 0, 0.05, 0.05],
        ]
    wash(
      b,
      rows.map(([x, ...a]) => [x * (hind ? 72 : 51), ...a]),
      (j, t) => mix(white, coat, 0.3 + 0.1 * cos(t) + (0.1 * j) / 6),
      hind ? 39 : 17,
    )
  })
  const lower = part((b) =>
    wash(
      b,
      [
        [-12, 0, 0.1, 0.1],
        [0, 0, 16, 15],
        [22, 1, 15, 14],
        [52, 0, 11, 11],
        [71, 0, 10.8, 10],
        [81, 0, 0.1, 0.1],
      ],
      (j, t) => mix(white, ash, 0.24 + 0.11 * cos(t)),
      10,
    ),
  )
  const paw = part((b) => {
    const r = radius
    const rows = [
      [-length - 12, 15, 0.1, 0.1],
      [-length - 7, 15, 11, 11],
      [-length, 15, 14, r],
      [-length * 0.62, 12, 11.93, r * 0.87],
      [-length * 0.32, 11, 10.94, r],
      [-6.5, 10, 9.85, r * 0.88],
      [-2.2, 9, 6.3, r * 0.57],
      [0, 8, 0.1, 0.1],
    ]
    loft(
      b,
      18,
      24,
      (u, t) => {
        const [x, y, h, d] = profileAt(rows, u * 7)
        const scallop = cos(9 * t) * ease(u, 0.72, 0.91)
        return [min(0, x + scallop * 0.83), max(0, y + h * cos(t) + scallop * 0.3), d * sin(t)]
      },
      (u, t) => mix(white, '#b99f8f', 0.16 - 0.18 * cos(t) + 0.12 * ease(u, 0.7, 0.99) * cos(9 * t)),
    )
    for (const s of [-1, 1])
      stroke(b, (u, v) => [-14 + 11 * u, 21.8 - 6 * u * u, s * (4 + 0.45 * v)], '#b6a599')
  })
  // Save just the outline of the toe pad. As the sole rolls over the
  // toes, use its lowest point instead of dipping a corner through snow.
  const toe = new Map()
  const verts = paw.children[0].geometry.attributes.position
  for (let j = 0; j < verts.count; j++) {
    const x = verts.getX(j) * 1000,
      y = verts.getY(j) * 1000
    if (x >= -12) toe.set(x, Math.min(toe.get(x) ?? Infinity, y))
  }
  const pad = [...toe]
  root.add(upper, lower, paw)
  function beam(o, x, y, a, c, len) {
    o.position.set(x * 0.001, y * 0.001, z * 0.001)
    o.rotation.z = atan2(c, a)
    o.scale.x = hypot(c, a) / len
  }
  const home = (hind ? -16 : 112) + side * (hind ? 5 : 10)
  const start = hind ? 0.227 : 0.125 + side * 0.011
  const end = hind ? 0.56 + side * 0.009 : 0.494 + side * 0.015
  function step(p, dist, span, x, y, strength) {
    const u = ease(p, start, end)
    const kick = ease(p, 0.227, 0.336) - ease(p, 0.352, 0.49)
    const reach = ease(p, start, 0.32) - ease(p, 0.32, end)
    const heel =
      strength *
      (hind
        ? 0.535 * (ease(p, 0.14, 0.235) - ease(p, 0.38, 0.53)) + 1.735 * kick
        : 0.94 * (ease(p, start, 0.217) - ease(p, 0.242, 0.411)) + 0.236 * reach)
    // Both paths meet the ground with zero velocity in world space.
    const tx = home + span * u - dist - strength * (hind ? 198 * kick : 39 * reach)
    let bottom = Infinity
    for (const [a, h] of pad) bottom = min(bottom, h * cos(heel) - (a + 6.5) * sin(heel))
    const ty =
      -bottom +
      strength * (hind ? 63 * sin(PI * u) + 22 * kick : 97 * (ease(p, start, 0.316) - ease(p, 0.355, end)))
    const ax = tx - 6.5 - (length - 6.5) * cos(heel) + 15 * sin(heel)
    const ay = ty + (length - 6.5) * sin(heel) + 15 * cos(heel)
    const dx = ax - x,
      dy = ay - y
    const d = max(0.1, hypot(dx, dy)),
      a = hind ? 72 : 51,
      c = hind ? 80 : 70
    const proj = (a * a - c * c + d * d) / (2 * d)
    const angle = atan2(dy, dx) + (hind ? 1 : -1) * Math.acos(T.MathUtils.clamp(proj / a, 0.05, 0.997))
    const bx = x + (d > a + c ? (a * d) / (a + c) : a) * cos(angle)
    const by = y + (d > a + c ? (a * d) / (a + c) : a) * sin(angle)
    beam(upper, x, y, bx - x, by - y, a)
    beam(lower, bx, by, ax - bx, ay - by, 71)
    paw.position.set((tx - 6.5 + 6.5 * cos(heel)) * 0.001, (ty - 6.5 * sin(heel)) * 0.001, z * 0.001)
    paw.rotation.z = -heel
  }
  return { step, paw, upper, lower, hind, side, home }
}

// Integrate a short acceleration and braking interval. This same function
// drives both travel along the lane and the feet relative to the pelvis.
export function bound(phase) {
  const n = Math.floor(phase),
    p = phase - n
  const ramp = (a, b) => (p <= a ? 0 : p >= b ? p - 0.5 * (a + b) : (0.5 * (p - a) ** 2) / (b - a))
  return n + (ramp(0.11, 0.237) - ramp(0.459, 0.621)) / 0.3665
}
export function snowHare(young = false) {
  const root = new T.Group()
  const coat = young ? '#c9b9a9' : '#c9cac6'
  const trunk = part((b) => back(b, coat))
  const pen = new AnimalInk()
  const tail = part(scut),
    head = part((b) => pen.at(0, 0, 0, 0, 0.001, () => face(b, coat, pen)))
  const eyes = pen.build()
  eyes.position.y = 0.033
  head.add(eyes)
  const ears = [],
    legs = []
  root.add(trunk, head, tail)
  for (const s of [-1, 1]) {
    const ear = part((b) => earShell(b, s, young))
    head.add(ear)
    ear.position.set(0.019, 0.064, s * 0.017)
    ears.push(ear)
    for (const hind of [false, true]) legs.push(limb(root, hind, s, coat))
  }
  const pose = (phase, stride, time) => {
    const p = stride > 0.001 ? phase - Math.floor(phase) : 0.76
    const span = stride * 1000,
      dist = span * bound(p)
    const strength = Math.min(1, stride * 3.42)
    const flight = ease(p, 0.086, 0.25) - ease(p, 0.441, 0.612)
    const tuck =
      ease(p, 0.012, 0.114) - ease(p, 0.114, 0.174) + 0.83 * (ease(p, 0.477, 0.565) - ease(p, 0.565, 0.718))
    const arc = T.MathUtils.clamp((p - 0.161) / 0.377, 0, 1)
    const jump = 4 * arc * (1 - arc)
    const pitch =
      strength *
      (0.286 * (ease(p, 0.107, 0.223) - ease(p, 0.226, 0.354)) -
        0.248 * (ease(p, 0.342, 0.474) - ease(p, 0.474, 0.59)))
    const blink = Math.abs(((time + 1.62) % 4.73) - 3.21)
    eyes.scale.y = 1 - 0.92 * Math.exp(-((blink / 0.062) ** 2)) * (1 - flight)
    const breathe = sin(time * 4.25)
    const high = 108 + strength * (73 * jump - 21 * tuck) + 1.1 * breathe
    const stretch = 1 + strength * (0.16 * flight - 0.054 * tuck)
    const x = (a, b) => a * stretch * cos(pitch) - b * sin(pitch)
    const y = (a, b) => high + a * stretch * sin(pitch) + b * cos(pitch)
    trunk.position.y = high * 0.001
    trunk.scale.set(stretch, 1 - 0.143 * flight + 0.016 * breathe, 1 + 0.035 * tuck)
    trunk.rotation.z = pitch
    head.position.set(
      0.001 * x(68 + 11 * flight, 23 - 12 * flight),
      0.001 * y(68 + 11 * flight, 23 - 12 * flight),
      0,
    )
    head.rotation.z =
      0.074 + 0.6 * pitch - 0.156 * flight - 0.129 * tuck + 0.026 * sin(14 * time) + 0.083 * sin(3.1 * time)
    head.rotation.y = (0.187 * sin(2.14 * time) + 0.032 * sin(5 * time)) * (1 - 0.77 * flight)
    for (const [i, ear] of ears.entries()) {
      const twitch = max(0, sin(time * 3.2 + i * 2.2)) ** 12
      ear.rotation.z =
        0.13 + i * 0.117 + 0.64 * flight + 0.086 * tuck + 0.064 * sin(time * 4.6 + i) - 0.176 * twitch
      ear.rotation.x = (i ? 1 : -1) * (0.106 + 0.054 * sin(time * 3 + i) + 0.17 * twitch)
      ear.rotation.y = (i ? 1 : -1) * (0.1 * sin(time * 3.1 + i) - 0.084)
    }
    tail.position.set(x(-126, 6) * 0.001, y(-126, 6) * 0.001, 0)
    tail.rotation.z = 0.095 * sin(time * 5.1) + 0.44 * flight - 0.21 * tuck
    for (const l of legs) {
      const a = l.hind ? -76 : 65,
        b = l.hind ? 4 : -6
      l.step(p, dist, span, x(a, b), y(a, b), strength)
    }
  }
  Object.assign(root.userData, { legs, head, ears, pose })
  pose(0, 0.356, 0)
  return root
}
