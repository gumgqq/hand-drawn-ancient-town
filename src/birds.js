import * as T from 'three'
import { AnimalInk, loft, mix, oval, plume, profileAt, stroke } from './fauna.js'
import { bounds, bend, crossings, hasRiver, mountainous, land } from './land.js'

const ink = '#25383e',
  shell = '#fff9e5',
  ash = '#95abb1',
  blue = '#395568'
// Cross sections from tail to breast. Positive X is the direction of flight.
function form(b, bands, back, belly) {
  loft(
    b,
    (bands.length - 1) * 3,
    14,
    (u, t) => {
      const [x, y, w, h] = profileAt(bands, u * (bands.length - 1))
      return [x, y + h * Math.cos(t), w * Math.sin(t)]
    },
    (u, t) => mix(back, belly, 0.34 - Math.cos(t) * 2.3 + 0.14 * Math.sin(u * 12)),
  )
}
export const species = {
  egret: {
    name: '白鹭',
    scale: 0.99,
    hz: 12.9,
    back: shell,
    belly: '#d6ddd8',
    wing: '#e9e4d5',
    tips: '#e9efed',
    span: 1,
  },
  swallow: {
    name: '燕子',
    scale: 0.65,
    hz: 24.6,
    back: ink,
    belly: '#eee0c4',
    wing: blue,
    tips: '#273745',
    span: 1,
  },
  magpie: {
    name: '喜鹊',
    scale: 0.81,
    hz: 19,
    back: ink,
    belly: shell,
    wing: '#326070',
    tips: '#182c42',
    span: 0.91,
  },
  kingfisher: {
    name: '翠鸟',
    scale: 0.62,
    hz: 36,
    back: '#148fa0',
    belly: '#ec8b37',
    wing: '#228bad',
    tips: '#165572',
    span: 0.68,
  },
  goose: {
    name: '鸿雁',
    scale: 1.08,
    hz: 11.6,
    back: '#8e725d',
    belly: '#e6dac3',
    wing: '#a68f79',
    tips: '#56463e',
    span: 1.12,
  },
  crane: {
    name: '丹顶鹤',
    scale: 1.23,
    hz: 8.6,
    back: shell,
    belly: '#e7e1ce',
    wing: shell,
    tips: ink,
    span: 1.26,
  },
  hawk: {
    name: '苍鹰',
    scale: 1.1,
    hz: 10,
    back: '#704731',
    belly: '#e6c08c',
    wing: '#845b44',
    tips: '#412f28',
    span: 1.17,
  },
}
function wing(sign, type) {
  const profile = species[type],
    white = type === 'egret',
    soaring = type === 'hawk' || type === 'crane'
  const b = new AnimalInk(),
    edge = profile.wing,
    feather = profile.tips
  for (let i = 0; i < 8; i++) {
    const k = i / 7
    const at = (t, front) => [
      front ? 0.037 + 0.02 * Math.sin(t * 2.84) : -0.062 + 0.024 * t,
      0.012 * Math.sin(t * 2.8),
      sign * 0.11 * t,
    ]
    b.quad(
      at(i / 8, 1),
      at(i / 8, 0),
      at((i + 1) / 8, 0),
      at((i + 1) / 8, 1),
      type === 'magpie' && i < 5 ? shell : edge,
      1 - 0.033 * (i % 3),
    )
    plume(
      b,
      [0.014, 0.008, sign * (0.01 + k * 0.095)],
      [-0.091 + 0.019 * k, -0.003, sign * (0.019 + k * 0.105)],
      0.014,
      white ? (i % 3 ? '#c5d0cc' : '#dddcd1') : i % 3 === 1 ? edge : feather,
      sign,
      type === 'hawk',
    )
    const cover = type === 'magpie' && i < 5 ? shell : type === 'kingfisher' ? '#34b6bd' : edge
    plume(
      b,
      [0.033, 0.01, sign * (0.008 + 0.091 * k)],
      [-0.058 + 0.022 * k, 0.011, sign * (0.019 + 0.105 * k)],
      0.012,
      mix(cover, profile.back, i % 2 ? 0.09 : 0.35),
      sign,
    )
    plume(
      b,
      [0.041, 0.013, sign * (0.009 + 0.086 * k)],
      [-0.016 + 0.013 * k, 0.015, sign * (0.021 + 0.096 * k)],
      0.011,
      mix(cover, white ? ash : profile.back, i % 2 ? 0.18 : 0.05),
      sign,
    )
  }
  // A curved cuff straddles the wrist through flexion.
  for (let j = 0; j < 4; j++) {
    plume(
      b,
      [0.022 + j * 0.005, 0.01, sign * 0.051],
      [-0.024 + j * 0.018, 0.01, sign * (0.148 - 0.003 * j * j)],
      0.016,
      mix(edge, white ? ash : profile.back, 0.2 + 0.06 * j),
      sign,
    )
  }
  const shoulder = b.build(),
    hand = new AnimalInk()
  const wrist = [0.028, 0.007, 0]
  for (let i = 0; i < 10; i++) {
    const k = i / 9
    const swift = type === 'swallow'
    const outer = soaring ? 0.074 : swift ? 0.152 : 0.111
    const end = [
      -0.094 + 0.137 * k - (swift ? 0.051 * k * k : 0),
      -0.013 + 0.014 * k + 0.003 * Math.sin(6 * k),
      sign * (0.019 + outer * k + (soaring ? 0.083 : swift ? 0.014 : 0.041) * Math.sin(Math.PI * k)),
    ]
    const vane = type === 'crane' ? feather : mix(feather, edge, i % 3 === 1 ? 0.46 : 0.13)
    plume(
      hand,
      [-0.04 + 0.083 * k, 0.005, 0],
      end,
      (soaring ? 0.016 : 0.018) - 0.008 * k,
      vane,
      sign,
      type === 'hawk',
    )
    hand.tri(wrist, [-0.052, 0.001, 0], [(end[0] + 0.01) * 0.6, -0.001, end[2] * 0.63], edge, 0.95)
    plume(
      hand,
      [-0.032 + 0.073 * k, 0.009, 0],
      [end[0] * 0.73, 0.005, end[2] * 0.56],
      0.012,
      mix(edge, profile.back, k * 0.6),
      sign,
    )
  }
  const tip = hand.build()
  tip.position.set(0, 0.004, sign * 0.11)
  shoulder.scale.z = profile.span
  shoulder.add(tip)
  return { shoulder, tip, sign }
}

