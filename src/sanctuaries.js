import { TAU, tone } from './ink.js'
import { oldPine } from './relief.js'
import { masonryAxis, standOnPlinth } from './lotFit.js'

const sides = [-1, 1]
const cinnabar = '#963d27',
  tea = '#673424',
  beam = '#593025',
  jade = '#336760',
  brass = '#c4944e',
  stone = '#aaa18b',
  cream = '#e2d4b4',
  tile = '#445e62'

// Stone courses run with the site. A shallow paved landing leaves room
// for a procession on the lower path and for the flight up to the door.
function terrace(b, h, stairs) {
  b.part('base', () => {
    b.box(0, 0, -0.036, 2.92, h - 0.022, 0.826, '#958974', false, 12)
    b.box(0, h - 0.046, -0.036, 2.935, 0.019, 0.842, '#b3a38a', false, 12)
    b.box(0, h - 0.028, -0.036, 2.952, 0.028, 0.856, '#d4c6aa', '#908166', 12)
    const rows = Math.ceil(h / 0.082)
    for (let j = 0; j < rows; j++) {
      for (let i = -6; i <= 6; i++) {
        const x = i * 0.22 + (j % 2 ? 0.11 : 0)
        if (Math.abs(x) > 0.265)
          b.line([x, (j * (h - 0.045)) / rows, 0.378], [x, ((j + 1) * (h - 0.045)) / rows, 0.378], '#736859')
      }
    }
    // Paving stones with staggered joints. Eyes read this as one court,
    // even on a curved three-lot bank.
    for (let k = 0; k < 3; k++) {
      const z = 0.074 + k * 0.103
      for (let j = -6; j <= 6; j++) {
        const x = j * 0.211 + (k % 2 ? 0.096 : 0)
        b.line([x, h + 0.002, z - 0.05], [x, h + 0.002, z + 0.05], '#af9e80')
        if (j < 6) b.line([x, h + 0.002, z + 0.05], [x + 0.211, h + 0.002, z + 0.05], '#aea18d')
      }
    }
    for (let j = 0; j < stairs; j++) {
      const z = 0.488 - (j * 0.116) / stairs,
        x = masonryAxis(b, z)
      b.box(x, (h * j) / stairs, z, 0.47, h / stairs, 0.118 / stairs, j % 2 ? cream : '#c5b59d', '#97866f', 3)
      for (const s of sides)
        b.box(x + 0.254 * s, 0, z, 0.044, (h * (j + 1)) / stairs + 0.017, 0.12 / stairs, stone, false)
    }
  })
}

// Carved octagonal dharani pillars. The alternating lotus petals and
// overhanging stone caps are all modelled around the same spindle.
function sutra(b) {
  b.part('finish', () => {
    let y = 0
    function ring(r, t, h, c) {
      b.beam([0, y, 0], [0, y + h, 0], r, c, t, 8)
      y += h
    }
    ring(0.103, 0.102, 0.026, stone)
    ring(0.095, 0.067, 0.036, cream)
    ring(0.068, 0.083, 0.02, '#90836f')
    ring(0.086, 0.056, 0.018, cream)
    ring(0.054, 0.049, 0.177, '#c9bda4')
    for (let i = 0; i < 8; i++)
      b.at(0, 0, 0, ((i + 0.5) * TAU) / 8, 1, () => {
        b.line([0, 0.119, 0.0505], [0, 0.264, 0.046], '#938570')
        for (let j = 0; j < 6; j++)
          b.line(
            [-0.009, 0.131 + j * 0.021, 0.05 - j * 0.0006],
            [0.008, 0.135 + j * 0.021, 0.05 - j * 0.0006],
            '#a19377',
          )
        b.tri([-0.024, 0.061, 0.067], [0, 0.096, 0.085], [0.024, 0.061, 0.067], cream)
      })
    for (let k = 0; k < 2; k++) {
      ring(0.056 - k * 0.009, 0.086 - 0.01 * k, 0.021, stone)
      ring(0.102 - k * 0.015, 0.043 - k * 0.007, 0.037, cream)
      ring(0.042 - k * 0.008, 0.039 - k * 0.008, 0.038, '#998974')
    }
    ring(0.053, 0.022, 0.028, cream)
    b.ball(0, y + 0.016, 0, 0.024, 0.034, 0.024, stone)
    ring(0.014, 0.002, 0.071, cream)
  })
}

