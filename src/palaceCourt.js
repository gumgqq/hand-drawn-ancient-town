import { tone } from './ink.js'
import { standOnPlinth } from './lotFit.js'
import { bracketCourse } from './sanctuaries.js'

const sides = [-1, 1]
const marble = '#e9ddc0',
  stone = '#b3a68d',
  brass = '#cfa458',
  vermilion = '#a03924',
  wood = '#653525'
const halls = {
  hanyuan: { bays: 7, width: 2.22, eave: 0.837, tiers: 1, rise: 0.414, tile: '#48626a', beam: '#814032' },
  fengtian: { bays: 9, width: 2.294, eave: 0.773, tiers: 2, rise: 0.376, tile: '#ce8031', beam: '#366c61' },
  taihe: { bays: 11, width: 2.366, eave: 0.792, tiers: 3, rise: 0.494, tile: '#e8a338', beam: '#245979' },
}

// The front row is part of the court. The slab meets the road at the
// parade's walking height after drawPlot's 0.009 offset and 0.979 scale.
const floor = (0.03 - 0.009) / 0.979
function forecourt(b, tang) {
  b.part('base', () => {
    b.box(0, -0.012, 0, 3.029, floor + 0.012, 3.042, tang ? '#bda888' : '#b5aa94', '#958974', 12)
    // Stagger joints in the flags and leave a continuous central apron.
    for (const s of sides) {
      for (let j = 0; j < 6; j++) {
        const z = 0.426 + j * 0.18,
          y = floor + 0.002
        b.line([s * 0.33, y, z], [s * 1.49, y, z], '#988c78')
        for (let i = 0; i < 4; i++) {
          const x = s * (0.412 + i * 0.294 + 0.137 * (j % 2))
          b.line([x, y, z], [x, y, z + 0.18], '#a3967e')
        }
      }
      b.line([s * 0.33, floor + 0.002, 0.42], [s * 0.33, floor + 0.002, 1.514], '#85765e')
    }
    for (const z of [1.164, 1.34, 1.516])
      b.line([-0.33, floor + 0.002, z], [0.33, floor + 0.002, z], '#9d9078')
  })
  standOnPlinth(b)
}

// The carved middle slab rises between two flights. A winding relief
// follows the incline rather than floating above the stair nosings.
function stair(b, front, rise, count) {
  const run = 1.156 - front,
    pitch = run / count,
    half = 0.446
  const slab = (x, t, h = 0) => [x, floor + rise * t + h, 1.156 - run * t]
  b.part('base', () => {
    for (let i = 0; i < count; i++) {
      const z = 1.156 - pitch * (i + 0.5)
      b.box(
        0,
        floor,
        z,
        half * 2,
        (rise * (i + 1)) / count,
        pitch + 0.001,
        i % 2 ? marble : '#d7c8aa',
        '#a0937f',
      )
    }
    const top = rise / count + 0.006
    b.quad(slab(-0.12, 0, top), slab(0.12, 0, top), slab(0.12, 1, top), slab(-0.12, 1, top), '#d2bd94')
    for (const s of sides) {
      const x = s * 0.12
      b.quad(slab(x, 0), slab(x, 0, top), slab(x, 1, top), slab(x, 1), stone)
      for (const u of [x, s * half]) {
        b.beam(slab(u, 0, top), slab(u, 1, top), 0.017, marble, 0.017, 4)
      }
      for (let j = 0; j <= 4; j++) {
        const p = slab(s * half, j / 4, top)
        b.box(...p, 0.033, 0.126, 0.033, marble, false)
        b.ball(...slab(s * half, j / 4, top + 0.135), 0.022, 0.026, 0.022, marble)
      }
      b.beam(slab(s * half, 0, top + 0.094), slab(s * half, 1, top + 0.094), 0.014, marble, 0.014, 4)
    }
    b.quad(slab(-0.12, 0), slab(0.12, 0), slab(0.12, 0, top), slab(-0.12, 0, top), stone)
    b.quad(slab(-0.12, 1), slab(0.12, 1), slab(0.12, 1, top), slab(-0.12, 1, top), stone)
    // A carved dragon turns between paired scrolls of cloud.
    const relief = (x, t) => slab(x, t, top + 0.008)
    const curl = (t) => relief(0.056 * Math.sin(5 * Math.PI * t), t)
    for (let j = 1; j < 20; j++)
      b.beam(curl(j / 25), curl((j + 1) / 25), 0.003 + 0.0011 * j, marble, 0.004 + 0.0011 * j, 4)
    b.ball(...relief(0, 0.814), 0.033, 0.027, 0.029, marble)
    b.ball(...relief(0, 0.929), 0.024, 0.024, 0.024, marble)
    for (const s of sides) {
      b.beam(relief(0.014 * s, 0.806), relief(0.048 * s, 0.861), 0.013, marble, 0.003, 4)
      b.beam(relief(0.016 * s, 0.644), relief(0.068 * s, 0.604), 0.011, marble, 0.006, 4)
      b.beam(relief(0.068 * s, 0.604), relief(0.087 * s, 0.66), 0.007, marble, 0.004, 4)
      for (const t of [0.121, 0.352, 0.726, 0.913]) {
        b.path(
          [
            relief(s * 0.056, t - 0.029),
            relief(s * 0.087, t - 0.039),
            relief(s * 0.097, t + 0.009),
            relief(s * 0.067, t + 0.026),
            relief(s * 0.076, t),
          ],
          '#988063',
        )
      }
    }
  })
}

