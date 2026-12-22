import { TAU, tone } from './ink.js'
import { lantern, roof } from './craft.js'

const sides = [-1, 1]
const dark = '#563522',
  oak = '#87462b',
  pine = '#ac6933',
  cord = '#d6ae69',
  reed = '#c69855'
const bronze = '#947039',
  iron = '#47473c'

// Leave a gap in the wooden sill at the centre of the apron, facing the quay.
function apron(b) {
  b.part('base', () => {
    b.box(0, 0, 0, 0.888, 0.048, 0.816, '#928974', true, 6)
    b.box(0, 0.044, 0, 0.91, 0.022, 0.832, dark, true, 6)
    for (let i = -6; i <= 6; i++)
      b.box(0, 0.066, 0.064 * i, 0.912, 0.016, 0.063, i % 2 ? '#b58454' : '#b88c59', false, 5)
    b.box(0, 0, 0.442, 0.328, 0.038, 0.076, '#bdac8c', true, 3)
    for (const s of sides) {
      b.box(0.304 * s, 0.033, 0.414, 0.304, 0.043, 0.03, oak)
      b.box(0.444 * s, 0.074, 0, 0.022, 0.018, 0.807, dark, false)
      for (const z of [-0.324, -0.11, 0.104, 0.318]) {
        b.box(0.439 * s, 0.082, z, 0.027, 0.118, 0.027, oak, false)
        b.box(0.439 * s, 0.178, z, 0.03, 0.011, 0.03, cord, false)
      }
      b.box(0.439 * s, 0.162, 0, 0.024, 0.018, 0.677, pine, false)
      b.box(0.439 * s, 0.115, 0, 0.014, 0.011, 0.623, oak, false)
    }
  })
}

function crate(b, x, y, z, a = 0, scale = 1) {
  b.at(x, y, z, a, scale, () => {
    b.box(0, 0, 0, 0.196, 0.133, 0.156, '#b27a42')
    for (const j of [-1, 0, 1]) {
      b.line([0.05 * j, 0.134, -0.078], [0.05 * j, 0.134, 0.078], oak)
      b.line([-0.098, 0.066 + j * 0.036, 0.079], [0.098, 0.066 + j * 0.036, 0.079], oak)
    }
    for (const s of sides) {
      b.box(0, 0.053, s * 0.079, 0.19, 0.016, 0.007, '#764627', false)
      b.box(s * 0.065, 0.001, 0, 0.013, 0.138, 0.172, cord, oak)
      b.box(s * 0.099, 0.052, 0, 0.007, 0.016, 0.161, dark, false)
    }
    b.box(-0.012, 0.032, 0.083, 0.033, 0.081, 0.005, '#ead396', false)
    b.box(-0.012, 0.04, 0.086, 0.018, 0.016, 0.003, '#9c3721', false)
    b.line([-0.008, 0.068, 0.087], [-0.008, 0.103, 0.087], dark)
    b.line([-0.017, 0.071, 0.087], [-0.017, 0.094, 0.087], oak)
    for (const s of sides)
      for (const k of sides) b.box(0.087 * s, 0.119, 0.07 * k, 0.023, 0.017, 0.021, iron, false)
  })
}

function ropeCoil(b, x, z) {
  const spiral = (i, k) => {
    const r = 0.028 + 0.00081 * i,
      a = (TAU * i) / 16
    const w = r + 0.007 * Math.cos((k * Math.PI) / 2)
    return [x + w * Math.sin(a), 0.089 + 0.007 * Math.sin((k * Math.PI) / 2), z + w * Math.cos(a)]
  }
  for (let i = 0; i < 51; i++) {
    for (let j = 0; j < 4; j++)
      b.quad(
        spiral(i, j),
        spiral(i + 1, j),
        spiral(i + 1, j + 1),
        spiral(i, j + 1),
        j === 1 ? cord : '#8f6034',
        i % 2 ? 1 : 0.87,
      )
    b.line(spiral(i, 0), spiral(i + 1, 0), oak)
  }
  b.beam(spiral(51, 0), [x + 0.109, 0.089, z - 0.048], 0.007, cord)
}