function censer(b) {
  const bronze = '#556354',
    patina = '#778470'
  b.part('finish', () => {
    for (let k = 0; k < 3; k++) {
      const a = (k * TAU) / 3
      b.beam(
        [Math.sin(a) * 0.065, 0, Math.cos(a) * 0.065],
        [Math.sin(a) * 0.044, 0.092, Math.cos(a) * 0.044],
        0.011,
        bronze,
        0.016,
        6,
      )
    }
    b.ball(0, 0.106, 0, 0.098, 0.055, 0.068, bronze)
    b.beam([0, 0.123, 0], [0, 0.156, 0], 0.078, bronze, 0.084, 12)
    b.beam([0, 0.153, 0], [0, 0.164, 0], 0.094, patina, 0.094, 12)
    b.beam([0, 0.164, 0], [0, 0.166, 0], 0.074, '#94826d', 0.074, 12)
    for (const s of sides) {
      const ear = [
        [0.081, 0.111],
        [0.119, 0.151],
        [0.117, 0.205],
        [0.093, 0.199],
      ].map(([x, y]) => [s * x, y, 0])
      for (let k = 0; k < 3; k++) b.beam(ear[k], ear[k + 1], 0.008, bronze, 0.009, 6)
    }
    for (let j = -1; j <= 1; j++) {
      b.beam([0.02 * j, 0.163, 0], [0.026 * j, 0.256, 0], 0.0023, '#a86239', 0.002, 4)
      b.ball(0.026 * j, 0.258, 0, 0.003, 0.004, 0.003, '#ed8035')
    }
  })
}

// One transverse bracket set per post. Dark soffits make the lower ends
// of the rafters and the projecting arms readable at an oblique angle.
export function bracketCourse(b, width, depth, h, bays, paint = jade) {
  const gap = width / bays
  b.part('beam', () => {
    b.box(0, h - 0.031, 0, width + 0.076, 0.035, depth + 0.134, '#482c21', false)
    for (const s of sides)
      b.at(0, h, depth * 0.5 * s, s < 0 ? Math.PI : 0, 1, () => {
        b.box(0, -0.11, 0.014, width + 0.066, 0.042, 0.033, paint, false)
        b.box(0, -0.084, 0.036, width + 0.105, 0.01, 0.028, brass, false)
        for (let i = 0; i <= bays; i++) {
          const x = (i - bays * 0.5) * gap
          b.box(x, -0.132, 0.015, 0.075, 0.032, 0.069, tea, false)
          b.box(x, -0.098, 0.057, gap * 0.59, 0.021, 0.047, cinnabar, false)
          for (const f of sides) {
            const u = x + f * gap * 0.201
            b.beam([x, -0.096, 0.043], [u, -0.045, 0.084], 0.011, brass, 0.014, 4)
            b.box(u, -0.069, 0.081, 0.029, 0.033, 0.048, paint, false)
          }
          b.box(x, -0.044, 0.092, gap * 0.84, 0.023, 0.037, tea, false)
          if (i < bays)
            for (let j = 0; j < 5; j++) {
              const u = x + (gap * (0.5 + j)) / 5
              b.beam([u, -0.023, 0.065], [u, -0.022, 0.137], 0.009, j % 2 ? '#9a5434' : '#b7844a', 0.009, 4)
            }
        }
      })
  })
}