function platform(b, hall, rail) {
  const { rise, tiers } = hall
  const tang = tiers === 1
  let front
  for (let j = 0; j < tiers; j++) {
    const w = 2.963 - j * 0.139,
      d = 1.866 - j * 0.156
    const y = floor + (j * rise) / tiers,
      cap = floor + ((j + 1) * rise) / tiers
    front = -0.504 + d / 2
    b.part('base', () => {
      // Stop the earthwork under the coping. A coincident face here
      // would flash across the entire terrace while orbiting the hall.
      b.box(0, y, -0.504, w, cap - y - 0.039, d, tang ? '#b79570' : '#bbaf98', false)
      b.box(0, y + 0.013, -0.504, w + 0.018, 0.025, d + 0.023, tang ? '#b28966' : '#d0c3aa', false)
      b.box(0, cap - 0.062, -0.504, w + 0.027, 0.024, d + 0.028, tang ? '#8d6748' : '#a6947a', false)
      b.box(0, cap - 0.038, -0.504, w + 0.044, 0.038, d + 0.049, marble, '#948673')
      if (tang)
        for (const s of sides)
          for (let k = 1; k < 4; k++) {
            const h = y + k * 0.088
            b.line([s * 0.45, h, front + 0.002], [s * 1.465, h, front + 0.002], '#9e7b5d')
          }
      for (const s of sides) {
        const start = 0.461,
          end = tang ? 0.909 : w / 2 - 0.014
        b.at((s * (start + end)) / 2, cap, front, 0, 1, () =>
          rail(b, end - start, 0, 0, Math.ceil((end - start) / 0.131), marble),
        )
        b.at(s * (w / 2 - 0.01), cap, -0.504, Math.PI / 2, 1, () => rail(b, d - 0.043, 0, 0, 10, marble))
      }
      if (j === tiers - 1) rail(b, w - 0.038, cap, -0.504 - d / 2, 18, marble)
    })
  }
  stair(b, front + 0.0245, rise, tiers === 3 ? 15 : 12)
}

