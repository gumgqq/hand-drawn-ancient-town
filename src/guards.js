import { whiskers } from './robes.js'
import { eyeHeight, face } from './attire.js'
import { oval } from './ornament.js'
import { Ink, TAU } from './ink.js'

const indigo = '#273d49',
  iron = '#405560',
  light = '#637377',
  brass = '#d1a358',
  red = '#a83422',
  ink = '#312524'
const ring = (i, r, y, x = 0) => [x + r * Math.cos((i * TAU) / 16), y, r * Math.sin((i * TAU) / 16)]
function boot(b, s) {
  b.beam([0, 0, 0], [0.003, -0.077, 0], 0.02, '#533734', 0.016, 8)
  b.beam([0, -0.039, 0], [0.002, -0.09, 0], 0.019, ink, 0.017, 8)
  b.beam([0, -0.04, 0], [0, -0.048, 0], 0.02, '#a16e40', 0.019, 8)
  b.beam([-0.011, -0.088, 0], [0.031, -0.087, s * 0.004], 0.016, ink, 0.014, 8)
  oval(b, 0.026, -0.089, s * 0.003, 0.017, 0.013, 0.016, '#42302c', 8)
  oval(b, 0.011, -0.102, 0, 0.033, 0.004, 0.018, '#866043', 10)
}
const bronze = '#ae8450'
function helmet(b, side) {
  // A raised brow over the eyes, with a darker lining beneath the lip.
  const rows = [
    [0.051, 0.266],
    [0.056, 0.27],
    [0.055, 0.275],
    [0.052, 0.279],
    [0.049, 0.293],
    [0.041, 0.306],
    [0.024, 0.317],
    [0.009, 0.324],
  ]
  const dome = (i, j) => {
    const [r, h] = rows[j]
    const f = Math.max(0, Math.cos((i * TAU) / 16))
    return ring(i, r, h + (j < 4 ? 0.005 * f : 0), -0.003 + (j === 1 ? 0.01 * f : 0))
  }
  const start = b.v.length
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < rows.length - 1; j++) {
      const color = [ink, bronze, '#554536'][j] ?? (i % 4 === 0 ? '#44545a' : '#32454e')
      b.quad(
        dome(i, j),
        dome(i, j + 1),
        dome(i + 1, j + 1),
        dome(i + 1, j),
        color,
        0.93 + 0.065 * Math.cos(i * 2.85),
      )
    }
    if (i % 4 === 0)
      b.path(
        [3, 4, 5, 6, 7].map((j) => dome(i, j)),
        '#88724e',
      )
  }
  b.round(start, -0.003, 0.269, 0, 0.054, 0.057, 0.054, 0.62)
  for (const s of [-1, 1]) {
    // Segmented neck curtain with a folded ochre binding.
    const flap = (i, t) => {
      const u = ((2.1 + i * 0.984 + t * 0.46) * TAU) / 16
      return [
        -0.004 + (0.054 + 0.004 * t) * Math.cos(u),
        0.271 - t * (0.047 + 0.008 * Math.sin(i * 0.57)),
        s * (0.051 + 0.006 * t) * Math.sin(u),
      ]
    }
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 3; j++) {
        const a = j * 0.325,
          d = a + 0.32
        b.quad(
          flap(i, a),
          flap(i + 1, a),
          flap(i + 1, d),
          flap(i, d),
          j === 2 ? indigo : iron,
          0.91 - 0.09 * (i % 2),
        )
      }
      b.quad(flap(i, 0.975), flap(i + 1, 0.975), flap(i + 1, 1.04), flap(i, 1.04), bronze)
    }
    b.path([flap(0, 0), flap(0, 1), [0.011, 0.215, s * 0.019]], '#553226')
    oval(b, 0.032, 0.259, s * 0.036, 0.005, 0.006, 0.004, bronze, 6)
  }
  oval(b, 0.055, 0.279, 0, 0.006, 0.009, 0.008, bronze, 8)
  oval(b, 0.06, 0.279, 0, 0.003, 0.005, 0.004, '#852e23', 6)
  b.beam([-0.003, 0.319, 0], [-0.003, 0.332, 0], 0.013, bronze, 0.01, 10)
  // Curved locks of horsehair, dark at their roots and irregular at the tips.
  for (let k = -2; k <= 2; k++) {
    const tip = (t) => [
      -0.003 - 0.077 * t * t + 0.003 * k * t,
      0.331 + 0.033 * Math.sin(3.69 * t) - 0.009 * t * t + 0.003 * k * t,
      0.007 * k * t + side * 0.012 * t * t,
    ]
    for (let j = 0; j < 5; j++) {
      const widths = [0.005, 0.0075, 0.008, 0.006, 0.004, 0.0006]
      b.beam(
        tip(j / 5),
        tip((j + 1) / 5),
        widths[j],
        k % 2 ? '#ad3925' : k === 0 ? '#cf522c' : '#84291e',
        widths[j + 1],
        5,
      )
    }
  }
}