function cask(b, x, y, z) {
  const at = (j, h, r) => [x + r * Math.cos((j * TAU) / 12), y + h, z + r * Math.sin((j * TAU) / 12)]
  for (let j = 0; j < 12; j++) {
    const p = at(j, 0, 0.08),
      q = at(j, 0.102, 0.096),
      r = at(j, 0.198, 0.08)
    b.quad(p, q, at(j + 1, 0.102, 0.096), at(j + 1, 0, 0.08), pine, j % 2 ? 0.93 : 1)
    b.quad(q, r, at(j + 1, 0.198, 0.08), at(j + 1, 0.102, 0.096), reed, j % 2 ? 0.9 : 1)
    b.tri(r, at(j + 1, 0.198, 0.08), [x, y + 0.195, z], '#a56638')
    b.path([p, q, r], oak)
    for (const h of [0.025, 0.15, 0.184]) {
      const d = h < 0.1 ? 0.088 : h < 0.16 ? 0.09 : 0.083
      b.quad(
        at(j, h, d),
        at(j, h + 0.012, d),
        at(j + 1, h + 0.012, d),
        at(j + 1, h, d),
        h > 0.18 ? cord : iron,
      )
    }
  }
  b.box(x, y + 0.199, z, 0.154, 0.008, 0.027, oak, false)
}

// Woven mat on bent cane hoops, bound at regular intervals. The ridge
// carries a light dusting of snow; the turned-down edges stay ochre.
function canopy(b) {
  const rib = (x, j, k = 0) => [
    x,
    0.477 + (0.18 + k) * Math.sin((Math.PI * j) / 16),
    -0.088 + (0.342 + k) * Math.cos((Math.PI * j) / 16),
  ]
  b.part('roof', () => {
    for (let i = -6; i < 6; i++)
      for (let j = 0; j < 16; j++) {
        const x = 0.073 * i,
          z = x + 0.073
        const snow = b.snow && j > 2 && j < 13
        b.quad(
          rib(x, j),
          rib(z, j),
          rib(z, j + 1),
          rib(x, j + 1),
          snow ? '#e3ecec' : i % 2 ? '#c49652' : '#cca061',
          j % 2 ? 0.97 : 1,
        )
        if (!(j % 2)) b.line(rib(x, j, 0.002), rib(z, j, 0.002), snow ? '#cbdbdb' : '#a67540')
      }
    for (const i of [-6, -3, 0, 3, 6])
      for (let j = 0; j < 16; j++) {
        const x = 0.073 * i
        b.beam(rib(x, j, 0.002), rib(x, j + 1, 0.002), 0.009, Math.abs(i) === 6 ? oak : '#8b6339', 0.009, 4)
      }
    for (const j of [0, 16]) b.beam(rib(-0.462, j), rib(0.462, j), 0.019, pine)
  })
}

