import { TAU, tone } from './ink.js'
import { windowFrame } from './finishes.js'
import { oval } from './ornament.js'
import { lute } from './crafts.js'
import { resident } from './guests.js'

const walnut = '#693c2b',
  red = '#a33629',
  gilt = '#dfa953',
  jade = '#366c68',
  linen = '#f6dfb2'
const sides = [-1, 1],
  PI = Math.PI

// A raised, open stage, set back to leave the apron and spectators on the lot.
function platform(b) {
  b.part('base', () => {
    b.box(0, 0.004, -0.12, 0.914, 0.047, 0.642, '#b4aa92')
    b.box(0, 0.051, -0.12, 0.882, 0.091, 0.603, walnut)
    b.box(0, 0.142, -0.12, 0.924, 0.025, 0.646, '#b77440')
    for (let i = -6; i <= 6; i++) {
      const x = i * 0.072
      b.box(x, 0.056, 0.184, 0.022, 0.083, 0.017, red, false)
      b.line([x, 0.168, -0.44], [x, 0.168, 0.198], '#885433')
      if (i < 6) {
        const mid = x + 0.036
        b.path(
          [
            [x + 0.009, 0.098, 0.186],
            [mid, 0.123, 0.186],
            [x + 0.063, 0.098, 0.186],
            [mid, 0.071, 0.186],
            [x + 0.009, 0.098, 0.186],
          ],
          gilt,
        )
      }
    }
    for (const y of [0.058, 0.134, 0.154]) b.box(0, y, 0.193, 0.909, 0.008, 0.015, gilt, false)
    for (let i = 0; i < 3; i++) {
      b.box(-0.375, 0.003 + i * 0.049, 0.29 - i * 0.039, 0.144, 0.051, 0.064, '#c6b695')
      b.box(-0.375, 0.048 + i * 0.049, 0.29 - i * 0.039, 0.156, 0.008, 0.072, '#dbccaa', false)
    }
  })
}

// Painted landscape roundel on a silk screen, with gilt fretwork on either side.
function screen(b, v) {
  const z = -0.337
  b.box(0, 0.166, z - 0.02, 0.8, 0.449, 0.039, walnut)
  b.part('window', () => {
    b.box(0, 0.19, z, 0.744, 0.389, 0.011, ['#2e5451', '#683f37', '#334b58'][v])
    const rim = (j, r, d) => [r * Math.cos((j * TAU) / 48), 0.395 + r * Math.sin((j * TAU) / 48), z + d]
    for (let i = 0; i < 48; i++) {
      b.tri([0, 0.395, z + 0.009], rim(i, 0.164, 0.009), rim(i + 1, 0.164, 0.009), '#f5d39a')
      b.quad(rim(i, 0.165, 0.01), rim(i, 0.173, 0.01), rim(i + 1, 0.173, 0.01), rim(i + 1, 0.165, 0.01), gilt)
    }
    oval(b, 0.064, 0.478, z + 0.011, 0.027, 0.027, 0.003, '#b7482a', 12)
    for (let j = 0; j < 3; j++) {
      const point = (i, base) => {
        const x = (i - 11) * 0.014,
          t = Math.sqrt(0.162 ** 2 - x * x)
        const y = base
          ? -t
          : Math.min(
              t,
              (0.059 * Math.cos(i * 0.53 + j) + 0.018 * Math.sin(i * 2.55) - 0.015 * j) * (1 - j * 0.14),
            )
        return [x, 0.395 + y, z + 0.012 + j * 0.001]
      }
      for (let i = 0; i < 22; i++)
        b.quad(point(i, true), point(i), point(i + 1), point(i + 1, true), ['#a7ae8e', '#769485', '#3f6a65'][j])
    }
    for (const s of sides) {
      for (let j = 0; j < 7; j++) {
        const x = (0.196 + j * 0.026) * s
        b.box(x, 0.193, z + 0.009, 0.008, 0.39, 0.009, '#bf8052', false)
      }
      for (let j = 0; j <= 7; j++)
        b.box(s * 0.274, 0.195 + j * 0.054, z + 0.013, 0.161, 0.006, 0.012, gilt, false)
    }
  })
}