// Recessed doors with leaf-shaped bronze bosses and transoms. Screen
// bars lie in front of the lit paper, separate from the outer columns.
function screens(b, light) {
  b.part('wall', () => {
    b.box(0, 0, -0.086, 1.187, 0.478, 0.21, beam, false)
    b.box(0, 0.022, 0.019, 1.16, 0.412, 0.012, '#342621', false)
    b.box(0, 0, 0.072, 1.192, 0.039, 0.145, '#8c5134', false)
  })
  b.part('window', () => {
    for (const s of sides) {
      for (let j = 0; j < 4; j++) {
        const x = s * (0.194 + 0.106 * j)
        b.box(x, 0.043, 0.042, 0.098, 0.367, 0.03, j % 2 ? tea : cinnabar, '#592a1c')
        b.box(x, 0.065, 0.06, 0.076, 0.079, 0.006, '#ab5730', false)
        b.box(x, 0.162, 0.062, 0.077, 0.211, 0.006, tone(light, '#d1a669', '#ffd886'), false)
        for (let k = -1; k <= 1; k++) b.box(x + k * 0.019, 0.161, 0.067, 0.004, 0.215, 0.004, beam, false)
        for (const y of [0.182, 0.206, 0.33, 0.352]) b.line([x - 0.04, y, 0.071], [x + 0.04, y, 0.071], beam)
        b.box(x, 0.38, 0.058, 0.076, 0.01, 0.01, brass, false)
      }
      b.at(0.143 * s, 0.043, 0.065, -s * 0.96, 1, () => {
        b.box(-0.048 * s, 0, 0, 0.093, 0.368, 0.021, cinnabar)
        b.box(-0.048 * s, 0.039, 0.012, 0.066, 0.274, 0.004, '#7e3624', false)
        b.ball(-0.071 * s, 0.155, 0.017, 0.011, 0.012, 0.006, brass)
      })
    }
    b.box(0, 0.4, 0.063, 1.202, 0.032, 0.04, cinnabar, false)
    // A lotus and a bronze mandorla in the dark opening.
    b.beam([0, 0.223, 0.026], [0, 0.223, 0.031], 0.116, '#8c6234', 0.113, 20)
    b.beam([0, 0.223, 0.032], [0, 0.223, 0.035], 0.092, tone(light, '#b78842', '#ffd889'), 0.091, 20)
    b.box(0, 0.043, 0.067, 0.218, 0.029, 0.083, tea, false)
    for (let i = -3; i <= 3; i++) b.ball(i * 0.026, 0.084, 0.097, 0.016, 0.024, 0.012, brass)
    b.ball(0, 0.118, 0.075, 0.088, 0.033, 0.042, '#a86c2b')
    b.ball(0, 0.162, 0.071, 0.06, 0.063, 0.039, '#dda553')
    b.ball(0, 0.237, 0.071, 0.035, 0.041, 0.033, '#e6b95f')
    b.ball(0, 0.271, 0.071, 0.033, 0.023, 0.029, '#524234')
    b.ball(0, 0.294, 0.071, 0.013, 0.011, 0.013, brass)
    for (const s of sides) {
      b.beam([s * 0.048, 0.18, 0.071], [s * 0.023, 0.133, 0.114], 0.016, '#af7334', 0.011)
      b.ball(s * 0.011, 0.138, 0.116, 0.016, 0.008, 0.008, '#f4c373')
      b.ball(s * 0.033, 0.229, 0.073, 0.006, 0.017, 0.008, brass)
      b.line([s * 0.005, 0.242, 0.104], [s * 0.02, 0.243, 0.099], '#775023')
      b.path(
        [
          [s * 0.033, 0.191, 0.095],
          [s * 0.008, 0.165, 0.107],
          [-s * 0.026, 0.149, 0.102],
        ],
        '#a46635',
      )
    }
    b.line([-0.009, 0.219, 0.101], [0.009, 0.219, 0.101], '#a8623b')
  })
}

function cloister(b, s, light, roof, lantern, timber) {
  b.at(s * 1.014, 0, -0.121, 0, 1, () => {
    timber(b, 0.647, 0.28, 0.334, 3, light, tea, true)
    b.part('wall', () => {
      b.box(0, 0, -0.123, 0.646, 0.301, 0.03, '#d8b17a')
      b.box(0, 0, -0.1, 0.644, 0.075, 0.037, '#9f4d31', false)
      for (let j = -1; j <= 1; j++) {
        const x = 0.209 * j
        b.box(x, 0.092, -0.101, 0.14, 0.151, 0.015, tea, false)
        b.box(x, 0.106, -0.088, 0.121, 0.124, 0.006, tone(light, '#b79c68', '#f8cc73'), false)
        for (let i = -1; i <= 1; i++) b.box(x + 0.03 * i, 0.106, -0.081, 0.008, 0.124, 0.004, tea, false)
      }
    })
    roof(b, 0.333, 0.805, 0.472, 0.167, 0.68, tile)
    // Small end pavilion closes each gallery, in front of the tiled walk.
    b.at(0.173 * s, 0, 0.108, 0, 0.68, () => {
      timber(b, 0.435, 0.394, 0.574, 2, light, cinnabar, true)
      b.part('finish', () => {
        b.beam([0, 0.298, 0], [0, 0.568, 0], 0.01, tea)
        if (s < 0) {
          b.beam([0, 0.147, 0], [0, 0.392, 0], 0.129, '#596452', 0.087, 12)
          b.beam([0, 0.146, 0], [0, 0.173, 0], 0.139, brass, 0.131, 12)
          b.ball(0, 0.376, 0, 0.085, 0.056, 0.083, '#646542')
        } else {
          b.box(0, 0.019, 0, 0.26, 0.097, 0.193, tea)
          b.beam([0, 0.25, -0.078], [0, 0.25, 0.066], 0.143, cinnabar, 0.143, 16)
          b.beam([0, 0.25, 0.066], [0, 0.25, 0.077], 0.133, '#e2bb80', 0.133, 16)
        }
      })
      roof(b, 0.574, 0.682, 0.632, 0.289, 0, '#496565')
      b.ball(0, 0.875, 0, 0.028, 0.047, 0.028, brass)
      lantern(b, 0.183 * s, 0.508, 0.195, 0.49)
    })
  })
}