function room(b, y, h, night, upper = false) {
  const half = upper ? 0.332 : 0.364
  b.part('wall', () => {
    b.box(0, y, -0.169, half * 2, h, 0.399, upper ? '#dfc090' : '#ba814d')
    for (let j = -5; j <= 5; j++) b.line([j * 0.058, y, -0.37], [j * 0.058, y + h, -0.37], pine)
    for (const s of sides) {
      b.box(0, y + h - 0.048, s * 0.2 - 0.169, half * 2 + 0.065, 0.044, 0.042, dark)
      for (const x of [-half, -0.123, 0.123, half]) b.box(x, y, s * 0.2 - 0.169, 0.035, h, 0.035, oak, false)
      for (const v of [0.025, h - 0.057]) b.box(s * half, y + v, -0.169, 0.035, 0.028, 0.428, oak, false)
      b.box(s * half, y, -0.169, 0.024, h, 0.028, oak, false)
    }
  })
  b.part('beam', () => {
    for (const s of sides) {
      for (const k of sides) {
        const x = s * half,
          z = k * 0.235 - 0.17
        b.box(x, y + h - 0.064, z, 0.058, 0.028, 0.055, pine, false)
        b.box(x, y + h - 0.038, z, 0.103, 0.018, 0.036, dark, false)
        b.box(x, y + h - 0.023, z, 0.047, 0.018, 0.087, oak, false)
      }
      for (const x of [-0.083, 0.083]) {
        b.box(s * half, y + h * 0.36, x - 0.16, 0.012, h * 0.29, 0.092, dark, false)
        for (let j = -2; j <= 2; j++)
          b.box(s * (half + 0.009), y + h * 0.36, x - 0.16 + j * 0.018, 0.012, h * 0.29, 0.008, oak, false)
      }
    }
  })
  b.part('window', () => {
    for (const s of sides) {
      const x = (s * (half + 0.123)) / 2
      const light = tone(night, '#92734f', '#ffc563')
      b.box(x, y + h * 0.32, 0.043, 0.17, h * 0.44, 0.021, dark, false)
      b.finish(2, () => b.box(x, y + h * 0.35, 0.055, 0.146, h * 0.38, 0.009, light, false))
      b.lamp(x, y + h * 0.54, 0.064, 0.17)
      for (let j = -2; j <= 2; j++)
        b.box(x + j * 0.028, y + h * 0.35, 0.061, 0.006, h * 0.38, 0.008, oak, false)
      b.box(x, y + h * 0.57, 0.061, 0.156, 0.009, 0.01, oak, false)
      b.box(x, y + h * 0.31, 0.056, 0.19, 0.016, 0.045, dark)
      b.box(0.056 * s, y, 0.045, 0.108, h * 0.83, 0.024, '#753b27')
      for (const k of [0.11, 0.61, 0.78]) b.box(0.056 * s, y + k * h, 0.059, 0.109, 0.015, 0.017, pine, false)
      b.box(s * 0.024, y + 0.39 * h, 0.061, 0.017, 0.032, 0.014, bronze, false)
    }
  })
}

function shed(b, night) {
  for (const s of sides) {
    b.part('post', () => {
      for (const z of [-0.352, 0.207]) {
        const x = s * 0.368
        b.box(x, 0.074, z, 0.058, 0.052, 0.058, '#93816a')
        b.beam([x, 0.109, z], [x, 0.484, z], 0.021, oak)
        b.beam([x, 0.386, z], [x, 0.411, z], 0.024, cord)
      }
      b.box(0.368 * s, 0.43, -0.086, 0.046, 0.05, 0.637, oak)
      b.beam([0.368 * s, 0.322, 0.207], [0.243 * s, 0.451, 0.207], 0.018, oak, 0.016, 4)
      b.beam([0.368 * s, 0.29, -0.352], [0.368 * s, 0.461, -0.192], 0.018, oak, 0.015, 4)
    })
  }
  b.part('beam', () => {
    for (const z of [-0.35, 0.207]) b.box(0, 0.441, z, 0.859, 0.037, 0.042, dark)
    for (let j = -4; j <= 4; j++)
      b.box(0.08 * j, 0.074, -0.362, 0.079, 0.342, 0.02, j % 2 ? '#a66031' : pine, false)
    for (const s of sides) b.beam([s * 0.345, 0.144, -0.38], [0, 0.378, -0.38], 0.016, oak, 0.016, 4)
    b.box(0, 0.127, -0.378, 0.73, 0.026, 0.022, dark, false)
    for (const y of [0.133, 0.379]) b.box(0, y, -0.344, 0.741, 0.024, 0.029, dark, false)
  })
  b.part('window', () => {
    const glow = tone(night, '#846243', '#ffd189')
    b.finish(2, () => b.box(0, 0.238, -0.345, 0.284, 0.12, 0.012, glow))
    b.lamp(0, 0.29, -0.324, 0.2)
    for (let i = -3; i <= 3; i++) b.box(i * 0.04, 0.232, -0.334, 0.014, 0.135, 0.012, oak, false)
  })
  canopy(b)
  lantern(b, -0.272, 0.446, 0.233, 0.76)
  b.part('finish', () => {
    for (let j = -1; j <= 1; j++) crate(b, j * 0.211, 0.082, -0.215)
    crate(b, -0.11, 0.221, -0.215)
    crate(b, 0.106, 0.221, -0.215)
    for (const z of [0.061, 0.264]) cask(b, 0.242, 0.082, z)
    crate(b, -0.235, 0.082, 0.211, 0.092)
    ropeCoil(b, -0.292, 0.016)
  })
}

