import { face } from './attire.js'
import { basket } from './basketry.js'
import { strawHat } from './crafts.js'
import { TAU } from './ink.js'
import { oval } from './ornament.js'

const brass = '#d6a055',
  dark = '#523124',
  pine = '#ac6c3f',
  stone = '#9d9380'
const both = [-1, 1]
const styles = [
  ['#3c6971', '#884025', '#356760'],
  ['#b6864e', '#86532f', '#64492e'],
  ['#41546a', '#a23c29', '#2d665d'],
]

// Keep the seated figure in its own local coordinate system on a bend.
export function followBank(b, slope) {
  const seat = b.seated
  function bend(data, from = 0, to = 0) {
    for (let i = 0; i < data.length; i += 3) data[i + 2] += slope * (i >= from && i < to ? seat.x : data[i])
  }
  bend(b.v, seat?.v, seat?.endV)
  bend(b.l, seat?.l, seat?.endL)
  bend(b.wicks)
  for (const c of b.curves) c[4] += slope * (seat && c[0] >= seat.v && c[0] < seat.endV ? seat.x : c[2])
}

// Seated on the open edge of the deck. The hands share the first joint
// of the split bamboo rod. The rest of the figure faces local +X.
function fisherman(b, paint) {
  const skin = '#dba379',
    belt = '#42352c'
  b.at(0.051, 0.166, 0.31, -Math.PI / 2, 0.001, () => {
    for (const s of both) {
      b.beam([1, 76, 17 * s], [59, 66, s * 21], 24, paint, 18, 8)
      b.beam([59, 67, 21 * s], [72, 17, 21 * s], 16, '#4c4840', 11, 8)
      b.beam([72, 15, s * 21], [71, 33, s * 21], 12, '#d0b997', 12, 7)
      oval(b, 82, 10, s * 21, 24, 10, 13, '#342e2c')
    }
    b.beam([0, 73, 0], [8, 134, 0], 38, paint, 31, 11)
    b.beam([3, 92, 0], [5, 102, 0], 38, belt, 37, 12)
    b.beam([9, 138, 0], [17, 154, 0], 18, skin, 14, 9)
    for (const s of both) {
      b.beam([6, 130, s * 28], [27, 101, s * 41], 19, paint, 16, 9)
      const hand = [s > 0 ? 83 : 60, s > 0 ? 128 : 117, s * 6]
      b.beam([27, 101, s * 41], hand, 16, paint, 12, 9)
      b.beam([hand[0] - 9, hand[1] - 4, hand[2] + s * 6], hand, 13, '#ddd3b4', 11, 9)
      oval(b, ...hand, 11, 10, 10, skin)
      b.line([17, 145, 18 * s], [39, 117, 1], '#efe1c2')
    }
    face(b, 18, 171, 32, skin, false, true)
    oval(b, 5, 178, 0, 27, 28, 31, '#544339')
    b.beam([43, 152, 0], [49, 122, 0], 12, '#978575', 2, 8)
    b.at(18, -40, 0, 0, 1, () => strawHat(b, 'angler'))
  })
}

function tackle(b, reach, scale = 1) {
  const cast = reach > 0
  // Both grips stay fixed when the distance from the deck to the water changes.
  b.beam([0.066, 0.274, 0.351], [0.045, 0.294, 0.393], 0.008, '#814c2c', 0.0075, 8)
  const point = (t) => [
    0.045 - 0.136 * t,
    0.294 + (cast ? 0.272 : 0.165) * t + 0.068 * Math.sin(t * Math.PI),
    0.393 + ((reach || 0.52) - 0.393) * t,
  ]
  const n = cast ? 12 : 5
  for (let j = 0; j < n; j++) {
    const r = 0.0075 - (0.005 * j) / n
    b.beam(point(j / n), point((j + 1) / n), r, j % 2 ? '#bb883e' : '#cf9749', r - 0.0005, 7)
    b.beam(point(j / n), point((j + 0.081) / n), r * 1.19, '#57311d', r * 1.13, 6)
  }
  const [x, , z] = point(1),
    y = cast ? -0.155 / scale : 0.231
  b.path([point(1), [x + 0.006, 0.32, z + 0.008], [x, y + 0.016, z]], '#785438')
  b.beam([x, y, z], [x, y + 0.041, z], 0.006, '#f7e6ac', 0.0035, 6)
  oval(b, x, y + 0.024, z, 0.011, 0.019, 0.011, '#ce4325', 8)
  if (!cast) return
  for (let j = 0; j < 3; j++) {
    const r = 0.045 + j * 0.048
    const at = (t) => [x + r * Math.cos(t), y, 0.97 * r * Math.sin(t) + z]
    for (let k = 0; k < 24; k++)
      if ((k + 3 * j) % 11 < 8)
        b.line(at((k * TAU) / 24), at(((k + 1) * TAU) / 24), j === 1 ? '#5c9b9b' : '#d7e9ce')
  }
}