function pineRocks(b, x, z, k) {
  b.at(x, 0, z, x * 2, k, () =>
    b.part('finish', () => {
      for (let j = -1; j <= 1; j++)
        b.ball(
          0.075 * j,
          0.036,
          0.035 * Math.cos(j * 3),
          0.092,
          0.063 + 0.034 * Math.sin(j * 8),
          0.078,
          j === 0 ? '#80856c' : '#646f5a',
          0.31,
        )
      oldPine(b, true)
    }),
  )
}

export function lingyin(b, light, roof, lantern, timber, rail) {
  const h = 0.112
  terrace(b, h, 5)
  standOnPlinth(b)
  b.at(0, h, 0, 0, 1, () => {
    for (const s of sides) {
      cloister(b, s, light, roof, lantern, timber)
      b.at(0.563 * s, 0, 0.244, 0, 0.984, () => sutra(b))
      b.at(0.999 * s, 0, 0.292, 0, 0.917, () => rail(b, 0.659, 0, 0, 5))
    }
    b.part('base', () => {
      b.box(0, 0, -0.036, 1.353, 0.051, 0.578, stone, false)
      b.box(0, 0.046, -0.036, 1.385, 0.021, 0.599, cream, '#9a8e76')
      for (let i = 0; i < 3; i++)
        b.box(0, 0.022 * i, 0.329 - i * 0.031, 0.547, 0.023, 0.042, '#d6c7a8', '#988970')
    })
    b.at(0, 0.067, -0.048, 0, 1, () => {
      timber(b, 1.207, 0.451, 0.59, 5, light, cinnabar, true)
      screens(b, light)
      bracketCourse(b, 1.207, 0.451, 0.589, 5)
      for (const s of sides) {
        lantern(b, s * 0.46, 0.467, 0.277, 0.682)
        b.at(s * 0.584, 0, 0, (s * Math.PI) / 2, 1, () => timber(b, 0.315, 0.03, 0.469, 2, light, tea))
      }
      roof(b, 0.592, 1.641, 0.798, 0.248, 0.64, tile)
      // The clerestory rises from inside the lower roof. The continuous
      // sill seats the upper posts and replaces a doorway onto the tiles.
      b.part('wall', () => {
        b.box(0, 0.636, 0, 1.06, 0.248, 0.352, tea, false)
        for (const s of sides)
          b.at(0, 0.676, 0.18 * s, s > 0 ? 0 : Math.PI, 1, () => {
            b.box(0, 0, 0, 1.104, 0.047, 0.052, cinnabar, false)
            for (let j = -2; j <= 2; j++) {
              const x = j * 0.211
              b.box(x, 0.049, 0.007, 0.167, 0.103, 0.012, tone(light, '#bd8a52', '#f4bb60'), false)
              for (let k = -2; k <= 2; k++)
                b.box(x + k * 0.03, 0.048, 0.017, 0.007, 0.108, 0.011, beam, false)
              for (const z of [0.069, 0.133]) b.line([x - 0.086, z, 0.024], [x + 0.086, z, 0.024], tea)
            }
            for (let j = 0; j <= 5; j++)
              b.beam(
                [0.211 * (j - 2.5), 0.014, 0.024],
                [0.211 * (j - 2.5), 0.201, 0.024],
                0.021,
                cinnabar,
                0.019,
                7,
              )
          })
      })
      bracketCourse(b, 1.068, 0.345, 0.958, 5)
      roof(b, 0.958, 1.474, 0.677, 0.334, 0.599, '#3d5357')
      b.part('finish', () => {
        for (const s of sides)
          for (const v of sides) {
            const x = 0.811 * s,
              z = 0.401 * v
            b.beam([x, 0.65, z], [x, 0.562, z], 0.003, tea, 0.003, 4)
            b.beam([x, 0.562, z], [x, 0.53, z], 0.009, '#aa7e42', 0.024, 8)
            b.beam([x, 0.53, z], [x, 0.501, z], 0.004, brass, 0.003, 5)
          }
      })
      b.part('beam', () => {
        b.box(0, 0.407, 0.257, 0.236, 0.134, 0.041, brass, false)
        b.box(0, 0.415, 0.278, 0.218, 0.118, 0.011, '#21433b', false)
        // Lotus motif, with a double frame in aged gold.
        for (let j = -2; j <= 2; j++) {
          const x = 0.03 * j
          b.tri([0, 0.44, 0.285], [x - 0.013, 0.472, 0.285], [x, 0.512 - Math.abs(x) * 0.523, 0.285], brass)
          b.tri(
            [0, 0.44, 0.285],
            [x + 0.013, 0.472, 0.285],
            [x, 0.512 - Math.abs(x) * 0.523, 0.285],
            '#d9b36b',
          )
        }
        b.line([-0.073, 0.438, 0.286], [0.073, 0.438, 0.286], brass)
      })
    })
    b.at(0, 0.067, 0.171, 0, 0.833, () => censer(b))
    pineRocks(b, -1.387, 0.132, 0.599)
    pineRocks(b, 1.353, -0.159, 0.724)
  })
}