function shoulder(b, s) {
  // Three nested, scalloped plates wrap around the raised sleeve.
  for (let row = 0; row < 3; row++) {
    const p = (i, t) => {
      const u = (i / 8 - 0.5) * Math.PI * 1.19
      const r = 0.027 + 0.003 * row + 0.004 * t
      return [
        r * Math.sin(u),
        0.224 - 0.0125 * row - 0.015 * t + 0.005 * Math.cos(u),
        s * (0.05 + 0.004 * row + r * Math.cos(u)),
      ]
    }
    for (let i = 0; i < 8; i++) {
      const shade = 0.88 + 0.105 * Math.cos(i * 2.2 + row)
      b.quad(p(i, 0), p(i + 1, 0), p(i + 1, 0.84), p(i, 0.84), row === 0 ? light : iron, shade)
      b.quad(p(i, 0.84), p(i + 1, 0.84), p(i + 1, 1), p(i, 1), row === 2 ? bronze : indigo)
      if (row === 0) b.tri([0, 0.218, 0.046 * s], p(i, 0), p(i + 1, 0), iron)
    }
  }
  for (const f of [-1, 1]) b.ball(0.031 * f, 0.196, s * 0.071, 0.0025, 0.0025, 0.0025, '#c5985b')
}
function features(b, side) {
  face(b, 0.008, 0.253, 0.041, side === 1 ? '#d69a72' : '#e6ae84', false, false, { job: 'guard' })
  if (side < 0) return
  whiskers(b, 0.008, 0.253, 0.041, 'guard')
  // Short, swept beard starting under the lower lip.
  for (let i = -1; i <= 1; i++) {
    const center = i === 0
    b.beam(
      [0.041, 0.224, i * 0.006],
      [0.04, center ? 0.208 : 0.211, i * 0.003],
      0.0048,
      center ? ink : '#49332b',
      0.00065,
      7,
    )
  }
}
// The split silk pennant hangs from two ties. Its centre and border
// are sampled on the same folds instead of floating in front of the cloth.
function banner(b, x, z, side) {
  const p = (u, v) => [
    x - 0.211 * u + 0.034 * Math.sin(v * Math.PI) * u ** 5,
    0.55 - 0.16 * v - 0.022 * u + 0.01 * Math.sin(6 * u) * u,
    z + side * u * (0.019 * Math.sin(7 * u + 0.6 * v) - 0.019 * Math.sin(10 * u - v)),
  ]
  for (let i = 0; i < 13; i++)
    for (let j = 0; j < 12; j++) {
      const k = i / 13,
        d = (i + 1) / 13,
        l = j / 12,
        h = (j + 1) / 12
      b.quad(
        p(k, l),
        p(k, h),
        p(d, h),
        p(d, l),
        i === 12 || j === 0 || j === 11 ? '#92422c' : i === 0 ? '#bb8d54' : side > 0 ? '#ae3628' : '#2e575c',
        0.93 + 0.13 * Math.cos(9 * k + 1.1 * h),
      )
      if (!j) for (const v of [0.066, 0.93]) b.line(p(k, v), p(d, v), '#e3ac5e')
    }
  for (const s of [-1, 1]) {
    const ring = (i, r) => {
      const pt = p(0.44 + 0.145 * r * Math.cos((i * TAU) / 20), 0.5 + 0.188 * r * Math.sin((i * TAU) / 20))
      pt[2] += s * 0.0018
      return pt
    }
    for (let i = 0; i < 20; i++) {
      b.tri(ring(i, 0.76), ring(i + 1, 0.76), ring(0, 0), '#e6b25b')
      b.line(ring(i, 1), ring(i + 1, 1), brass)
      if (i % 4 === 0) b.tri(ring(i, 1.14), ring(i + 2, 1.14), ring(i + 1, 1.52), brass)
    }
  }
  for (const h of [0.4, 0.53]) b.beam([x, h, z], [x, h + 0.016, z], 0.008, brass, 0.008, 8)
}

