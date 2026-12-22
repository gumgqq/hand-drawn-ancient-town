// An open water pavilion and a taller, double-eaved lookout. The two
// frames use the same mortises, so the rails, screens and eaves meet.
import { lantern, roof } from './craft.js'
import { roofCrown } from './finishes.js'
import { tone } from './ink.js'

const wood = '#984932',
  walnut = '#633929',
  vermilion = '#a63f2b',
  blue = '#3c615d',
  bronze = '#bf9657',
  stone = '#afa18b'
const sides = [-1, 1]
const post = 0.269
const deck = 0.132

function platform(b, lookout) {
  b.part('base', () => {
    b.box(0, 0, 0, 0.735, 0.039, 0.735, '#978b77', false, 4)
    b.box(0, 0.039, 0, 0.712, 0.057, 0.712, stone, false, 4)
    b.box(0, 0.096, 0, 0.751, 0.036, 0.751, '#d0c2a7', '#8f7a5d', 4)
    for (let i = 0; i < 4; i++)
      b.at(0, 0, 0, (Math.PI / 2) * i, 1, () => {
        for (let j = -2; j <= 2; j++) {
          const x = j * 0.149
          b.line([x, 0.04, 0.357], [x, 0.095, 0.357], '#857864')
          b.line([x, deck + 0.001, 0.311], [x + 0.018, deck + 0.001, 0.374], '#998671')
        }
        b.line([-0.369, 0.101, 0.377], [0.369, 0.101, 0.377], '#c8b185')
        if (i === 0 || (i === 2 && lookout))
          for (let j = 0; j < 2; j++) {
            const z = 0.446 - 0.051 * j
            b.box(0, 0.044 * j, z, 0.316 - 0.02 * j, 0.044, 0.06, j ? '#c4b697' : stone, '#87765f')
            b.line([-0.132, 0.043 + j * 0.044, z + 0.031], [0.132, 0.043 + j * 0.044, z + 0.031], '#eddebd')
          }
      })
    b.box(0, deck, 0, 0.634, 0.009, 0.634, lookout ? '#b3a38e' : '#ad7954', false, 5)
    for (let i = -3; i <= 3; i++) {
      const u = 0.082 * i
      b.line([u, 0.142, -0.312], [u, 0.142, 0.312], lookout ? '#8d7d69' : '#805336')
      if (lookout && i % 2 === 0) b.line([-0.312, 0.142, u], [0.312, 0.142, u], '#8d7d69')
    }
  })
}

function bracket(b, h, timber) {
  b.part('post', () => {
    const x = -post
    b.beam([x, deck + 0.009, post], [x, deck + 0.057, post], 0.044, '#908570', 0.035, 8)
    b.beam([x, deck + 0.057, post], [x, h - 0.096, post], 0.029, timber, 0.023, 9)
    b.beam([x, deck + 0.057, post], [x, deck + 0.068, post], 0.031, walnut, 0.033, 8)
    b.beam([x, h - 0.136, post], [x, h - 0.124, post], 0.025, bronze, 0.026, 8)
  })
  b.part('beam', () => {
    b.box(-post, h - 0.119, post, 0.072, 0.037, 0.072, walnut, false)
    b.box(-post, h - 0.088, post, 0.119, 0.023, 0.104, timber, false)
    b.box(-post, h - 0.067, post, 0.095, 0.041, 0.144, blue, false)
    b.box(0, h - 0.081, post, post * 2, 0.061, 0.051, blue, false)
    b.box(0, h - 0.021, post, 0.68, 0.036, 0.081, walnut, false)
    for (const v of [h - 0.073, h - 0.03]) b.line([-post, v, 0.296], [post, v, 0.296], bronze)
    for (const s of sides) {
      const x = s * post
      b.tri([x, h - 0.201, post], [x, h - 0.074, post], [x * 0.51, h - 0.074, post], timber)
      b.path(
        [
          [x * 0.91, h - 0.157, 0.273],
          [s * 0.206, h - 0.119, 0.273],
          [s * 0.155, h - 0.079, 0.273],
        ],
        bronze,
      )
      b.box(x, h - 0.076, 0.328, 0.041, 0.035, 0.078, timber, false)
      b.box(x, h - 0.052, 0.334, 0.096, 0.029, 0.057, blue, false)
      b.box(x, h - 0.04, 0.373, 0.066, 0.009, 0.027, bronze, false)
      b.box(s * 0.207, h - 0.054, 0.346, 0.106, 0.017, 0.042, walnut, false)
      b.beam([x, h - 0.042, 0.338], [s * 0.343, h - 0.01, 0.39], 0.019, timber, 0.014, 4)
    }
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.076
      b.quad(
        [x - 0.025, h - 0.051, 0.296],
        [x, h - 0.064, 0.296],
        [x + 0.025, h - 0.051, 0.296],
        [x, h - 0.038, 0.296],
        j ? '#7d9881' : bronze,
      )
    }
  })
}