// Steelyard with a short suspension, weighted tail and three cord sling.
function balance(b) {
  b.box(0, 0.074, 0, 0.042, 0.438, 0.046, oak)
  b.box(0, 0.074, 0, 0.068, 0.05, 0.064, '#a09679')
  b.box(0, 0.441, 0, 0.046, 0.022, 0.05, cord, false)
  b.beam([0, 0.35, 0], [-0.099, 0.485, 0], 0.012, pine, 0.012, 4)
  b.box(-0.078, 0.485, 0, 0.231, 0.032, 0.046, oak)
  b.beam([-0.144, 0.495, 0], [-0.144, 0.404, 0], 0.006, cord)
  b.beam([-0.297, 0.396, 0], [-0.048, 0.412, 0], 0.009, oak)
  for (let i = 0; i < 5; i++) {
    const x = -0.106 - 0.015 * i
    b.line([x, 0.398, 0.01], [x, 0.418, 0.01], cord)
  }
  b.beam([-0.066, 0.412, 0], [-0.066, 0.335, 0], 0.005, cord)
  b.beam([-0.066, 0.305, 0], [-0.066, 0.348, 0], 0.025, iron, 0.012, 8)
  b.beam([-0.239, 0.206, 0], [-0.239, 0.228, 0], 0.053, bronze, 0.098, 16)
  for (let i = 0; i < 3; i++) {
    const a = (TAU * i) / 3
    b.beam([-0.239, 0.4, 0], [-0.239 + 0.09 * Math.cos(a), 0.228, 0.09 * Math.sin(a)], 0.004, cord)
  }
  for (let j = 0; j < 9; j++)
    b.beam(
      [-0.24, 0.224, 0],
      [-0.24 + 0.042 * Math.sin(j * 2), 0.256 + 0.009 * Math.cos(j), 0.044 * Math.cos(j * 2)],
      0.026,
      reed,
      0.016,
      7,
    )
}

function hoist(b) {
  const p = (x, y) => [x, y, 0.273]
  b.part('post', () => {
    b.box(0.322, 0.074, 0.273, 0.058, 0.757, 0.065, oak)
    b.box(0.322, 0.074, 0.273, 0.095, 0.104, 0.09, '#918671')
    b.beam(p(0.317, 0.521), p(0.154, 0.773), 0.024, pine, 0.021, 4)
    b.beam([0.322, 0.115, 0.128], p(0.322, 0.397), 0.017, dark)
  })
  b.part('beam', () => {
    b.box(0.222, 0.757, 0.273, 0.398, 0.045, 0.062, dark)
    b.box(0.222, 0.802, 0.273, 0.398, 0.014, 0.065, pine, false)
    for (const x of [0.294, 0.348]) b.box(x, 0.75, 0.273, 0.012, 0.073, 0.076, cord, false)
  })
  b.part('finish', () => {
    for (const [x, y, r] of [
      [0.079, 0.744, 0.049],
      [0.323, 0.395, 0.058],
    ]) {
      const wheel = (j) => [
        x + r * Math.sin((TAU * j) / 8) * 0.8,
        y + r * Math.cos((TAU * j) / 8) * 0.8,
        0.345,
      ]
      b.beam([x, y, 0.233], [x, y, 0.352], 0.012, iron)
      b.beam([x, y, 0.305], [x, y, 0.331], r, oak, r, 14)
      b.beam([x, y, 0.331], [x, y, 0.343], r, reed, r, 14)
      for (let j = 0; j < 4; j++) b.line(wheel(j), wheel(j + 4), dark)
    }
    b.beam([0.323, 0.395, 0.351], [0.363, 0.353, 0.351], 0.01, iron)
    b.beam([0.363, 0.353, 0.351], [0.363, 0.353, 0.397], 0.012, pine)
    b.beam([0.371, 0.42, 0.319], [0.118, 0.774, 0.319], 0.006, cord)
    for (let j = 0; j < 8; j++) {
      const a = (TAU * j) / 8
      b.line([0.323, 0.395, 0.311], [0.323 + 0.058 * Math.sin(a), 0.395 + 0.058 * Math.cos(a), 0.327], dark)
    }
    b.beam([0.032, 0.744, 0.319], [0.032, 0.452, 0.319], 0.006, cord)
    b.beam([0.032, 0.443, 0.319], [0.032, 0.465, 0.319], 0.015, bronze)
    for (const s of sides)
      for (const k of sides)
        b.beam([0.032, 0.453, 0.319], [0.032 + s * 0.065, 0.313, 0.319 + k * 0.079], 0.005, cord)
    crate(b, 0.032, 0.174, 0.319)
  })
}

