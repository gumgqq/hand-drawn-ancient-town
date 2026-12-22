import { TAU, tone } from './ink.js'
import { oldPine } from './relief.js'

const ash = '#948774',
  cream = '#d7c5a3',
  tile = '#495e62',
  brown = '#81422d',
  bronze = '#526052',
  brass = '#ba8848',
  sides = [-1, 1]
const ground = 0.09,
  seat = 0.224,
  towerScale = 1.37

function flight(b, z, y, depth, rise, width, n) {
  for (let j = 0; j < n; j++) {
    const top = ((j + 1) * rise) / n,
      t = z - ((j + 0.5) * depth) / n
    b.box(0, y, t, width, top, depth / n, j % 2 ? '#cec0a5' : cream, false)
    b.line([-width / 2, y + top, t + depth / (2 * n)], [width / 2, y + top, t + depth / (2 * n)], ash)
    for (const s of sides)
      b.box(s * (width / 2 + 0.02), y, t, 0.041, top + 0.022, depth / n, '#b5a689', false)
  }
}

// Three landings on one centre line. The upper two meet the flats of
// the octagonal stonework rather than its projecting corners.
function courtStones(b) {
  b.part('base', () => {
    b.box(0, 0, -0.053, 2.936, 0.077, 2.811, ash, false, 12)
    b.box(0, 0.071, -0.053, 2.964, ground - 0.071, 2.833, '#c5b599', '#8d836c', 12)
    for (let j = -6; j <= 5; j++) {
      const z = j * 0.22
      b.line([-1.392, ground + 0.001, z], [1.392, ground + 0.001, z], '#a79a84')
      for (let k = -3; k <= 3; k++) {
        const x = (k + (j % 2) / 2) * 0.371
        b.line([x, ground + 0.001, z], [x, ground + 0.001, z + 0.22], '#ac9d82')
      }
    }
    flight(b, 1.522, 0, 0.1585, ground, 0.598, 3)
    b.at(0, ground, 0, TAU / 16, 1, () => {
      b.beam([0, 0, 0], [0, 0.044, 0], 0.895, '#a39276', 0.873, 8)
      b.beam([0, 0.044, 0], [0, 0.102, 0], 0.834, '#8a6a52', 0.815, 8)
      b.beam([0, 0.102, 0], [0, seat - ground, 0], 0.838, cream, 0.859, 8)
    })
    for (let j = 1; j < 8; j++)
      b.at(0, ground, 0, (TAU * j) / 8, 1, () => {
        for (let k = -3; k <= 3; k++) {
          const x = k * 0.093
          b.tri([x - 0.035, 0.048, 0.774], [x, 0.097, 0.76], [x + 0.035, 0.048, 0.774], '#b28e68')
        }
        b.line([-0.32, 0.121, 0.787], [0.32, 0.121, 0.787], ash)
      })
    const flat = Math.cos(TAU / 16)
    flight(b, 1.028, ground, 1.028 - 0.859 * flat, seat - ground, 0.406, 5)
    flight(b, 0.78, seat, 0.78 - towerScale * 0.47 * flat, towerScale * 0.108, 0.295, 5)
  })
}

// Low plaster walls capped with weathered tiles leave the stepped base
// visible from across the street. Every bay is framed by brick piers.
function wall(b, w, n) {
  b.part('wall', () => {
    b.box(0, 0, 0, w, 0.074, 0.084, '#837964', false)
    b.box(0, 0.074, 0, w, 0.174, 0.063, '#c9a275', false)
    for (let j = 0; j <= n; j++) {
      const x = w * (j / n - 0.5)
      b.box(x, 0, 0, 0.055, 0.279, 0.091, brown, false)
      b.box(x, 0.248, 0, 0.077, 0.025, 0.112, ash, false)
    }
  })
  b.part('roof', () =>
    b.finish(3, () => {
      for (const s of sides) {
        const face = (x, t) => [x, 0.308 - t * 0.047, s * 0.087 * t]
        b.quad(face(-w / 2, 0), face(w / 2, 0), face(w / 2, 1), face(-w / 2, 1), tile)
        const count = Math.ceil(w / 0.063)
        for (let k = 0; k <= count; k++) {
          const x = w * (k / count - 0.5)
          b.line(face(x, 0), face(x, 1), '#384449')
        }
        b.box(0, 0.239, s * 0.065, w, 0.023, 0.045, '#5c473a', false)
      }
      b.box(0, 0.3, 0, w + 0.04, 0.026, 0.031, '#475055', false)
    }),
  )
}

