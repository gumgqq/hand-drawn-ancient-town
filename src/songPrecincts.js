import { lakeStone } from './garden.js'
import { bamboo } from './groves.js'
import { TAU, tone } from './ink.js'
import { standOnPlinth } from './lotFit.js'
import { bracketCourse } from './sanctuaries.js'

const sides = [-1, 1],
  vermilion = '#a13d27',
  red = '#8e3021',
  wood = '#663424',
  teal = '#366960',
  slate = '#4c6469',
  gold = '#c79b55',
  limestone = '#d9c9ac'

// A continuous sill seats the upper windows inside the lower roof.
function highWindows(b, width, depth, h, bays, light) {
  b.part('window', () => {
    const w = width / bays
    b.box(0, -0.102, 0, width, h + 0.104, depth, wood, false)
    for (const s of sides)
      b.at(0, 0, s * depth * 0.5, s === 1 ? 0 : Math.PI, 1, () => {
        b.box(0, 0.019, 0, width + 0.041, 0.035, 0.052, vermilion, false)
        for (let i = 0; i < bays; i++) {
          const x = (i - (bays - 1) * 0.5) * w
          b.box(x, 0.054, 0.006, w * 0.804, h - 0.115, 0.014, tone(light, '#c6935b', '#f7bd65'), false)
          for (let j = -2; j <= 2; j++)
            b.box(x + j * w * 0.147, 0.052, 0.018, 0.008, h - 0.113, 0.009, wood, false)
          b.line([x - w * 0.4, h * 0.47, 0.024], [x + w * 0.4, h * 0.47, 0.024], wood)
        }
        for (let i = 0; i <= bays; i++)
          b.box(i * w - width * 0.5, 0, 0.006, 0.033, h, 0.047, vermilion, false)
      })
  })
  bracketCourse(b, width, depth, h, bays, teal)
}

// The wicket and the back of the leaf are recessed into a dark reveal.
// Only the four outer doorways are closed. The centre is open to the street.
function door(b, x, z, h, w) {
  b.part('window', () => {
    b.box(x, 0, z, w, h, 0.021, '#48251f', false)
    for (const side of sides) {
      const u = x + side * w * 0.227
      b.box(u, 0.018, z + 0.012, w * 0.438, h - 0.052, 0.018, red, false)
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 6; j++) {
          const y = 0.07 + (j * (h - 0.154)) / 5
          b.ball(u + w * (i - 1) * 0.139, y, z + 0.023, 0.0083, 0.0083, 0.005, gold)
        }
      b.box(x + side * (w / 2 + 0.002), 0, z + 0.01, 0.027, h + 0.008, 0.044, wood)
      const v = x + side * 0.037
      b.ball(v, h * 0.478, z + 0.024, 0.019, 0.02, 0.009, '#b78748')
      b.ball(v, h * 0.462, z + 0.035, 0.012, 0.015, 0.005, wood)
    }
    b.box(x, h - 0.014, z + 0.013, w + 0.078, 0.043, 0.058, wood)
    b.box(x, h + 0.025, z + 0.028, w + 0.091, 0.018, 0.053, '#c38b52', false)
  })
}