// The hillside cloister ascends in short flights. A low wall with a
// round opening separates the cypresses from the open bell pavilion.
function moonWall(b, w, h) {
  b.part('wall', () => {
    const ochre = '#d8a657',
      radius = 0.128
    for (const s of sides) {
      const span = w / 2 - radius
      b.box(s * (radius + span / 2), 0, 0, span, h, 0.048, ochre, false)
      b.box(s * (radius + span / 2), 0, 0, span, 0.04, 0.05, stone, false)
      b.box(s * radius, 0, 0, 0.017, 0.123, 0.054, cream, false)
    }
    const pt = (i, d, z) => [Math.cos((i * Math.PI) / 16) * d, 0.117 + Math.sin((i * Math.PI) / 16) * d, z]
    for (let i = 0; i < 16; i++) {
      for (const s of sides) {
        const a = pt(i, radius, s * 0.024),
          c = pt(i + 1, radius, s * 0.024)
        b.quad(a, c, [c[0], h, c[2]], [a[0], h, a[2]], ochre)
        b.quad(
          pt(i, radius - 0.008, s * 0.025),
          pt(i + 1, radius - 0.008, s * 0.025),
          pt(i + 1, radius + 0.013, s * 0.025),
          pt(i, radius + 0.013, s * 0.025),
          cream,
        )
      }
      b.quad(
        pt(i, radius, -0.024),
        pt(i + 1, radius, -0.024),
        pt(i + 1, radius, 0.024),
        pt(i, radius, 0.024),
        stone,
      )
    }
    b.box(0, h, 0, w + 0.03, 0.018, 0.094, tile, false)
    b.beam([-w / 2, h + 0.022, 0], [w / 2, h + 0.022, 0], 0.018, tile)
  })
}
export function jiming(b, light, roof, lantern, timber, rail) {
  terrace(b, 0.146, 6)
  standOnPlinth(b)
  b.at(0, 0.146, 0, 0, 1, () => {
    b.part('base', () => {
      for (let j = 0; j < 2; j++) {
        const z = -0.092 - 0.027 * j
        b.box(0.058, 0.086 * j, z, 1.224 - 0.053 * j, 0.09, 0.654 - 0.05 * j, '#948877', false)
        b.box(0.058, 0.086 * j + 0.067, z, 1.249 - 0.053 * j, 0.022, 0.675 - 0.05 * j, cream, false)
      }
      for (let i = 0; i < 6; i++) {
        const z = 0.35 - 0.031 * i
        b.box(0, 0.029 * i, z, 0.407, 0.03, 0.037, '#d2c2a3', '#837866')
        for (const s of sides) b.box(s * 0.22, 0, z, 0.028, 0.036 + 0.029 * i, 0.034, stone, false)
      }
    })
    b.at(0.05, 0.175, -0.127, 0, 1, () => {
      timber(b, 1.011, 0.435, 0.491, 5, light, '#a54429')
      bracketCourse(b, 1.011, 0.435, 0.491, 5)
      roof(b, 0.493, 1.37, 0.763, 0.315, 0.609, '#56645b')
      for (const s of sides) {
        lantern(b, s * 0.286, 0.364, 0.261, 0.612)
        b.at(s * 0.362, 0, 0, 0, 1, () => rail(b, 0.244, 0, 0.275, 3, stone))
        b.box(0.486 * s, 0.038, 0, 0.04, 0.347, 0.374, '#d19b4d', false)
      }
    })
    // Smaller stages grow out of the high, rocky end of the terrace.
    b.at(-0.982, 0, -0.124, 0, 1, () => {
      b.part('base', () => {
        b.box(0, 0, 0, 0.57, 0.235, 0.536, '#b18453')
        b.box(0, 0.215, 0, 0.609, 0.028, 0.556, cream)
      })
      let y = 0.243
      for (let j = 0; j < 3; j++) {
        const w = 0.419 - 0.057 * j,
          h = 0.319 - j * 0.055
        b.at(0, y, 0, 0, 1, () => {
          timber(b, w, w, h, 3, light, '#903824', j === 0)
          if (j === 0) {
            b.beam([0, 0.096, 0], [0, 0.256, 0], 0.108, '#80653b', 0.073, 12)
            b.beam([0, 0.249, 0], [0, h, 0], 0.022, tea)
          }
          roof(b, h, w + 0.26, w + 0.217, 0.219, j === 2 ? 0 : 0.24, '#45585b')
        })
        y += h + 0.113
      }
      b.part('finish', () => {
        b.beam([0, y + 0.068, 0], [0, y + 0.306, 0], 0.042, tea, 0.004, 8)
        for (let j = 0; j < 5; j++)
          b.beam(
            [0, y + 0.106 + 0.025 * j, 0],
            [0, y + 0.12 + 0.025 * j, 0],
            0.058 - 0.007 * j,
            brass,
            0.038 - 0.006 * j,
            10,
          )
        b.ball(0, y + 0.275, 0, 0.024, 0.033, 0.024, brass)
      })
    })
    b.at(0.975, 0, 0.154, 0, 1, () => moonWall(b, 0.863, 0.284))
    b.at(1.103, 0, -0.187, 0, 0.635, () => {
      timber(b, 0.806, 0.411, 0.418, 3, light, tea, true)
      roof(b, 0.421, 1.023, 0.628, 0.195, 0.662, tile)
    })
    b.at(-0.918, 0, 0.25, 0, 1, () => rail(b, 0.716, 0, 0, 6))
    b.at(-0.452, 0, 0.258, 0, 0.738, () => sutra(b))
    pineRocks(b, 1.246, -0.046, 0.807)
    pineRocks(b, -1.294, 0.195, 0.473)
    pineRocks(b, 0.661, 0.249, 0.586)
  })
}