// Backstage faces the camera when looking across the south bank.
function backstage(b, night) {
  b.at(0, 0, -0.378, PI, 1, () => {
    b.part('beam', () => {
      for (const y of [0.182, 0.311, 0.567, 0.61]) b.box(0, y, 0, 0.827, 0.023, 0.043, red)
      b.box(0, 0.594, 0.021, 0.81, 0.011, 0.01, gilt, false)
    })
    b.part('window', () => {
      for (let j = -2; j <= 2; j++) {
        const x = j * 0.15
        b.finish(2, () => b.box(x, 0.334, 0.003, 0.137, 0.231, 0.014, tone(night, '#e5be83', '#ffca69')))
        windowFrame(b, x, 0.334, 0.0, 0.15, 0.231, false, night)
        b.box(x, 0.215, 0.01, 0.131, 0.076, 0.015, jade, false)
        b.path(
          [
            [x - 0.05, 0.251, 0.02],
            [x, 0.281, 0.02],
            [x + 0.05, 0.251, 0.02],
            [x, 0.223, 0.02],
            [x - 0.05, 0.251, 0.02],
          ],
          gilt,
        )
      }
      for (const s of sides) b.lamp(s * 0.222, 0.46, 0.03, 0.18)
    })
  })
}

function drapery(b, h, fabric) {
  b.part('finish', () => {
    for (const s of sides) {
      // Gather the curtain into a tasselled knot at the waist of each post.
      const point = (i, t) => {
        const k = Math.abs(t - 0.41) / (t < 0.41 ? 0.41 : 0.59)
        return [
          (0.329 - 0.047 * k + (i / 14 - 0.5) * (0.032 + 0.131 * k)) * s,
          0.171 + t * (h - 0.242),
          0.106 + 0.014 * Math.cos(i * PI) + 0.034 * Math.sin(t * PI),
        ]
      }
      for (let n = 0; n < 10; n++)
        for (let i = 0; i < 14; i++) {
          const p = (a, d) => point(i + a, (n + d) / 10)
          b.quad(p(0, 0), p(0, 1), p(1, 1), p(1, 0), i === 0 || n === 0 ? gilt : fabric, i % 2 ? 0.84 : 1.09)
        }
      const [, y] = point(7, 0.41)
      oval(b, 0.33 * s, y, 0.149, 0.03, 0.019, 0.021, gilt)
      b.beam([0.325 * s, y, 0.157], [0.296 * s, y - 0.085, 0.163], 0.003, gilt, 0.004)
      b.beam([0.296 * s, y - 0.085, 0.163], [0.295 * s, y - 0.129, 0.166], 0.008, '#f0bd66', 0.013, 8)
    }
    for (let panel = -1; panel <= 1; panel++) {
      const p = (i, bottom) => [
        (panel - 0.5 + i / 16) * 0.247,
        h - 0.088 - (bottom ? 0.021 + 0.04 * Math.sin((PI * i) / 16) : 0),
        0.16 + 0.009 * (i % 2),
      ]
      for (let i = 0; i < 16; i++) {
        b.quad(p(i), p(i, true), p(i + 1, true), p(i + 1), fabric, i % 2 ? 0.85 : 1.09)
        b.line(p(i, true), p(i + 1, true), gilt)
        if (i % 3 === 1) {
          const [x, y, z] = p(i, true)
          b.beam([x, y, z], [x, y - 0.016, z], 0.0025, gilt, 0.003)
        }
      }
    }
  })
}