// The front of the hall is set back from the outer row of posts. Three
// lacquered doorways face the ramp. Return the columns around the gables.
function audienceHall(b, hall, light, roof, lantern, timber) {
  const { width: w, eave: h, bays, tile, beam, tiers } = hall
  const tang = tiers === 1,
    qing = tiers === 3
  const d = 1.042,
    pitch = w / bays
  timber(b, w, d, h, bays, light)
  bracketCourse(b, w, d, h, bays, beam)
  b.part('window', () => {
    for (let i = -1; i <= 1; i++) {
      const x = i * pitch
      const z = d * 0.36 + 0.025
      for (const s of sides) {
        const leaf = x + s * pitch * 0.202
        b.box(leaf, 0.003, z, pitch * 0.392, h * 0.737, 0.019, i ? '#953625' : '#882b1d', false)
        for (let j = 0; j < 5; j++)
          for (const u of sides) {
            const dx = leaf + u * pitch * 0.089
            b.ball(dx, 0.083 + j * h * 0.119, z + 0.01, 0.008, 0.008, 0.006, brass)
          }
      }
      b.line([x, 0.01, z + 0.011], [x, h * 0.736, z + 0.011], wood)
    }
    for (const s of sides) {
      for (let j = 2; j <= Math.floor(bays / 2); j++) {
        const x = pitch * j * s
        b.box(x, 0.03, 0.36 * d, pitch * 0.82, h * 0.134, 0.021, '#77291f', false)
        b.box(x, 0.047, 0.36 * d + 0.011, pitch * 0.682, h * 0.087, 0.009, '#a94a32', false)
      }
      b.box(s * w * 0.5, h - 0.119, 0, 0.063, 0.095, d, beam, false)
      for (let i = -1; i <= 1; i++) {
        const x = s * w * 0.5,
          z = i * d * 0.25
        b.beam([x, 0, z], [x, h - 0.082, z], 0.027, vermilion, 0.023, 8)
        b.beam([x, 0, z], [x, 0.056, z], 0.039, stone, 0.033, 8)
        b.box(x, h - 0.153, z, 0.091, 0.062, 0.105, wood, false)
        b.box(x + s * 0.027, h - 0.098, z, 0.109, 0.029, 0.174, brass, false)
      }
      for (let i = -1; i <= 1; i++) {
        const x = s * w * 0.48,
          z = i * 0.24
        b.box(x, 0.174, z, 0.018, h * 0.51, 0.184, tone(light, '#b89162', '#ffc979'), false)
        for (let k = -2; k <= 2; k++)
          b.line(
            [x + s * 0.011, 0.174, z + k * 0.035],
            [x + s * 0.011, h * 0.51 + 0.174, z + k * 0.035],
            wood,
          )
      }
    }
  })
  // A small gilded sun in a framed tablet below the central bracket.
  b.part('finish', () => {
    b.box(0, h - 0.269, 0.58, 0.321, 0.176, 0.023, brass, false)
    b.box(0, h - 0.258, 0.592, 0.296, 0.132, 0.012, tang ? '#753620' : '#154047', false)
    b.ball(0, h - 0.193, 0.602, 0.04, 0.04, 0.007, brass)
    for (const s of sides)
      b.path(
        [
          [s * 0.054, h - 0.201, 0.602],
          [s * 0.089, h - 0.18, 0.602],
          [s * 0.121, h - 0.19, 0.602],
        ],
        brass,
      )
  })
  for (const s of sides) {
    lantern(b, s * pitch * 1.86, h - 0.143, 0.623, 0.946)
    if (!tang) lantern(b, s * pitch * (bays / 2 - 0.91), h - 0.143, 0.619, 0.738)
  }
  roof(b, h, 2.966, 1.586, tang ? 0.581 : 0.419, tang ? 0.574 : 0.65, tile)
  if (tang) return

  // Transom windows, not doors, at the upper eaves. The frame emerges
  // from inside the lower hip roof and carries a second set of brackets.
  const upper = qing ? 0.619 : 0.535,
    upperW = w * 0.862,
    n = bays - 2
  b.at(0, h + 0.123, 0, 0, 1, () => {
    timber(b, upperW, 0.69, upper - 0.123, n, light, vermilion, true)
    bracketCourse(b, upperW, 0.69, upper - 0.123, n, beam)
    b.part('wall', () => {
      b.box(0, 0.02, 0, upperW * 0.992, upper - 0.175, 0.602, vermilion, false)
      for (const s of sides)
        for (let j = 0; j < n; j++) {
          const x = upperW * ((j + 0.5) / n - 0.5),
            z = 0.302 * s
          b.box(
            x,
            0.061,
            z,
            (upperW / n) * 0.738,
            upper - 0.324,
            0.018,
            tone(light, '#b68b59', '#f3c56f'),
            false,
          )
          for (let k = -1; k <= 1; k++)
            b.line([x + k * 0.047, 0.06, z + s * 0.012], [x + k * 0.047, upper - 0.263, z + s * 0.012], wood)
        }
    })
  })
  const lift = qing ? 0.488 : 0.42
  roof(b, h + upper, 2.612, 1.236, lift, 0.595, tile)
  // Small ridge figures sit on the curved hip of the upper roof.
  if (qing)
    b.part('finish', () => {
      for (const s of sides)
        for (const v of sides)
          for (let k = 1; k <= 8; k++) {
            const t = 1 - k * 0.068
            const x = s * 1.306 * (0.595 + 0.405 * t),
              z = v * 0.618 * t
            const y = h + upper + lift * ((1 - t) ** 1.7 + 0.32 * t * t) + 0.015
            b.beam([x, y - 0.016, z], [x, y + 0.043, z], 0.025, '#cc9034', 0.014, 5)
            b.ball(x + s * 0.012, y + 0.044, z + v * 0.009, 0.019, 0.018, 0.018, '#efbd54')
          }
    })
}