function votiveLamp(b, light) {
  b.part('lantern', () => {
    b.beam([0, 0, 0], [0, 0.065, 0], 0.108, ash, 0.071, 8)
    b.beam([0, 0.065, 0], [0, 0.245, 0], 0.045, cream, 0.039, 8)
    b.beam([0, 0.245, 0], [0, 0.29, 0], 0.057, bronze, 0.105, 8)
    b.finish(2, () => b.beam([0, 0.29, 0], [0, 0.407, 0], 0.067, tone(light, '#d5a757', '#ffd276'), 0.067, 8))
    for (let j = 0; j < 8; j++) {
      const a = (TAU * j) / 8,
        x = 0.067 * Math.cos(a),
        z = 0.067 * Math.sin(a)
      b.beam([x, 0.29, z], [x, 0.407, z], 0.006, brown, 0.006, 4)
    }
    b.beam([0, 0.407, 0], [0, 0.48, 0], 0.125, bronze, 0.031, 8)
    b.ball(0, 0.496, 0, 0.024, 0.031, 0.024, brass)
    b.lamp(0, 0.349, 0, 0.38)
  })
}

// Dressed arch stones, a barred fanlight and twin studded door leaves
// fit the taper of the first storey and meet the upper landing.
export function ironPortal(b, r, h, light) {
  const z = r * Math.cos(TAU / 16),
    w = 0.063,
    spring = h * 0.51
  const arch = (a, t, depth) => [t * Math.cos(a), spring + t * Math.sin(a), z + depth]
  b.box(0, 0, z, 2 * w, spring, 0.023, '#652d1e')
  for (const s of sides) {
    b.box(s * (w + 0.012), 0, z, 0.024, spring, 0.044, '#aa7047')
    b.box(s * 0.003, 0, z + 0.012, 0.006, spring, 0.004, '#35231c', false)
    for (const y of [0.029, 0.085, 0.12])
      for (const x of [0.015, 0.047]) b.ball(s * x, y, z + 0.014, 0.004, 0.004, 0.004, brass)
  }
  b.box(0, 0, z + 0.019, 0.185, 0.015, 0.061, ash)
  b.box(0, spring - 0.008, z + 0.013, 0.19, 0.016, 0.031, '#bd8956')
  const paper = tone(light, '#bc905d', '#ffc867')
  for (let k = 0; k < 12; k++) {
    const a = (k * TAU) / 24,
      d = ((k + 1) * TAU) / 24
    b.finish(2, () => b.tri(arch(0, 0, 0.009), arch(a, w, 0.009), arch(d, w, 0.009), paper))
    b.quad(arch(a, w, 0.009), arch(a, w, 0.022), arch(d, w, 0.022), arch(d, w, 0.009), '#59301c')
    b.quad(
      arch(a, w, 0.022),
      arch(a, w + 0.024, 0.022),
      arch(d, w + 0.024, 0.022),
      arch(d, w, 0.022),
      k % 2 ? '#a5633d' : '#ba784c',
    )
    if (k % 2 === 0) b.line(arch(0, 0, 0.01), arch(a, w, 0.01), '#632d20')
  }
}

export function ironCourt(b, light, roof, lantern, timber, tower) {
  courtStones(b)
  // The pagoda records the joint between the flexible ground and the
  // rigid tower immediately above its own stone footing.
  b.at(0, seat, 0, 0, towerScale, tower)
  b.at(0, ground, -1.136, 0, 1, () => {
    b.part('base', () => {
      b.box(0, 0, 0, 1.69, 0.066, 0.499, cream)
      flight(b, 0.328, 0, 0.091, 0.066, 0.329, 2)
    })
    b.at(0, 0.066, 0, 0, 1, () => timber(b, 1.525, 0.369, 0.484, 5, light))
    roof(b, 0.553, 1.896, 0.709, 0.305, 0.624, tile)
    for (const s of sides) lantern(b, s * 0.581, 0.454, 0.235, 0.632, 0.42)
  })
  for (const s of sides) {
    b.at(s * 1.384, ground, -0.051, Math.PI / 2, 1, () => wall(b, 2.712, 6))
    b.at(s * 1.073, ground, -1.407, 0, 1, () => wall(b, 0.622, 2))
    b.at(s * 1.001, ground, 1.305, 0, 1, () => wall(b, 0.766, 2))
    b.at(s * 0.47, ground, 1.228, 0, 1, () => votiveLamp(b, light))
    for (const f of sides)
      b.at(s * 1.047, ground, f > 0 ? 0.812 : -0.614, s + f, f > 0 ? 0.6 : 0.778, () => {
        b.part('finish', () => {
          for (let j = -1; j <= 1; j++)
            b.ball(
              j * 0.181,
              0.044,
              0.111 * Math.sin(j * 2),
              0.16,
              j === 0 ? 0.077 : 0.131,
              0.128,
              j === 0 ? '#798057' : '#687159',
              0.28,
            )
          oldPine(b, true)
        })
      })
  }
}