// Parade and gate figures share a costume. The side determines which
// side of the figure faces away from the passage or the sedan.
function regalia(b, duty, side) {
  const z = -side * 0.069
  const a = [0.037, 0.141, z],
    e = [-0.111, 0.06, z * 1.05]
  b.beam(a, e, 0.012, '#422b2a', 0.009, 8)
  b.beam([-0.101, 0.065, z * 1.05], e, 0.011, brass, 0.01)
  b.beam(a, [0.076, 0.162, z], 0.009, '#744128', 0.008)
  b.beam([0.032, 0.151, z], [0.044, 0.131, z], 0.007, brass)
  b.ball(0.077, 0.162, z, 0.009, 0.009, 0.01, brass)
  b.path(
    [
      [0.076, 0.162, z],
      [0.084, 0.133, z],
      [0.076, 0.115, z],
    ],
    red,
  )
  const x = 0.065,
    w = side * 0.086
  b.beam([x, 0.017, w], [x, 0.465, w], 0.006, '#704031', 0.006, 7)
  b.beam([x, 0.42, w], [x, 0.447, w], 0.009, brass, 0.009)
  if (duty === 'banner') {
    b.beam([x, 0.433, w], [x, 0.562, w], 0.006, '#764427')
    banner(b, x, w, side)
    b.ball(x, 0.57, w, 0.013, 0.016, 0.013, brass)
  } else {
    const top = [x, 0.552, w],
      base = [x, 0.442, w]
    for (const s of [-1, 1])
      for (const f of [-1, 1]) {
        const mid = [x + s * 0.017, 0.476, w],
          spine = [x, 0.479, w + f * 0.009]
        b.tri(base, mid, spine, s === f ? '#899a9b' : '#e4e7da')
        b.tri(top, mid, spine, s === f ? '#c4d6da' : '#63777d')
      }
    for (let i = -2; i <= 2; i++) {
      const a = [x - 0.024, 0.415, w + 0.009 * i]
      b.tri(
        [x, 0.447, w],
        a,
        [x - 0.075 + 0.005 * i, 0.394 - 0.005 * i, w + 0.016 * i],
        i % 2 ? red : '#e7502c',
      )
      b.tri([x, 0.447, w], a, [x - 0.006, 0.384, w + 0.012 * i], i % 2 ? '#ba2420' : '#f66634')
    }
  }
}
function uniform(b, duty, side) {
  const cloth = duty === 'patrol' ? '#265762' : red
  for (let i = 0; i < 24; i++) {
    const hem = (k, t) =>
      ring(
        (k * 2) / 3,
        0.047 + 0.017 * t + 0.004 * t * (k % 2),
        0.143 - t * (0.075 + 0.003 * Math.cos((k * TAU) / 6)),
      )
    b.quad(hem(i, 0), hem(i + 1, 0), hem(i + 1, 0.93), hem(i, 0.93), cloth, i % 2 ? 0.82 : 1)
    b.quad(hem(i, 0.93), hem(i + 1, 0.93), hem(i + 1, 1), hem(i, 1), '#692e25')
  }
  b.beam([0, 0.126, 0], [0, 0.209, 0], 0.046, indigo, 0.055, 12)
  b.beam([0, 0.2, 0], [0.006, 0.229, 0], 0.046, cloth, 0.026, 10)
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 4; j++) {
      const y = 0.153 + j * 0.013,
        r = 0.051 + j * 0.0016
      const p = (u, v) => ring(i + u + 0.06 * (j % 2), r + 0.002 * (1 - v), y + v * 0.014)
      b.quad(p(0.02, 0), p(0.02, 1), p(0.96, 1), p(0.96, 0), i % 2 ? light : iron, j % 2 ? 0.96 : 0.85)
      if (j % 2 === 0) b.line(p(0.14, 0), p(0.84, 0), '#776950')
    }
    if (i !== 0 && i !== 15) {
      b.quad(
        ring(i, 0.05, 0.137),
        ring(i + 1, 0.05, 0.137),
        ring(i + 0.94, 0.068, 0.088),
        ring(i + 0.03, 0.068, 0.088),
        i % 2 ? iron : indigo,
      )
      b.line(ring(i, 0.068, 0.088), ring(i + 1, 0.068, 0.088), brass)
    }
  }
  b.beam([0, 0.131, 0], [0, 0.153, 0], 0.055, '#623829', 0.055, 12)
  for (let i = 1; i < 12; i++) {
    const p = ring((i * 16) / 12, 0.054, 0.142)
    b.ball(...p, 0.003, 0.004, 0.003, bronze)
  }
  oval(b, 0.054, 0.142, 0, 0.007, 0.011, 0.018, bronze, 10)
  b.ball(0.06, 0.143, 0, 0.005, 0.007, 0.008, '#9d3628')
  for (const s of [-1, 1]) {
    b.beam([0.021, 0.221, s * 0.035], [0.054, 0.165, 0], 0.005, '#9d6c38')
    const hand = s === side ? [0.065, 0.167, 0.086 * s] : [0.025, 0.135, 0.07 * s]
    const elbow = [0.005, 0.153, s * 0.074]
    b.beam([0, 0.202, 0.05 * s], elbow, 0.023, cloth, 0.019, 9)
    b.beam(elbow, hand, 0.02, cloth, 0.014, 9)
    b.beam(
      elbow,
      elbow.map((x, j) => 0.21 * x + 0.79 * hand[j]),
      0.021,
      '#4d3631',
      0.016,
      9,
    )
    b.ball(...hand, 0.016, 0.017, 0.016, '#d79c73')
    b.ball(hand[0] + 0.009, hand[1] + 0.008, hand[2] - 0.008 * s, 0.008, 0.008, 0.008, '#ebbc8c')
    shoulder(b, s)
    b.beam([0.017, 0.211, s * 0.041], [0.055, 0.19, 0], 0.004, '#793d29', 0.003, 6)
  }
  oval(b, 0.056, 0.188, 0, 0.006, 0.012, 0.012, bronze, 8)
  oval(b, 0.061, 0.188, 0, 0.003, 0.008, 0.008, '#74332a', 8)
  features(b, side)
  helmet(b, side)
  regalia(b, duty, side)
}