function deck(b, post, trim, onWater) {
  b.part('base', () => {
    if (onWater) {
      for (const s of both) {
        b.box(0, 0.012, s * 0.287 - 0.03, 0.887, 0.041, 0.097, dark, false)
        for (const d of both) {
          const x = s * 0.337,
            z = d * 0.287 - 0.03
          b.beam([x, -0.33, z], [x, 0.024, z], 0.05, post, 0.045, 8)
          b.beam([x, -0.164, z], [x * 0.42, 0.016, z], 0.021, dark, 0.021, 5)
        }
      }
      b.box(-0.155, -0.021, -0.591, 0.318, 0.052, 0.252, post, false)
      for (const dx of [-0.276, -0.035]) b.beam([dx, -0.32, -0.61], [dx, 0.042, -0.61], 0.022, dark, 0.022, 6)
    } else b.box(0, 0, -0.03, 0.81, 0.047, 0.744, stone)
    for (const s of both)
      for (const d of both) {
        b.box(s * 0.337, 0.04, d * 0.287 - 0.03, 0.124, 0.05, 0.121, '#b8af93')
        b.box(s * 0.337, 0.09, d * 0.287 - 0.03, 0.079, 0.045, 0.078, dark)
      }
    for (let j = 0; j < 12; j++) {
      const z = -0.426 + j * 0.076
      b.box(0, 0.13, z, 0.916, 0.036, 0.074, ['#bc8850', '#bb7b45', '#b88050'][j % 3], false)
      b.line([-0.45, 0.167, z - 0.036], [0.45, 0.167, z - 0.036], '#865435')
      for (let k = 0; k < 3; k++) {
        const x = b.rand() * 0.59 - 0.42
        b.line(
          [x, 0.167, z - 0.023 + k * 0.019],
          [x + 0.22, 0.167, z - 0.019 + k * 0.019],
          k % 2 ? '#aa6c3d' : '#d29b62',
        )
      }
    }
    for (const s of both) {
      b.box(s * 0.373, 0.083, 0, 0.061, 0.048, 0.928, dark)
      b.box(0, 0.086, s * 0.425, 0.923, 0.051, 0.052, post)
      b.box(0, 0.108, s * 0.452, 0.926, 0.009, 0.006, brass, false)
    }
    for (let j = 0; j < 3; j++) b.box(-0.155, j * 0.046, -0.493 + j * 0.06, 0.302, 0.05, 0.086, '#bfae92')
  })
  b.part('wall', () => {
    for (const s of both)
      b.at(s * 0.413, 0, -0.016, (Math.PI * s) / 2, 1, () => {
        for (let i = -2; i <= 2; i++) {
          const x = i * 0.185
          b.box(x, 0.162, 0, 0.024, 0.158, 0.023, post, false)
          b.beam([x, 0.32, 0], [x, 0.34, 0], 0.019, brass, 0.009, 7)
          if (i === 2) continue
          for (const d of both)
            b.path(
              [
                [x, 0.24, 0],
                [x + 0.092, 0.24 + d * 0.039, 0],
                [x + 0.185, 0.24, 0],
              ],
              brass,
            )
          b.box(x + 0.092, 0.229, 0, 0.026, 0.028, 0.024, trim, false)
        }
        for (const y of [0.187, 0.286]) b.box(0, y, 0, 0.782, 0.02, 0.027, post, false)
        b.box(0, 0.305, 0, 0.789, 0.008, 0.031, brass, false)
      })
  })
}