export function xuandeGate(b, light, roof, lantern, timber, rail) {
  b.part('base', () => {
    for (const s of sides) {
      b.box(0.865 * s, 0, 0, 1.25, 0.733, 0.696, '#b7583e', true, 6)
      b.box(0.865 * s, 0, 0, 1.262, 0.084, 0.736, '#a39781', false, 6)
      b.box(0.865 * s, 0.077, 0, 1.266, 0.032, 0.748, '#d0b993', false, 6)
      b.box(0.246 * s, 0, 0, 0.039, 0.616, 0.79, wood)
      for (const f of sides) {
        // Carry the paving from the apron to the four copper-studded doors.
        const lip = f > 0 ? 0.523 : 0.48
        b.box(0.866 * s, 0, ((lip + 0.34) * f) / 2, 1.25, 0.009, lip - 0.34, '#c5b398', false, 8)
        const z = 0.349 * f
        for (let j = 0; j < 4; j++) {
          const u = s * (0.324 + j * 0.368)
          b.line([u - 0.04, 0.143, z], [u + 0.038, 0.143, z], '#aa513c')
        }
      }
    }
    for (let i = 0; i < 8; i++)
      b.box(0, 0, 0.023 + (i - 3.5) * 0.126, 0.478, 0.018, 0.126, i % 2 ? '#c4b290' : '#c9b795', false)
    b.box(0, 0.618, 0, 2.983, 0.168, 0.744, '#b45339', false, 12)
    b.box(0, 0.59, 0, 0.604, 0.066, 0.791, wood)
    b.box(0, 0.756, 0, 2.987, 0.059, 0.795, '#a39070', false, 12)
    b.box(0, 0.81, 0, 3, 0.046, 0.832, limestone, true, 12)
  })
  for (const f of sides)
    b.at(0, 0, 0, f > 0 ? 0 : Math.PI, 1, () => {
      for (const s of sides) {
        door(b, 0.579 * s, 0.356, 0.493, 0.324)
        door(b, 1.125 * s, 0.356, 0.468, 0.308)
        b.box(0.306 * s, 0, 0.351, 0.05, 0.592, 0.057, wood)
        b.box(0.306 * s, 0.045, 0.361, 0.069, 0.074, 0.066, '#ab9678', false)
        b.at(0.794 * s, 0.856, 0.366, 0, 1, () => rail(b, 1.344, 0, 0, 9))
        lantern(b, 0.368 * s, 0.714, 0.417, 0.719)
        lantern(b, 1.319 * s, 1.209, 0.287, 0.71)
      }
      rail(b, 0.244, 0.856, 0.366, 2)
      b.box(0, 0.664, 0.385, 0.328, 0.101, 0.038, '#ba8b4d', false)
      b.box(0, 0.675, 0.41, 0.307, 0.081, 0.017, '#284944', false)
      for (let j = -1; j <= 1; j++) {
        const x = j * 0.073
        b.quad([x - 0.024, 0.715, 0.42], [x, 0.737, 0.42], [x + 0.024, 0.715, 0.42], [x, 0.692, 0.42], gold)
      }
    })
  standOnPlinth(b)
  // The watch gallery is open on either side of the central pavilion.
  b.at(0, 0.856, 0, 0, 1, () => {
    timber(b, 2.121, 0.468, 0.471, 9, light)
    bracketCourse(b, 2.121, 0.468, 0.471, 9, teal)
    for (const side of sides) {
      b.at(side * 1.276, 0, 0, 0, 1, () => {
        timber(b, 0.361, 0.438, 0.352, 2, light, vermilion, true)
        roof(b, 0.356, 0.569, 0.713, 0.165, 0.51, slate)
      })
      for (const f of sides) lantern(b, side * 0.71, 0.372, 0.324 * f, 0.843)
    }
    roof(b, 0.471, 2.585, 0.928, 0.285, 0.697, '#b77c32')
    b.at(0, 0.661, 0, 0, 1, () => {
      highWindows(b, 1.849, 0.379, 0.282, 7, light)
      roof(b, 0.282, 2.39, 0.843, 0.346, 0.618, '#d79b40')
    })
  })
}

// A water garden flanks the hall. The lower path bends round the rocks
// and crosses the pond on short stone slabs with a shallow camber.
function pond(b) {
  const shore = (j, h, k) => {
    const a = (TAU * j) / 40,
      t = k * (0.95 + 0.066 * Math.sin(3 * a) + 0.106 * Math.cos(5 * a))
    return [0.881 + 0.479 * t * Math.sin(a), h, 0.117 + 0.269 * t * Math.cos(a)]
  }
  b.part('base', () => {
    b.finish(4, () => {
      for (let j = 0; j < 40; j++) {
        b.tri(
          [0.881, 0.072, 0.118],
          shore(j, 0.072, 1),
          shore(j + 1, 0.072, 1),
          j % 3 ? '#608f80' : '#669889',
        )
        if (j % 3 === 2) b.line(shore(j, 0.074, 0.78), shore(j + 1, 0.074, 0.763), '#acceab')
      }
    })
    for (let j = 0; j < 40; j++)
      b.quad(
        shore(j, 0.072, 1),
        shore(j + 1, 0.072, 1),
        shore(j + 1, 0.092, 1.11),
        shore(j, 0.092, 1.11),
        j % 2 ? '#a49e82' : '#bbb490',
      )
  })
  b.part('finish', () => {
    for (let i = 0; i < 8; i++) {
      const x = 0.868 + 0.295 * Math.sin(i * 2.4),
        z = 0.157 + 0.121 * Math.cos(i * 2.4)
      b.ball(x, 0.08, z, 0.057, 0.009, 0.043, i % 2 ? '#758245' : '#516b37')
      if (i % 3 === 0) {
        b.beam([x, 0.08, z], [x, 0.125, z], 0.004, '#718544')
        for (let j = 0; j < 5; j++) {
          const a = (j * TAU) / 5
          b.ball(x + 0.013 * Math.sin(a), 0.126, z + 0.013 * Math.cos(a), 0.013, 0.018, 0.011, '#eeb8a0')
        }
      }
    }
  })
  const walk = (j) => [
    0.703 + 0.136 * Math.sin(j * 0.164),
    0.102 + 0.055 * Math.sin((Math.PI * j) / 10),
    -0.092 + 0.048 * j,
  ]
  for (let j = 0; j < 11; j++) {
    const [x, y, z] = walk(j)
    b.box(x, y, z, 0.151, 0.027, 0.052, limestone)
    for (const s of sides) {
      if (j % 2 === 0) b.box(x + 0.068 * s, 0.07, z, 0.017, y + 0.025, 0.018, '#ae966e', false)
      if (j) {
        const [u, v, w] = walk(j - 1)
        b.beam([u + 0.068 * s, v + 0.079, w], [x + 0.068 * s, y + 0.079, z], 0.008, limestone, 0.008, 5)
      }
    }
  }
}