// The Tang side halls advance into the forecourt. The covered galleries
// carry the eye from the main colonnade to the smaller projecting roofs.
function tangPavilion(b, hall, light, roof, lantern, timber, rail) {
  const y = floor + hall.rise
  b.part('base', () => {
    b.box(0, floor, 0.523, 0.344, hall.rise - 0.022, 0.202, '#b58e69', false)
    b.box(0, y - 0.031, 0.531, 0.367, 0.031, 0.158, '#d6c6a3', false)
    b.box(0, floor, 0.911, 0.596, hall.rise - 0.054, 0.584, '#b18a67')
    b.box(0, floor, 0.911, 0.617, 0.073, 0.605, stone, false)
    b.box(0, y - 0.055, 0.911, 0.621, 0.055, 0.61, marble)
    rail(b, 0.554, y, 1.194, 5)
  })
  b.at(0, y, 0.364, Math.PI / 2, 0.647, () => {
    timber(b, 1.08, 0.416, 0.52, 4, light, vermilion, true)
    roof(b, 0.52, 1.398, 0.655, 0.212, 0.76, hall.tile)
  })
  b.at(0, y, 0.911, 0, 0.747, () => {
    timber(b, 0.645, 0.591, 0.522, 3, light)
    roof(b, 0.522, 0.97, 0.91, 0.304, 0.445, hall.tile)
    b.at(0, 0.617, 0, 0, 1, () => timber(b, 0.494, 0.455, 0.244, 3, light))
    roof(b, 0.864, 0.835, 0.796, 0.347, 0.418, hall.tile)
    for (const s of sides) lantern(b, s * 0.226, 0.41, 0.339, 0.531)
  })
}

// Ming cloud columns and Qing bronze incense burners share only their
// stone pedestals, leaving the centre of the square clear for the escort.
function courtOffering(b, qing) {
  b.part('base', () => {
    b.box(0, 0, 0, 0.318, 0.048, 0.318, stone, false)
    b.box(0, 0.048, 0, 0.275, 0.068, 0.275, '#cdbfa3')
    b.box(0, 0.116, 0, 0.305, 0.038, 0.305, marble, false)
  })
  b.part('finish', () => {
    let y = 0.154
    function ring(r, h, t, c) {
      b.beam([0, y, 0], [0, y + h, 0], r, c, t, 10)
      y += h
    }
    if (qing) {
      const bronze = '#486359',
        edge = '#728674'
      ring(0.12, 0.034, 0.09, edge)
      ring(0.09, 0.051, 0.062, bronze)
      ring(0.068, 0.092, 0.132, bronze)
      ring(0.137, 0.023, 0.136, edge)
      ring(0.105, 0.063, 0.107, bronze)
      ring(0.151, 0.012, 0.155, edge)
      ring(0.15, 0.043, 0.072, bronze)
      ring(0.074, 0.045, 0.031, bronze)
      ring(0.033, 0.033, 0.012, edge)
      b.ball(0, y, 0.022, 0.022, 0.021, 0.022, brass)
      for (const s of sides) {
        b.beam([s * 0.102, 0.306, 0], [s * 0.158, 0.419, 0], 0.014, bronze, 0.012, 5)
        b.beam([s * 0.158, 0.419, 0], [s * 0.114, 0.408, 0], 0.012, edge, 0.01, 5)
      }
    } else {
      ring(0.118, 0.057, 0.081, stone)
      ring(0.091, 0.062, 0.063, marble)
      ring(0.06, 0.474, 0.048, '#dbcbaa')
      ring(0.083, 0.035, 0.074, stone)
      ring(0.079, 0.023, 0.089, marble)
      b.ball(0, y + 0.039, 0, 0.055, 0.057, 0.055, '#d3b281')
      for (const s of sides) {
        b.beam([s * 0.032, y - 0.157, 0], [s * 0.142, y - 0.104, 0], 0.037, marble, 0.031, 6)
        b.ball(s * 0.129, y - 0.099, 0, 0.057, 0.037, 0.032, marble)
      }
      for (let i = 0; i < 16; i++) {
        const p = (k) => [0.057 * Math.sin(k * 0.79), 0.295 + k * 0.026, 0.057 * Math.cos(k * 0.79)]
        b.beam(p(i), p(i + 1), 0.013, '#b7a98a', 0.013, 4)
      }
    }
  })
}

export function palaceCourt(b, key, light, roof, lantern, timber, rail) {
  const hall = halls[key],
    tang = hall.tiers === 1
  forecourt(b, tang)
  platform(b, hall, rail)
  b.at(0, floor + hall.rise, -0.586, 0, 1, () => audienceHall(b, hall, light, roof, lantern, timber))
  for (const s of sides) {
    if (tang) b.at(s * 1.109, 0, 0, 0, 1, () => tangPavilion(b, hall, light, roof, lantern, timber, rail))
    else b.at(s * 1.101, floor, 0.847, 0, 1, () => courtOffering(b, hall.tiers === 3))
  }
}