export function fishingPavilion(b, v, site, roof, lantern) {
  const [tile, post, trim] = styles[v]
  deck(b, post, trim, !!site?.scale)
  for (const s of both)
    for (const d of both) {
      b.at(s * 0.317, 0, d * 0.234 - 0.068, 0, 1, () => {
        b.part('post', () => {
          b.beam([0, 0.166, 0], [0, 0.214, 0], 0.058, stone, 0.047, 10)
          b.beam([0, 0.204, 0], [0, 0.642, 0], 0.034, post, 0.027, 10)
          for (const y of [0.219, 0.56, 0.595]) b.beam([0, y, 0], [0, y + 0.01, 0], 0.035, brass, 0.035, 10)
        })
        b.part('beam', () => {
          for (let i = 0; i < 3; i++) {
            const width = 0.097 + i * 0.038
            b.box(
              0,
              0.603 + 0.024 * i,
              0,
              i === 1 ? 0.066 : width,
              0.025,
              i === 1 ? width : 0.068,
              i === 1 ? post : trim,
              false,
            )
          }
          for (const [dx, dz] of [
            [-s, 0],
            [0, -d],
          ]) {
            b.beam([0, 0.486, 0], [0.134 * dx, 0.636, dz * 0.134], 0.014, post, 0.026, 5)
            b.path(
              [
                [0, 0.52, 0],
                [0.056 * dx, 0.545, 0.056 * dz],
                [0.105 * dx, 0.625, 0.105 * dz],
              ],
              brass,
            )
          }
        })
      })
    }
  b.part('beam', () => {
    for (const s of both) {
      const z = s * 0.234 - 0.068
      b.box(0, 0.621, z, 0.785, 0.053, 0.059, trim)
      b.box(0, 0.631, z + s * 0.031, 0.714, 0.009, 0.008, brass, false)
      b.box(s * 0.317, 0.621, -0.068, 0.057, 0.053, 0.619, post)
      for (let j = -3; j <= 3; j++) b.box(0.089 * j, 0.668, z, 0.032, 0.022, 0.21, pine, false)
    }
    b.box(0, 0.668, -0.068, 0.755, 0.029, 0.582, dark, false)
  })
  b.part('window', () => {
    for (const s of both) {
      if (v === 1) {
        b.at(s * 0.315, 0, -0.06, Math.PI / 2, 1, () => {
          for (let i = 0; i < 14; i++)
            b.box(0, 0.612 - i * 0.012, 0, 0.419, 0.011, 0.008, i % 2 ? '#d6a15e' : '#bd8643', false)
          for (const x of [-0.137, 0.137]) b.line([x, 0.62, s * 0.007], [x, 0.45, s * 0.007], dark)
          b.beam([-0.214, 0.447, 0], [0.214, 0.447, 0], 0.018, pine, 0.018, 8)
        })
      } else {
        b.box(s * 0.155, 0.257, -0.305, 0.305, 0.288, 0.018, v === 0 ? '#ddc39a' : '#cfac75', false)
        for (let j = 0; j < 6; j++)
          b.box(s * (0.025 + j * 0.051), 0.247, -0.304, 0.009, 0.306, 0.032, post, false)
      }
    }
    for (const h of [0.196, 0.252, 0.548, 0.604]) b.box(0, h, -0.304, 0.641, 0.02, 0.036, post, false)
    b.box(0, 0.546, 0.202, 0.207, 0.093, 0.02, brass)
    b.box(0, 0.552, 0.214, 0.193, 0.081, 0.009, trim, false)
    for (const j of [-1, 0, 1])
      b.path(
        [
          [0.047 * j - 0.025, 0.59, 0.22],
          [0.047 * j, 0.606, 0.22],
          [0.047 * j + 0.025, 0.59, 0.22],
          [0.047 * j, 0.574, 0.22],
          [0.047 * j - 0.025, 0.59, 0.22],
        ],
        brass,
      )
  })
  b.fixedTile = true
  b.at(0, 0, -0.068, 0, 1, () => {
    roof(b, 0.684, 0.954, 0.791, v === 2 ? 0.155 : 0.254, v === 1 ? 0.47 : 0, tile)
    if (v === 2) {
      b.part('beam', () => {
        b.box(0, 0.788, 0, 0.405, 0.115, 0.319, trim)
        for (const y of [0.817, 0.881]) b.box(0, y, 0, 0.434, 0.013, 0.349, brass, false)
      })
      roof(b, 0.895, 0.673, 0.585, 0.196, 0, '#436e70')
    }
    if (v !== 1)
      b.part('roof', () => {
        const y = v === 2 ? 1.113 : 0.935
        b.beam([0, y - 0.019, 0], [0, y + 0.042, 0], 0.062, trim, 0.024, 10)
        oval(b, 0, y + 0.05, 0, 0.032, 0.04, 0.032, brass)
        b.beam([0, y + 0.071, 0], [0, y + 0.135, 0], 0.016, dark, 0.002, 7)
      })
  })
  for (const s of both) lantern(b, 0.304 * s, 0.61, 0.258, 0.84)
  // On curved banks fit the pier around a rigid seat and angler, including
  // the grip and line. The range also covers the empty seat in a preview.
  const seated = { x: b.point(0.051, 0, 0.31)[0], v: b.v.length, l: b.l.length }
  b.part('finish', () => {
    b.box(0.051, 0.166, 0.296, 0.076, 0.041, 0.072, dark, false)
    b.box(0.051, 0.207, 0.296, 0.089, 0.008, 0.091, pine)
  })
  b.occupants(() => {
    fisherman(b, trim)
    tackle(b, site?.reach ?? 0.87, site?.scale)
  })
  if (site?.scale) b.seated = { ...seated, endV: b.v.length, endL: b.l.length }
  b.part('finish', () => {
    b.at(-0.177, 0.166, 0.297, 0, 0.001, () => basket(b, 0, 0, 0, 58, 54, 81))
    oval(b, -0.213, 0.273, 0.31, 0.024, 0.032, 0.023, '#57958d', 9)
    b.beam([-0.213, 0.294, 0.31], [-0.213, 0.311, 0.31], 0.009, brass, 0.013, 8)
  })
}