// In flight the egret tucks its neck into the breast, while the crane
// and goose extend theirs. Carry one contour from breast to bill so
// neither the throat nor the painted cap breaks away from the head.
function waterbird(b, type, x, y) {
  const crane = type === 'crane',
    white = type === 'egret'
  const { back, belly } = species[type]
  const neck = white
    ? [
        [0.041, 0.001, 0.029, 0.032],
        [0.055, -0.003, 0.023, 0.026],
        [0.065, 0.001, 0.019, 0.025],
        [0.075, 0.014, 0.015, 0.018],
      ]
    : [
        [0.039, 0.002, 0.029, 0.031],
        [0.067, 0.012, 0.021, 0.022],
        [0.094, 0.023, 0.014, 0.015],
        [x - 0.043, y - 0.004, 0.012, 0.012],
        [x - 0.026, y - 0.001, 0.013, 0.013],
      ]
  const goose = type === 'goose'
  const length = goose ? 0.056 : 0.089
  const contour = [
    [-0.119, 0.005, 0.003, 0.002],
    [-0.071, 0.002, 0.021, 0.019],
    [0, 0, 0.033, 0.035],
    ...neck,
    [x - 0.015, y, 0.017, 0.017],
    [x - 0.004, y + 0.002, 0.019, 0.019],
    [x + 0.008, y + 0.001, 0.017, 0.0165],
    [x + 0.015, y - 0.0003, 0.012, 0.011],
    [x + 0.021, y - 0.001, 0.0085, 0.0076],
    [x + 0.031, y - 0.002, goose ? 0.009 : 0.0069, 0.0062],
    [x + length * 0.78, y - 0.006, goose ? 0.008 : 0.003, goose ? 0.0046 : 0.0027],
    [x + length, y - 0.008, goose ? 0.0022 : 0.00024, goose ? 0.00175 : 0.00036],
  ]
  const last = contour.length - 1
  const at = (i, t, add = 0) => {
    const [a, h, w, d] = profileAt(contour, i)
    return [a, h + (d + add) * Math.cos(t), (w + add) * Math.sin(t)]
  }
  const bill = crane ? '#6e684b' : '#cd8a30'
  loft(
    b,
    last * 2,
    14,
    (u, t) => at(u * last, t),
    (u, t, [a, , z]) => {
      const f = Math.cos(t)
      let c = mix(back, belly, 0.34 - f * 2.3 + 0.13 * Math.sin(u * 12))
      if (crane) {
        const black = Math.min((a - 0.073) / 0.023, (0.748 - f) * 6)
        c = mix(c, ink, black)
        const crown = Math.hypot((a - x + 0.003) / 0.014, z / 0.011)
        if (f > 0) c = mix(c, '#bb3528', (1.16 - crown) * 3.9)
      } else if (!white) {
        const brown = mix('#75513a', back, 0.61 + 0.41 * f)
        const cheek = mix(brown, belly, (a - x + 0.021) * 62 - 0.41 - f * 1.75)
        c = mix(c, cheek, (a - 0.043) * 26)
      } else c = mix(c, ash, Math.max(0, 1 - Math.abs(a - 0.074) * 47) * 0.21)
      const tip = goose
        ? mix(bill, ink, Math.max((a - x - 0.046) * 93, 0.04 - 0.13 * f))
        : mix(bill, crane ? ink : '#77441d', (a - x - 0.018) / length - 0.25 * f)
      return mix(c, tip, (a - x - 0.012) * 116)
    },
  )
  if (goose) {
    const tip = [x + length + 0.00126, y - 0.008, 0]
    for (let j = 0; j < 14; j++)
      b.tri(tip, at(last, (j * Math.PI) / 7), at(last, ((j + 1) * Math.PI) / 7), ink)
  }
  for (const s of [-1, 1]) {
    stroke(
      b,
      (u, v) => at(last - 3.98 + 3.72 * u, s * (1.63 + 0.12 * v), 0.00018),
      crane ? '#3a3330' : '#8f5928',
      9,
    )
    stroke(
      b,
      (u, v) => at(last - 4.33 + 0.87 * u, s * (1.019 + 0.129 * v), 0.00024),
      crane ? ink : '#784f29',
      5,
    )
    if (white) stroke(b, (u, v) => at(last - 5.24 + 1.13 * u, s * (1.36 + 0.32 * v), 0.00061), '#d6a546', 7)
  }
}