export function cargoHouse(b, v, night) {
  apron(b)
  if (v === 0) return shed(b, night)
  const tall = v === 2
  room(b, 0.082, 0.414, night)
  if (tall) {
    b.part('beam', () => {
      b.box(0, 0.487, -0.121, 0.816, 0.044, 0.572, dark)
      for (const s of sides) b.beam([s * 0.328, 0.376, 0.04], [s * 0.328, 0.501, 0.147], 0.019, oak)
    })
    room(b, 0.531, 0.333, night, true)
    for (let i = -4; i <= 4; i++) b.box(i * 0.088, 0.531, 0.148, 0.017, 0.116, 0.017, oak, false)
    for (const y of [0.559, 0.635]) b.box(0, y, 0.148, 0.748, 0.018, 0.024, pine, false)
    hoist(b)
  }
  b.at(0, 0, -0.119, 0, 1, () => roof(b, tall ? 0.86 : 0.49, 0.884, 0.598, 0.216, 0.46, '#566867'))
  b.part('beam', () => {
    for (const s of sides) {
      if (tall && s > 0) continue
      b.box(s * 0.332, tall ? 0.844 : 0.478, 0.085, 0.025, 0.036, 0.114, oak, false)
      b.box(s * 0.332, tall ? 0.848 : 0.482, 0.142, 0.028, 0.022, 0.008, bronze, false)
    }
  })
  lantern(b, -0.332, tall ? 0.844 : 0.48, 0.109, 0.74)
  if (!tall) lantern(b, 0.332, 0.48, 0.109, 0.74)
  b.part('finish', () => {
    if (tall) {
      crate(b, -0.248, 0.082, 0.294, -0.075)
      crate(b, -0.248, 0.221, 0.294, 0.042, 0.87)
      ropeCoil(b, -0.318, 0.14)
    } else {
      b.at(-0.11, 0, 0.289, 0, 1, () => balance(b))
      ropeCoil(b, -0.28, 0.289)
      for (const z of [0.188, 0.338]) crate(b, 0.137, 0.082, z, 0, 0.89)
      crate(b, 0.137, 0.205, 0.255, 0, 0.88)
      cask(b, 0.329, 0.082, 0.264)
    }
  })
}

// Low arrangements under the awning of an expanded warehouse leave
// the porter's route through the centre clear.
export function warehouseGoods(b, v) {
  b.part('finish', () => {
    for (const side of sides) {
      crate(b, 0.191 * side, 0, 0.135, 0.03 * side)
      if (v === 1 || side > 0) cask(b, 0.399 * side, 0, 0.129)
      if (v === 2 || side < 0) crate(b, 0.178 * side, 0.14, 0.132, -0.03 * side, 0.84)
    }
  })
}

// Sample both stacks on the bent pier, outside the public landing.
export function pierGoods(b, pt, side) {
  b.part('finish', () => {
    const [x, y, z] = pt(0.241, 1.097, 0.022)
    const [u, h, v] = pt(0.23, 1.339, 0.022)
    crate(b, x, y, z, side > 0 ? Math.PI - 0.04 : 0.04, 0.847)
    crate(b, x + 0.007, y + 0.118, z - 0.012, 0.16, 0.677)
    b.at(u, h, v, 0, 0.847, () => cask(b, 0, 0, 0))
    const rope = pt(-0.323, 1.165, 0.022)
    b.at(rope[0], rope[1] - 0.082, rope[2], -0.18, 1, () => ropeCoil(b, 0, 0))
  })
}