export function deshouGarden(b, light, roof, lantern, timber, rail) {
  b.part('base', () => {
    b.box(0, 0, 0, 2.976, 0.056, 0.943, '#998c71', true, 12)
    b.box(0, 0.046, 0, 2.995, 0.024, 0.967, '#a1a071', false, 12)
    b.box(-0.445, 0.066, -0.06, 1.807, 0.078, 0.641, '#afa083')
    b.box(-0.445, 0.133, -0.06, 1.828, 0.032, 0.654, limestone)
    for (let j = 0; j < 5; j++)
      b.box(-0.094, 0.068 + 0.019 * j, 0.445 - 0.04 * j, 0.404, 0.02, 0.042, limestone)
    b.box(0.789, 0.068, -0.288, 0.978, 0.051, 0.204, limestone)
  })
  pond(b)
  standOnPlinth(b)
  b.at(-0.094, 0.165, -0.105, 0, 1, () => {
    timber(b, 1.156, 0.465, 0.529, 5, light)
    bracketCourse(b, 1.156, 0.465, 0.529, 5)
    roof(b, 0.531, 1.542, 0.812, 0.307, 0.57, teal)
    // Tall ventilating screens below a second blue-green roof.
    b.at(0, 0.7, 0, 0, 1, () => {
      highWindows(b, 0.927, 0.302, 0.286, 5, light)
      roof(b, 0.286, 1.338, 0.68, 0.32, 0.53, '#3c615a')
    })
    for (const side of sides) {
      b.at(0.399 * side, 0, 0.339, 0, 1, () => rail(b, 0.332, 0, 0, 3))
      lantern(b, 0.391 * side, 0.408, 0.301, 0.704)
    }
  })
  // The gallery turns forward to a projecting, open waterside pavilion.
  for (const [x, z, w, y] of [
    [-0.924, -0.212, 0.608, 0.165],
    [0.87, -0.289, 1.063, 0.119],
  ]) {
    b.at(x, y, z, 0, 1, () => {
      timber(b, w, 0.185, 0.288, 5, light, vermilion, true)
      roof(b, 0.294, w + 0.142, 0.385, 0.152, 0.76, slate)
    })
  }
  b.at(-1.115, 0.165, 0.099, 0, 1, () => {
    b.box(0, -0.078, 0, 0.558, 0.078, 0.503, limestone)
    timber(b, 0.441, 0.417, 0.395, 3, light, vermilion, true)
    roof(b, 0.397, 0.696, 0.677, 0.335, 0, teal)
    b.beam([0, 0.711, 0], [0, 0.818, 0], 0.029, gold, 0.009, 8)
    b.ball(0, 0.808, 0, 0.025, 0.032, 0.025, gold)
    for (const s of sides) {
      b.at(0.222 * s, 0, 0, Math.PI / 2, 1, () => rail(b, 0.405, 0, 0, 3))
      lantern(b, 0.162 * s, 0.333, 0.222, 0.5)
    }
  })
  b.at(1.275, 0.069, -0.068, -0.39, 0.659, () => bamboo(b, 2))
  b.at(1.203, 0.07, 0.072, 0.12, 0.64, () => lakeStone(b))
  b.at(1.372, 0.07, 0.17, -0.56, 0.341, () => lakeStone(b))
  b.at(-0.764, 0.068, 0.319, 0.5, 0.39, () => lakeStone(b))
  lantern(b, 0.814, 0.361, -0.145, 0.542)
}