export function bird(type) {
  if (typeof type === 'boolean') type = type ? 'egret' : 'swallow'
  const profile = species[type],
    white = type === 'egret',
    long = type === 'goose' || type === 'crane'
  const b = new AnimalInk(),
    top = profile.back
  const x = long ? (type === 'crane' ? 0.205 : 0.161) : white ? 0.102 : 0.061,
    y = long ? 0.036 : white ? 0.025 : 0.016
  if (white || long) waterbird(b, type, x, y)
  else {
    form(
      b,
      [
        [-0.119, 0.005, 0.003, 0.002],
        [-0.071, 0.002, 0.021, 0.019],
        [0, 0, 0.033, 0.035],
        [0.041, 0.002, 0.029, 0.032],
        [0.068, 0.002, 0.015, 0.019],
        [0.07, 0.008, 0.002, 0.003],
      ],
      top,
      profile.belly,
    )
    if (type === 'swallow') oval(b, 0.058, -0.003, 0, 0.022, 0.014, 0.019, '#ae472e', 9)
    form(
      b,
      [
        [x - 0.026, y, 0.008, 0.01],
        [x - 0.009, y, 0.02, 0.02],
        [x + 0.01, y, 0.017, 0.017],
        [x + 0.023, y - 0.003, 0.004, 0.005],
      ],
      top,
      type === 'swallow' ? '#a75234' : type === 'magpie' ? ink : profile.belly,
    )
  }
  if (type === 'hawk') {
    for (let i = 0; i < 5; i++)
      for (const side of [-1, 1])
        b.line([-0.05 + 0.018 * i, -0.019, 0.022 * side], [-0.039 + 0.018 * i, -0.032, 0], '#8f6244')
    b.beam([x + 0.029, y - 0.004, 0], [x + 0.041, y - 0.009, 0], 0.0065, '#c38231', 0.0045, 7)
    b.beam([x + 0.041, y - 0.009, 0], [x + 0.037, y - 0.019, 0], 0.0045, '#885333', 0.0008, 7)
  }
  if (type === 'kingfisher') {
    oval(b, x - 0.007, y + 0.004, 0, 0.032, 0.023, 0.024, top)
    for (const s of [-1, 1]) {
      oval(b, x - 0.009, y - 0.009, 0.019 * s, 0.015, 0.009, 0.005, '#db712a', 7)
      oval(b, x - 0.022, y - 0.009, 0.019 * s, 0.009, 0.008, 0.006, shell, 7)
    }
  }
  if (!white && !long)
    b.beam(
      [x + 0.014, y, 0],
      [x + (type === 'kingfisher' ? 0.089 : 0.045), y - 0.008, 0],
      0.009,
      type === 'hawk' ? '#bc8432' : ink,
      0.0006,
      7,
    )
  for (const s of [-1, 1]) {
    if (type === 'kingfisher') {
      for (let j = 0; j < 5; j++)
        stroke(
          b,
          (u, v) => [
            x + 0.011 - j * 0.007 - 0.005 * u,
            y + 0.021 - 0.008 * u + v * 0.0018,
            s * (0.009 + 0.011 * u),
          ],
          '#8bdbcf',
          4,
        )
    }
    if (type === 'goose' || type === 'hawk') {
      stroke(
        b,
        (u, v) => [
          x + 0.012 - 0.036 * u,
          y + 0.009 + 0.002 * Math.sin(u * 4) + v * 0.003,
          s * (0.014 + 0.004 * Math.sin(3.7 * u)),
        ],
        shell,
        6,
      )
    }
    const eye = type === 'kingfisher' ? 0.021 : 0.016
    oval(
      b,
      x + 0.009,
      y + 0.004,
      s * eye,
      0.0051,
      0.0051,
      0.0039,
      white || type === 'hawk' ? '#cb9337' : shell,
      8,
    )
    oval(b, x + 0.01, y + 0.004, s * (eye + 0.002), 0.00385, 0.00385, 0.0033, '#201e1c', 8)
    b.ball(x + 0.011, y + 0.0055, s * (eye + 0.0048), 0.00132, 0.00132, 0.00132, shell)
    if (type === 'hawk' || type === 'magpie' || type === 'kingfisher') {
      b.path(
        [
          [x + 0.014, y + 0.008, 0.015 * s],
          [x, y + 0.012, 0.018 * s],
          [x - 0.02, y + 0.006, 0.017 * s],
        ],
        type === 'hawk' ? '#f2cd91' : '#7cb0aa',
      )
    }
    const length =
      { magpie: 0.265, hawk: 0.188, goose: 0.153, swallow: 0.133, kingfisher: 0.127 }[type] ?? 0.144
    for (let j = 0; j < 4; j++) {
      const z = s * (0.004 + j * (type === 'hawk' ? 0.015 : 0.009))
      const color = white || type === 'crane' ? shell : j % 2 ? profile.wing : profile.tips
      plume(
        b,
        [-0.061, 0.007, z * 0.19],
        [-length + 0.0023 * j * j, 0.014 + 0.001 * j, z],
        type === 'hawk' ? 0.013 : 0.009,
        color,
        s,
        type === 'hawk',
      )
    }
    if (white || type === 'crane') {
      if (white)
        for (let k = 0; k < 2; k++)
          stroke(
            b,
            (u, v) => [
              x - 0.008 - 0.082 * u,
              y + 0.015 + 0.012 * Math.sin(3 * u) - 0.018 * u + v * 0.0023,
              s * (0.008 + 0.005 * k + 0.008 * u),
            ],
            k ? shell : '#b1bebe',
            9,
          )
      b.beam([-0.061, -0.009, s * 0.01], [-0.185, 0.008, s * 0.017], 0.0039, ink, 0.0024)
      for (let k = -1; k <= 1; k++)
        b.beam([-0.18, 0.007, s * 0.017], [-0.21, 0.008, s * 0.017 + k * 0.007], 0.0023, '#836b3d', 0.0007)
    } else if (type === 'swallow') {
      plume(b, [-0.075, 0.01, s * 0.014], [-0.218, 0.023, s * 0.065], 0.011, ink, s)
      b.tri([-0.084, 0.007, 0], [-0.116, 0.012, s * 0.028], [-0.108, 0.008, 0], shell)
    }
  }
  const body = b.build(),
    wings = [wing(-1, type), wing(1, type)]
  body.name = profile.name
  body.scale.setScalar(profile.scale)
  for (const { shoulder, sign } of wings) {
    shoulder.position.set(0, 0.011, sign * 0.017)
    body.add(shoulder)
  }
  return { body, wings, white, type }
}
export function flap({ body, wings, type }, time, phase) {
  const beat = time * species[type].hz + phase
  const strength =
    (type === 'hawk' ? 0.19 : 1) *
    (0.07 + 0.93 * T.MathUtils.smoothstep(Math.sin(time * 1.49 + phase), -0.62, 0.65))
  for (const { shoulder, tip, sign } of wings) {
    shoulder.rotation.x = -sign * (0.136 + 0.74 * Math.sin(beat) * strength)
    tip.rotation.x = sign * (0.172 + 0.465 * Math.cos(beat - 0.24) * strength)
    tip.rotation.y = -sign * (0.193 + (0.5 + 0.5 * Math.cos(beat)) * 0.32 * strength)
  }
  const lift = strength * Math.sin(beat + 0.7)
  body.rotation.z = 0.037 + lift * (type === 'crane' ? 0.021 : 0.036)
  // The high-frequency heave settles as the wings lock into a glide.
  return lift * 0.012
}