// The low triple portal frames an open stone court. Its stepped skyline
// leaves the main green roof and both lateral pavilions in view.
export function chaotian(b, light, roof, lantern, timber, rail) {
  terrace(b, 0.129, 5)
  standOnPlinth(b)
  b.at(0, 0.129, 0, 0, 1, () => {
    b.at(0, 0, -0.138, 0, 1, () => {
      const height = 0.731
      timber(b, 1.409, 0.33, height, 7, light)
      bracketCourse(b, 1.409, 0.33, height, 7)
      roof(b, height + 0.001, 1.822, 0.655, 0.423, 0.67, '#37756c')
      for (const s of sides) lantern(b, s * 0.547, height - 0.145, 0.2, 0.61)
    })
    for (const s of sides) {
      b.at(s * 1.041, 0, -0.117, 0, 0.77, () => {
        timber(b, 0.73, 0.39, 0.393, 3, light, cinnabar)
        roof(b, 0.393, 0.924, 0.618, 0.203, 0.56, '#48796e')
      })
      b.at(s * 0.979, 0, 0.265, 0, 1, () => rail(b, 0.743, 0, 0, 6))
      for (const j of [0, 1]) {
        const x = s * (0.204 + 0.312 * j)
        b.part('post', () => {
          b.box(x, 0, 0.241, 0.092, 0.056, 0.108, stone)
          b.box(x, 0.056, 0.241, 0.068, 0.035, 0.084, cream, false)
          b.beam([x, 0.081, 0.241], [x, j ? 0.38 : 0.479, 0.241], 0.029, '#a64b32', 0.023, 8)
        })
      }
    }
    for (const i of [-1, 0, 1]) {
      const w = i ? 0.312 : 0.408,
        h = i ? 0.295 : 0.382
      b.at(i * 0.36, 0, 0.241, 0, 1, () => {
        b.box(0, h - 0.068, 0, w, 0.07, 0.047, jade, false)
        b.box(0, h - 0.054, 0.029, w, 0.022, 0.009, brass, false)
        b.box(0, h + 0.006, 0, w + 0.061, 0.018, 0.085, tea, false)
        for (const s of sides) b.box(s * w * 0.37, h - 0.019, 0, 0.049, 0.022, 0.087, cinnabar, false)
        roof(b, h + 0.023, w + 0.112, 0.188, 0.089, 0.71, tile)
      })
    }
  })
}