// Benches face the water. The rail reclines away from a sitter's back.
function seat(b, timber, lattice) {
  b.part('finish', () => {
    b.box(0, 0.204, 0.231, 0.502, 0.026, 0.103, wood, walnut)
    b.box(0, 0.311, 0.284, 0.524, 0.021, 0.032, timber, walnut)
    for (const s of sides) b.box(s * 0.181, 0.14, 0.233, 0.025, 0.066, 0.068, walnut, false)
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.096
      b.beam([x, 0.216, 0.265], [x, 0.315, 0.284], 0.012, timber, 0.009, 4)
      if (j !== 2 && lattice)
        b.path(
          [
            [x, 0.266, 0.275],
            [x + 0.048, 0.308, 0.284],
            [x + 0.096, 0.266, 0.275],
            [x + 0.048, 0.228, 0.265],
            [x, 0.266, 0.275],
          ],
          bronze,
        )
    }
  })
}

function blind(b, h) {
  b.part('finish', () => {
    b.box(0, h - 0.235, post, 0.406, 0.161, 0.013, '#c09353', walnut)
    for (let i = 0; i < 11; i++) {
      const y = h - 0.225 + 0.014 * i
      for (const z of [0.26, 0.278]) b.line([-0.202, y, z], [0.202, y, z], i % 2 ? '#976037' : '#eac381')
    }
    for (const s of sides) b.box(s * 0.128, h - 0.235, post, 0.008, 0.161, 0.018, walnut, false)
    b.beam([-0.216, h - 0.236, post], [0.216, h - 0.236, post], 0.018, '#996635', 0.018, 8)
  })
}

// The small lantern storey closes the gap between roofs and hides the
// point where the lower roof meets the centre post.
function upperTier(b, night) {
  b.part('wall', () => {
    b.box(0, 0.726, 0, 0.415, 0.208, 0.415, walnut, false)
    const glass = tone(night, '#a19275', '#ffdc90')
    for (let i = 0; i < 4; i++)
      b.at(0, 0, 0, (i * Math.PI) / 2, 1, () => {
        b.finish(2, () => b.box(0, 0.798, 0.206, 0.365, 0.083, 0.022, glass, false))
        for (let j = -3; j <= 3; j++) {
          const x = j * 0.05
          b.line([x, 0.796, 0.22], [x, 0.883, 0.22], walnut)
        }
        for (const s of sides) {
          b.box(s * 0.193, 0.755, 0.207, 0.031, 0.158, 0.038, vermilion, false)
          b.box(s * 0.193, 0.885, 0.218, 0.073, 0.032, 0.069, blue, false)
        }
        b.line([-0.18, 0.861, 0.22], [0.18, 0.861, 0.22], walnut)
        b.lamp(0, 0.831, 0.218, 0.22 * b.scale)
      })
    b.box(0, 0.777, 0, 0.461, 0.023, 0.461, blue, walnut)
    b.box(0, 0.912, 0, 0.515, 0.032, 0.515, wood, walnut)
  })
}

export function lakesidePavilion(b, lookout, night) {
  const v = b.look,
    h = lookout ? 0.68 : 0.627,
    timber = v === 1 ? wood : vermilion
  platform(b, lookout)
  for (let i = 0; i < 4; i++)
    b.at(0, 0, 0, (i * Math.PI) / 2, 1, () => {
      bracket(b, h, timber)
      if (i % 2 || (i === 2 && !lookout)) seat(b, timber, v !== 0)
      if (v === 1 && (i === 2 || (i % 2 && !lookout))) blind(b, h)
    })
  if (!v) lantern(b, 0, h - 0.019, 0, 0.846)
  else for (const s of sides) lantern(b, s * 0.186, h - 0.056, 0.364, 0.63)
  const lower = roof(b, h, 0.915, 0.915, lookout ? 0.199 : 0.337, 0, lookout ? '#486c66' : '#527e76')
  if (lookout) {
    upperTier(b, night)
    const upper = roof(b, 0.938, 0.697, 0.697, 0.231, 0, '#475d65')
    roofCrown(b, 0.938 + upper, 0.854)
  } else roofCrown(b, h + lower)
}