export function visitors({ season, weather }) {
  const wet = hasRiver(),
    mild = weather !== 'snow' && season !== 'winter'
  return {
    egret: wet && mild ? 2 : 0,
    swallow: mild ? 3 : 0,
    magpie: 2,
    kingfisher: wet && mild ? 1 : 0,
    hawk: mountainous() && weather === 'sunny' ? 1 : 0,
    goose: season === 'autumn' || (season === 'spring' && land.kind === 9) ? 5 : 0,
    crane: wet && !mild ? 2 : 0,
  }
}
export function flock(scene) {
  const birds = []
  for (const [type, n] of Object.entries({
    egret: 2,
    swallow: 3,
    magpie: 2,
    kingfisher: 1,
    hawk: 1,
    goose: 5,
    crane: 2,
  })) {
    for (let j = 0; j < n; j++) {
      const p = bird(type)
      p.index = j
      birds.push(p)
      scene.add(p.body)
    }
  }
  return (time, night, climate = { season: 'spring', weather: 'sunny' }) => {
    const counts = visitors(climate),
      X = bounds.x + 0.78,
      Z = bounds.r - 0.46,
      H = (mountainous() ? 5.63 : 3.12) + 0.41 * bounds.scale
    for (const [i, p] of birds.entries()) {
      const { type, index: j, body: o } = p
      o.visible = j < counts[type] && (!night || (type === 'magpie' && j === 0))
      if (!o.visible) continue
      const phase = 1.776 * i + (land.seed % 11),
        fast = type === 'kingfisher',
        large = type === 'crane' || type === 'egret'
      const speed = large ? 0.115 : fast ? 0.205 : type === 'goose' ? 0.089 : type === 'hawk' ? 0.104 : 0.151
      const t =
        (time * speed) / bounds.scale +
        (large || fast ? 0.4 : type === 'magpie' ? 2.45 : 0) -
        (type === 'goose' ? 0 : j * (large ? 0.067 : 0.19))
      let x = X * Math.sin(t),
        dx = X * Math.cos(t),
        z,
        dz,
        h,
        bank
      if (large || fast) {
        const offset = fast ? -0.5 : 0.58
        z = bend(x) + offset * Math.cos(t) + 0.34 * (j - 0.5)
        dz = (bend(x + 0.05) - bend(x - 0.05)) * 10 * dx - offset * Math.sin(t)
        h = fast ? 0.98 + 0.223 * Math.cos(t * 3) : 1.69 + 0.23 * j + 0.34 * Math.sin(t * 2 + 0.3)
        if (fast) h += 0.59 * Math.exp(-0.28 * (x - (crossings[0]?.x ?? 0)) ** 2)
        bank = 0.24 * Math.sin(t)
      } else if (type === 'hawk' || type === 'goose') {
        const eagle = type === 'hawk',
          rank = Math.ceil(j / 2),
          side = (j % 2 ? 1 : -1) * rank
        const rx = X * (eagle ? 0.64 : 1.12) - side * 0.47,
          rz = Z * (eagle ? 0.83 : 0.72) - side * 0.41
        const angle = t - 0.076 * rank
        x = rx * Math.sin(angle)
        dx = rx * Math.cos(angle)
        z = rz * Math.cos(angle)
        dz = -rz * Math.sin(angle)
        h = H + (eagle ? 1.03 + 0.53 * Math.sin(2 * t) : 0.48 + 0.09 * rank)
        bank = eagle ? 0.35 : 0.115
      } else {
        z = Z * Math.sin(2 * t + 0.52) + 0.52 * Math.sin(phase + 0.53 * time)
        dz = 2 * Z * Math.cos(2 * t + 0.52) + (0.276 * Math.cos(phase + 0.53 * time) * bounds.scale) / speed
        h = H + j * 0.23 + 0.28 * Math.sin(t * 4 + phase) - (type === 'magpie' ? 0.56 : 0)
        bank = 0.43 * Math.sin(t * 3)
      }
      o.rotation.order = 'YXZ'
      o.rotation.y = Math.atan2(-dz, dx)
      o.rotation.x = bank
      o.position.set(x, h + flap(p, time, phase), z)
    }
  }
}