const uniformScale = eyeHeight / 0.253
// Keep one local-space drawing per facing. Bake it into the building's
// existing batches so the gate animation and picking still use one object.
const sentries = new Map()
export function guard(b, duty = 'post', side = 1) {
  const key = duty + side
  if (!sentries.has(key)) {
    const drawing = new Ink()
    drawing.at(0, 0, 0, 0, uniformScale, () => {
      uniform(drawing, duty, side)
      for (const s of [-1, 1]) drawing.at(0.008 * s, 0.104, s * 0.029, 0, 1, () => boot(drawing, s))
    })
    sentries.set(key, drawing)
  }
  b.occupants(() => b.imprint(sentries.get(key)))
}

export function marcher(duty, side = 1) {
  const b = new Ink()
  b.at(0, 0, 0, 0, uniformScale, () => uniform(b, duty, side))
  return marchingLegs(b.build(false, false))
}

export function marchingLegs(figure) {
  const legs = [-1, 1].map((s) => {
    const leg = new Ink()
    leg.at(0, 0, 0, 0, uniformScale, () => boot(leg, s))
    const foot = leg.build(false, false)
    foot.position.set(0, 0.104, s * 0.029).multiplyScalar(uniformScale)
    figure.add(foot)
    return foot
  })
  figure.userData.step = (phase) => {
    const swing = 0.49 * Math.sin(phase)
    legs.forEach((leg, i) => {
      leg.rotation.z = i ? swing : -swing
      leg.position.y =
        uniformScale * (0.104 * Math.cos(swing) + 0.018 * Math.max(0, (i ? 1 : -1) * Math.cos(phase)))
    })
  }
  return figure
}