// Delineate the nine reserved cells around the porcelain pagoda. The
// central stair and sight line remain open in both directions.
export function porcelainCourt(b, light, roof, lantern, rail) {
  const h = 0.068
  b.part('base', () => {
    b.box(0, 0, 0, 2.85, 0.053, 2.659, '#9d9986', false, 12)
    b.box(0, 0.046, 0, 2.89, h - 0.046, 2.69, '#c8c1a8', '#978f7d', 12)
    for (let k = -5; k <= 5; k++) {
      b.line([k * 0.237, h + 0.002, -1.34], [k * 0.237, h + 0.002, 1.34], '#aca28a')
      b.line([-1.431, h + 0.002, k * 0.23], [1.431, h + 0.002, k * 0.23], '#aca28a')
    }
    for (const s of sides) {
      for (let k = 0; k < 3; k++)
        b.box(0, k * 0.022, s * (1.461 - k * 0.046), 0.682, 0.023, 0.052, cream, '#958775')
      for (const side of sides) b.at(0.859 * side, h, s * 1.302, 0, 1, () => rail(b, 0.993, 0, 0, 8))
    }
    b.beam([0, h, 0], [0, h + 0.029, 0], 0.923, stone, 0.923, 8)
    b.beam([0, h + 0.029, 0], [0, h + 0.051, 0], 0.88, cream, 0.86, 8)
  })
  for (const s of sides) {
    b.at(1.165 * s, h, 0, Math.PI / 2, 1, () => {
      for (const j of [-1, 1]) {
        b.box(0, 0.216, j * 0.154, 2.04, 0.042, 0.028, jade, false)
        b.box(0, 0, j * 0.154, 2.04, 0.021, 0.035, stone, false)
        for (let i = -4; i <= 4; i++) {
          const u = i * 0.244
          b.beam([u, 0, j * 0.154], [u, 0.238, j * 0.154], 0.019, cinnabar, 0.014, 6)
          if (i % 2 && j === s) lantern(b, u, 0.213, -j * 0.114, 0.47, 0.263)
        }
      }
      roof(b, 0.261, 2.295, 0.485, 0.162, 0.811, '#466f61')
    })
    for (const j of sides) {
      b.at(s * 0.718, h, j * 0.966, 0, 0.536, () => sutra(b))
      b.at(s * 0.459, h, j * 1.19, 0, 0.665, () => {
        b.box(0, 0, 0, 0.123, 0.353, 0.115, stone, false)
        b.box(0, 0.32, 0, 0.178, 0.037, 0.17, cream, false)
        b.box(0, 0.357, 0, 0.119, 0.127, 0.116, tone(light, '#a68a54', '#ffd976'))
        b.beam([0, 0.487, 0], [0, 0.598, 0], 0.143, tile, 0.02, 4)
      })
    }
  }
}