function troupe(b, v) {
  const roles = ['musician', 'lady', 'teller']
  for (let j = -1; j <= 1; j++) {
    b.occupants(() =>
      b.at(j * 0.184, 0.168, j ? -0.105 : 0.027, -PI / 2 - j * 0.31, 1, () => {
        resident(b, j + 4, roles[j + 1], [jade, ['#c73f39', '#dd863b', '#a8354f'][v], '#99612f'][j + 1], true)
        if (j === -1) return b.at(0, 0, 0, 0, 0.001, () => lute(b))
        if (j === 1) {
          // Open, ribbed fan resting against the performer's hand.
          const p = (i) => [0.079, 0.137 + 0.072 * Math.cos(i * 0.131), 0.047 + 0.072 * Math.sin(i * 0.131)]
          for (let i = -8; i < 8; i++) {
            b.tri([0.076, 0.135, 0.047], p(i), p(i + 1), i % 2 ? linen : '#e8bb75')
            b.line([0.077, 0.134, 0.047], p(i), walnut)
          }
          return
        }
        for (const s of sides) {
          b.beam([0.002, 0.233, s * 0.018], [-0.008, 0.27, s * 0.04], 0.003, gilt)
          oval(b, -0.008, 0.27, s * 0.04, 0.009, 0.012, 0.011, red, 6)
          b.line([-0.008, 0.27, s * 0.04], [0, 0.215, s * 0.05], gilt)
          b.ball(0, 0.215, s * 0.05, 0.005, 0.01, 0.005, linen)
          const hem = (i, side) => [
            0.072 + 0.017 * Math.sin(i * 0.66) + side * 0.012,
            0.146 - i * 0.011,
            (0.047 + i * 0.006 + side * 0.012) * s,
          ]
          for (let i = 0; i < 10; i++) {
            b.quad(hem(i, -1), hem(i, 1), hem(i + 1, 1), hem(i + 1, -1), i === 9 ? gilt : linen)
            b.line(hem(i, 1), hem(i + 1, 1), '#d29965')
          }
        }
      }),
    )
  }
}

function audience(b, busy) {
  const seats = [
    [-0.21, 0.36, 'woman', '#a4513d'],
    [-0.095, 0.315, 'youngster', '#d29237'],
    [0.153, 0.377, 'elder', '#55757b'],
    [0.321, 0.323, 'woman', '#7c667c'],
    [0.046, 0.434, 'neighbour', '#597457'],
    [-0.338, 0.42, 'scholar', '#6a8893'],
  ]
  for (const [i, [x, z, job, c]] of seats.entries()) {
    if (i >= 3 && !busy) break
    const gaze = Math.atan2(z, x * -1)
    b.occupants(() =>
      b.at(x, 0.006, z, gaze + (i % 2 ? 0.12 : -0.14), 1, () =>
        resident(b, i + 5, job, c, i === 2, i % 2 ? -0.13 : 0.11),
      ),
    )
  }
}

export function theatre(b, v, busy, night, roof, lantern, corbel) {
  const h = 0.703,
    fabric = ['#a3272e', '#366e65', '#882a3c'][v]
  platform(b)
  screen(b, v)
  backstage(b, night)
  for (const s of sides) {
    for (const z of [-0.355, 0.118]) {
      const x = s * 0.394
      b.part('post', () => {
        b.beam([x, 0.164, z], [x, h, z], 0.029, red, 0.025, 12)
        for (const y of [0.17, 0.198, h - 0.108, h - 0.063])
          b.beam([x, y, z], [x, y + 0.012, z], 0.033, gilt, 0.033, 12)
      })
      corbel(b, x, h, z, true)
    }
    b.box(0.39 * s, h - 0.088, -0.118, 0.052, 0.086, 0.507, walnut)
    b.box(0.394 * s, 0.266, -0.144, 0.021, 0.021, 0.356, red)
    for (let j = 0; j < 6; j++)
      b.box(0.394 * s, 0.167, -0.303 + j * 0.056, 0.016, 0.102, 0.016, '#a85633', false)
    lantern(b, s * 0.417, h - 0.07, 0.197, 0.78, 0.65)
  }
  b.part('beam', () => {
    b.box(0, h - 0.092, 0.117, 0.85, 0.082, 0.072, red)
    b.box(0, h - 0.066, 0.154, 0.79, 0.035, 0.009, jade, false)
    for (const y of [h - 0.083, h - 0.031]) b.box(0, y, 0.16, 0.826, 0.007, 0.009, gilt, false)
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.068
      b.path(
        [
          [x - 0.025, h - 0.045, 0.161],
          [x, h - 0.061, 0.161],
          [x + 0.025, h - 0.045, 0.161],
          [x, h - 0.033, 0.161],
          [x - 0.025, h - 0.045, 0.161],
        ],
        gilt,
      )
    }
    for (let i = -7; i <= 7; i++) b.box(i * 0.06, h - 0.029, -0.121, 0.026, 0.025, 0.691, walnut, false)
  })
  b.at(0, 0, -0.117, 0, 1, () => roof(b, h, 1.023, 0.755, 0.231, 0.55, '#475f69'))
  drapery(b, h, fabric)
  troupe(b, v)
  audience(b, busy)
}
