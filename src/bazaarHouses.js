// The open shopfront is a little stage for the trade. Keep the deep end
// shuttered and the front bay clear for the stove, drying rack or counter.
import { TAU, tone } from './ink.js'
import { roof, rail, lantern } from './craft.js'
import { paperShade } from './ornament.js'

const timber = '#844631',
  walnut = '#613827',
  bamboo = '#bb8850',
  red = '#a54230',
  brass = '#d4a458',
  teal = '#3f706b',
  plaster = '#e1cda7',
  ink = '#584233',
  stone = '#b9ac93',
  ceramic = '#d7e0cc',
  bronze = '#587564',
  sides = [-1, 1]

export function paving(b, plank) {
  b.part('base', () => {
    b.box(0, 0, 0, 0.882, 0.034, 0.823, plank ? walnut : '#958775', ink, 4)
    b.box(0, 0.034, 0, 0.91, 0.022, 0.854, plank ? '#b78552' : stone, ink, 4)
    for (let i = -3; i <= 3; i++) {
      const z = 0.111 * i
      b.line([-0.445, 0.057, z], [0.445, 0.057, z], plank ? '#8c633e' : '#958976')
      if (!plank)
        for (const x of [-0.28, 0, 0.28]) {
          const u = x + 0.058 * (i % 2 === 0 ? 1 : -1)
          b.line([u, 0.057, z], [u, 0.057, z + 0.093], '#958976')
        }
    }
    b.box(0, 0, 0.454, 0.287, 0.028, 0.068, stone, '#8d7964')
  })
}

function screen(b, w, night) {
  const paper = tone(night, '#ad8054', '#ffda90')
  b.part('window', () => {
    b.box(0, 0.1, 0, w + 0.029, 0.244, 0.022, walnut, false)
    b.finish(2, () => b.box(0, 0.112, 0, w, 0.218, 0.03, paper, false))
    for (const s of sides) {
      const z = 0.016 * s
      for (let i = -2; i < 3; i++) {
        const x = w * 0.17 * i
        b.line([x, 0.113, z], [x, 0.332, z], ink)
      }
      for (const h of [0.152, 0.292]) b.line([-w / 2, h, z], [w / 2, h, z], ink)
    }
    b.box(0, 0.084, 0, w + 0.047, 0.02, 0.057, timber, false)
  })
}

export function room(b, night, w, d, color) {
  b.part('beam', () => {
    b.box(0, 0.433, 0, w + 0.054, 0.011, d + 0.064, walnut, false)
    for (const s of sides) {
      b.box(0, 0.423, s * (d / 2 + 0.031), w + 0.082, 0.019, 0.036, teal, false)
      b.line([-w / 2, 0.431, s * (d / 2 + 0.05)], [w / 2, 0.431, s * (d / 2 + 0.05)], brass)
    }
  })
  b.part('wall', () => {
    b.box(0, 0, -d / 2, w, 0.42, 0.019, plaster, false)
    for (const s of sides) {
      b.box((s * w) / 2, 0, 0, 0.02, 0.42, d, plaster, false)
      b.box((s * w) / 2, 0, 0, 0.027, 0.079, d, color, false)
    }
  })
  for (const s of sides) {
    for (const z of [-d / 2, d / 2]) {
      const x = (s * w) / 2
      b.part('post', () => {
        b.box(x, 0, z, 0.04, 0.445, 0.04, color)
        b.box(x, 0, z, 0.056, 0.04, 0.057, '#908372', false)
      })
      b.part('beam', () => {
        b.box(x, 0.364, z, 0.06, 0.045, 0.066, walnut, false)
        b.box(x, 0.4, z, 0.112, 0.023, 0.087, teal, false)
        b.beam([x, 0.292, z], [x - s * 0.104, 0.405, z], 0.013, color, 0.016, 4)
      })
    }
    b.at(s * (w / 2 + 0.012), 0, 0, (s * Math.PI) / 2, 1, () => screen(b, d * 0.52, night))
    b.box(0, 0.399, (s * d) / 2, w + 0.082, 0.046, 0.054, walnut, false)
    b.box((s * w) / 2, 0.4, 0, 0.057, 0.04, d + 0.091, color, false)
  }
  for (let i = -1; i <= 1; i++) b.at(i * w * 0.301, 0, -d / 2, 0, 1, () => screen(b, 0.216 * w, night))
  b.lamp(0, 0.242, -d / 2 + 0.051, 0.27)
}

// Furnish a deep one-storey bay or set a railing and a second bay on
// projecting joists. The two levels rise on separate construction beats.
export function house(b, night, tiles, loft = false, shade = false) {
  b.at(0, 0.056, -0.121, 0, 1, () => room(b, night, 0.739, 0.433, loft ? red : timber))
  if (loft) {
    b.part('beam', () => {
      for (let j = -2; j <= 2; j++) b.box(j * 0.19, 0.454, -0.046, 0.034, 0.053, 0.692, walnut, false)
      b.box(0, 0.502, -0.046, 0.878, 0.042, 0.692, timber)
    })
    b.at(0, 0.544, -0.103, 0, 0.889, () => room(b, night, 0.729, 0.458, red))
    b.box(0, 0.507, 0.301, 0.871, 0.026, 0.016, teal, false)
    b.line([-0.429, 0.514, 0.311], [0.429, 0.514, 0.311], brass)
    rail(b, 0.831, 0.274, 0.544)
    for (const s of sides) {
      b.at(s * 0.4, 0, 0.087, Math.PI / 2, 1, () => rail(b, 0.37, 0, 0.544))
      if (!shade || s > 0) lantern(b, s * 0.265, 0.903, 0.13, 0.619)
    }
  }
  const y = loft ? 0.938 : 0.5
  const fixed = b.fixedTile
  b.fixedTile = true
  b.at(0, 0, -0.1, 0, 1, () => roof(b, y, 0.909, 0.685, loft ? 0.215 : 0.191, shade ? 0.27 : 0.582, tiles))
  b.fixedTile = fixed
}

// Five pennants sewn to one sloping shop awning.
function curtain(b, color) {
  b.part('finish', () => {
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.143
      const p = (u, h, z) => [x + u, h, z]
      const edge = (s) => p(s * 0.071, 0.405, 0.241)
      b.quad(p(-0.071, 0.461, 0.13), p(0.071, 0.461, 0.13), edge(1), edge(-1), color, j % 2 ? 0.97 : 1.06)
      b.quad(edge(-1), edge(1), p(0.069, 0.335, 0.246), p(-0.068, 0.335, 0.246), color)
      b.line(p(-0.067, 0.342, 0.248), p(0.067, 0.342, 0.248), plaster)
      b.path(
        [
          p(-0.022, 0.374, 0.248),
          p(0, 0.39, 0.248),
          p(0.022, 0.374, 0.248),
          p(0, 0.357, 0.248),
          p(-0.022, 0.374, 0.248),
        ],
        '#e6be76',
      )
    }
    b.beam([-0.374, 0.403, 0.235], [0.374, 0.403, 0.235], 0.011, bamboo)
  })
}

// Turn a ceramic or bronze vessel from its profile without interior caps.
export function vessel(b, profile, n = 12) {
  const at = (j, i) => {
    const a = (TAU * i) / n,
      [y, r] = profile[j]
    return [r * Math.sin(a), y, r * Math.cos(a)]
  }
  for (let j = 1; j < profile.length; j++) {
    const [, , color] = profile[j]
    for (let i = 0; i < n; i++) {
      const l = at(j - 1, i),
        r = at(j - 1, i + 1),
        p = at(j, i),
        q = at(j, i + 1)
      if (profile[j][1] === 0) b.tri(l, r, p, color)
      else b.quad(l, r, q, p, color, 0.98 + 0.025 * Math.sin(i * 4))
    }
  }
}
export function table(b, w, d, h) {
  for (const s of sides) {
    b.box(s * w * 0.386, 0, 0, 0.026, h - 0.018, d * 0.843, timber, false)
    b.box(s * w * 0.386, 0, 0, 0.045, 0.018, d * 0.924, walnut, false)
  }
  b.box(0, h * 0.394, 0, w * 0.868, 0.017, 0.02, walnut, false)
  b.box(0, h - 0.021, 0, w, 0.021, d, '#b67543')
}

function bowl(b) {
  vessel(b, [
    [0, 0.018],
    [0.009, 0.023, teal],
    [0.039, 0.046, ceramic],
    [0.043, 0.047, teal],
    [0.042, 0.042, ceramic],
    [0.037, 0.039, plaster],
    [0.037, 0, '#b06937'],
  ])
  for (let i = 0; i < 3; i++) {
    b.path(
      Array.from({ length: 6 }, (_, j) => [
        (i - 1) * 0.012 + 0.004 * Math.sin(j * 2),
        0.039,
        (j - 2.5) * 0.009,
      ]),
      '#efd39a',
    )
    b.tri([-0.01, 0.041, -0.012], [i * 0.009, 0.053, 0.013], [0.007, 0.041, -0.01], '#739459')
  }
  for (const z of [0.013, 0.019])
    b.beam([-0.054, 0.046, z - 0.015], [0.075, 0.046, z + 0.021], 0.0023, walnut, 0.003, 4)
}

function stove(b, night) {
  const clay = '#8c5842'
  b.box(0, 0, 0, 0.184, 0.173, 0.167, clay)
  for (let j = 1; j < 4; j++) b.line([-0.092, j * 0.041, 0.084], [0.092, j * 0.041, 0.084], timber)
  b.box(0, 0.022, 0.087, 0.093, 0.078, 0.009, '#492c2a', false)
  b.finish(2, () => b.box(0, 0.029, 0.093, 0.076, 0.037, 0.005, tone(night, '#d26e34', '#ff9636'), false))
  b.at(0, 0.17, 0, 0, 1, () =>
    vessel(b, [
      [0, 0.07],
      [0.054, 0.096, '#443f37'],
      [0.063, 0.092, '#735543'],
      [0.063, 0.081, '#938472'],
      [0.059, 0, '#be854d'],
    ]),
  )
  for (const s of sides)
    b.path(
      [
        [s * 0.083, 0.209, 0],
        [s * 0.117, 0.234, 0],
        [s * 0.112, 0.25, 0],
        [s * 0.088, 0.24, 0],
      ],
      ink,
    )
  b.beam([-0.03, 0.23, -0.02], [0.063, 0.355, -0.074], 0.006, bamboo, 0.009)
}

function noodleStand(b) {
  for (const s of sides) {
    for (const z of [-0.32, 0.105]) {
      b.beam([s * 0.356, 0.056, z], [s * 0.356, 0.472, z], 0.016, bamboo)
      b.beam([s * 0.356, 0.312, z], [s * 0.356, 0.539, -0.121], 0.011, bamboo)
    }
    b.box(0, 0.402, s * 0.213 - 0.107, 0.802, 0.038, 0.032, walnut)
  }
  b.part('roof', () => {
    // Bundles of split cane arch over the kitchen. Three dark bindings
    // describe the curve, even from the aerial view.
    const p = (i, j) => [i * 0.034, 0.402 + 0.144 * (1 - (j / 4) ** 2), -0.094 + j * 0.078]
    for (let i = -13; i < 13; i++)
      for (let j = -4; j < 4; j++) {
        b.quad(
          p(i, j),
          p(i + 1, j),
          p(i + 1, j + 1),
          p(i, j + 1),
          b.snow ? '#dddcd2' : '#ca984f',
          0.94 + 0.06 * Math.sin(i),
        )
        if (i % 11 === 0) b.beam(p(i, j), p(i, j + 1), 0.009, walnut, 0.009, 4)
        else b.line(p(i, j), p(i, j + 1), '#977141')
        if (i === -13 || i === 12) {
          const k = i === 12 ? 13 : -13
          b.beam(p(k, j), p(k, j + 1), 0.013, bamboo, 0.013, 4)
        }
      }
  })
}

function noodles(b, v, night) {
  if (v === 0) noodleStand(b)
  else house(b, night, v === 2 ? '#a25d43' : '#566366', v === 2)
  if (v === 2)
    b.at(0, 0.544, 0.067, 0, 0.78, () => {
      table(b, 0.487, 0.201, 0.149)
      for (const s of sides) b.at(0.102 * s, 0.149, 0, 0, 1, () => bowl(b))
    })
  b.box(-0.366, 0.41, 0.145, 0.128, 0.028, 0.087, walnut, false)
  lantern(b, -0.407, 0.409, 0.162, 0.57)
  curtain(b, [teal, '#a4402c', '#42506b'][v])
  b.part('finish', () => {
    b.at(-0.269, 0.056, 0.227, 0, v === 0 ? 1 : 0.924, () => stove(b, night))
    b.at(0.129, 0.056, 0.232, 0, 1, () => {
      table(b, 0.481, 0.154, 0.136)
      for (const s of sides) b.at(0.107 * s, 0.136, 0, s * 0.36, 1, () => bowl(b))
    })
    for (const s of sides) b.at(0.13 + s * 0.123, 0.056, 0.367, 0, 1, () => table(b, 0.126, 0.079, 0.073))
    // Long strands of dough drape over the stretching pole at the rear.
    for (const s of sides) b.box(s * 0.311, 0.056, -0.18, 0.02, 0.31, 0.027, timber, false)
    b.box(0, 0.354, -0.18, 0.675, 0.021, 0.023, bamboo, false)
    for (let i = -13; i <= 13; i++) {
      const x = i * 0.02
      if (i % 2 === 0)
        b.quad(
          [x - 0.009, 0.379, -0.174],
          [x + 0.009, 0.379, -0.174],
          [x + 0.006, 0.167, -0.155],
          [x - 0.009, 0.158, -0.155],
          '#eac288',
        )
      b.path(
        [
          [x, 0.15 + 0.026 * Math.cos(i), -0.155],
          [x, 0.379, -0.174],
          [x, 0.379, -0.192],
          [x, 0.193, -0.213],
        ],
        '#f7d399',
      )
    }
  })
}

function sunshade(b, x, z, y, r, hue, lean) {
  b.beam([x, 0.056, z], [x, y, z], 0.009, bamboo, 0.006, 6)
  b.beam([x, 0.056, z], [x, 0.104, z], 0.032, stone, 0.023, 7)
  for (let i = 0; i < 6; i++) {
    const a = (TAU * i) / 6
    b.line(
      [x, y - r * 0.676, z],
      [x + r * 0.719 * Math.sin(a), y - r * 0.231 + lean * 0.719 * Math.cos(a), z + r * 0.719 * Math.cos(a)],
      bamboo,
    )
  }
  paperShade(b, x, y, z, r, r * 0.39, hue, lean)
}

function umbrellaRail(b, x, z) {
  b.at(x, 0.056, z, 0, 1, () => {
    table(b, 0.377, 0.116, 0.076)
    for (const s of sides) b.box(s * 0.156, 0.071, -0.015, 0.02, 0.195, 0.02, timber, false)
    b.box(0, 0.255, -0.012, 0.365, 0.024, 0.02, bamboo, false)
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.062
      b.beam([x, 0.076, 0.007], [x, 0.29, 0.008], 0.006, walnut)
      const hue = ['#b34731', '#c78f41', teal, '#ddc99f', '#73414b'][i + 2]
      b.beam([x, 0.097, 0.009], [x, 0.211, 0.019], 0.007, hue, 0.028, 8)
      b.beam([x, 0.14, 0.013], [x, 0.15, 0.014], 0.018, brass)
      for (const s of sides) b.line([x, 0.102, 0.018], [x + 0.019 * s, 0.21, 0.041], '#e2b980')
    }
  })
}

function parasol(b, v, night) {
  if (!v) {
    b.part('post', () => {
      b.beam([0.199, 0.056, 0.244], [0.199, 0.246, 0.244], 0.012, bamboo)
      for (const z of [-0.212, 0.244]) b.beam([-0.337, 0.245, z], [0.292, 0.245, z], 0.014, bamboo)
      b.beam([-0.251, 0.245, -0.212], [-0.251, 0.245, 0.244], 0.014, bamboo)
    })
    b.part('roof', () => {
      sunshade(b, -0.251, -0.212, 0.465, 0.199, '#b43a30', -0.053)
      sunshade(b, 0.199, -0.212, 0.61, 0.249, '#d39c42', -0.04)
      sunshade(b, -0.251, 0.244, 0.381, 0.187, '#518c85', -0.068)
    })
    b.part('finish', () => umbrellaRail(b, 0.19, 0.321))
    lantern(b, -0.329, 0.236, 0.244, 0.612)
    b.part('lantern', () =>
      b.finish(2, () =>
        b.box(-0.329, 0.178, 0.279, 0.023, 0.032, 0.006, tone(night, plaster, '#ffe7aa'), false),
      ),
    )
  } else {
    house(b, night, v === 2 ? '#476979' : '#99533f', v === 2, true)
    b.box(0.366, 0.435, 0.133, 0.041, 0.028, 0.113, timber, false)
    lantern(b, 0.366, 0.43, 0.172, 0.59)
    b.part('finish', () => {
      if (v === 1) {
        sunshade(b, -0.239, 0.237, 0.37, 0.21, '#c94b36', -0.112)
        sunshade(b, 0.194, 0.247, 0.327, 0.171, '#cf9250', -0.087)
        umbrellaRail(b, 0, 0.018)
      } else {
        sunshade(b, 0.226, 0.27, 0.362, 0.203, '#47767a', -0.099)
        umbrellaRail(b, -0.224, 0.305)
        // Paper canopies on the upper terrace have a brace on the gallery post.
        b.beam([-0.234, 0.544, 0.108], [-0.234, 0.823, 0.239], 0.01, bamboo)
        paperShade(b, -0.234, 0.827, 0.239, 0.152, 0.066, red, -0.058)
      }
    })
  }
}

// A three-footed bronze incense vessel, with raised handles. The cover
// alternates small openwork bands and pierced petals around a brass knob.
function censer(b, night, lid) {
  for (let j = 0; j < 3; j++)
    b.at(0, 0, 0, (j * TAU) / 3, 1, () => {
      b.beam([0, 0.009, 0.086], [0, 0.083, 0.055], 0.014, bronze, 0.022, 6)
      b.ball(0, 0.013, 0.086, 0.024, 0.012, 0.019, '#6d6745')
    })
  vessel(
    b,
    [
      [0.059, 0.049],
      [0.076, 0.094, '#465448'],
      [0.116, 0.127, bronze],
      [0.153, 0.122, bronze],
      [0.165, 0.115, brass],
      [0.181, 0.101, bronze],
      [0.201, 0.105, '#46604c'],
      [0.207, 0.136, brass],
      [0.22, 0.138, bronze],
      [0.22, 0.118, brass],
      [0.2, 0.113, ink],
      [0.196, 0, '#ad9977'],
    ],
    16,
  )
  for (const s of sides) {
    const arm = [
      [0.11, 0.13],
      [0.16, 0.165],
      [0.179, 0.254],
      [0.147, 0.284],
      [0.11, 0.255],
    ]
    for (let i = 1; i < arm.length; i++) {
      const p = (k) => [arm[k][0] * s, arm[k][1], 0]
      b.beam(p(i - 1), p(i), 0.013, bronze, 0.012, 6)
    }
    b.ball(s * 0.11, 0.254, 0, 0.019, 0.017, 0.021, brass)
  }
  for (let j = 0; j < 10; j++)
    b.at(0, 0, 0, (TAU * j) / 10, 1, () => {
      b.path(
        [
          [-0.038, 0.144, 0.12],
          [0, 0.116, 0.129],
          [0.038, 0.144, 0.12],
        ],
        '#b2985d',
      )
      if (lid) {
        b.tri([-0.031, 0.22, 0.117], [0.031, 0.22, 0.117], [0, 0.3, 0.03], bronze)
        b.line([0, 0.222, 0.124], [0, 0.3, 0.033], brass)
      }
    })
  if (lid) {
    b.beam([0, 0.207, 0], [0, 0.296, 0], 0.11, '#51483a', 0.031, 10)
    b.ball(0, 0.303, 0, 0.041, 0.034, 0.041, brass)
  } else
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.034
      b.beam([x, 0.192, 0], [x * 1.34, 0.39, 0], 0.005, '#743b2c')
      b.finish(2, () => b.ball(x * 1.34, 0.392, 0, 0.007, 0.011, 0.007, tone(night, '#c14e2e', '#ff8a43')))
    }
}

function fragranceShelf(b, x, z) {
  b.at(x, 0.056, z, 0, 1, () => {
    table(b, 0.301, 0.15, 0.12)
    for (let i = -1; i <= 1; i++)
      b.at(i * 0.091, 0.12, 0, 0, 1, () => {
        vessel(
          b,
          [
            [0, 0.025],
            [0.052, 0.039, i === 0 ? ceramic : bronze],
            [0.073, 0.037, brass],
            [0.078, 0.039, timber],
            [0.079, 0, ink],
          ],
          8,
        )
        for (let j = -4; j <= 4; j++) {
          const v = (TAU * j) / 9
          b.line(
            [0, 0.076, 0],
            [Math.cos(v) * 0.039, 0.161 + Math.sin(j * 8) * 0.018, Math.sin(v) * 0.039],
            i === 0 ? '#b2673a' : '#af8c50',
          )
        }
      })
  })
}

function incense(b, v, night) {
  if (v === 0) {
    b.at(-0.071, 0, -0.059, 0, 0.819, () => house(b, night, '#705849'))
    b.part('finish', () => {
      fragranceShelf(b, -0.218, 0.257)
      b.at(0.159, 0.056, 0.245, 0, 0.833, () => censer(b, night, true))
    })
    b.box(0.36, 0.056, 0.132, 0.026, 0.606, 0.026, timber)
    b.box(0.355, 0.638, 0.211, 0.029, 0.031, 0.226, walnut)
    lantern(b, 0.357, 0.632, 0.304, 0.94)
  } else {
    if (v === 1) {
      b.at(0, 0, -0.053, 0, 0.899, () => house(b, night, '#527867'))
      for (const s of sides) {
        b.box(s * 0.39, 0.056, 0.197, 0.042, 0.184, 0.356, plaster)
        b.box(s * 0.39, 0.24, 0.197, 0.056, 0.029, 0.38, '#465653')
        for (const z of [0.033, 0.355]) {
          b.box(s * 0.39, 0.056, z, 0.054, 0.187, 0.036, walnut, false)
          b.box(s * 0.39, 0.268, z, 0.061, 0.014, 0.047, bronze, false)
        }
        for (let j = 0; j < 7; j++) {
          const z = 0.074 + j * 0.039
          b.box(s * 0.39, 0.148, z, 0.044, 0.064, 0.019, bronze, false)
        }
        lantern(b, s * 0.306, 0.386, 0.066, 0.586)
      }
      b.part('finish', () => {
        b.box(0, 0.056, 0.231, 0.326, 0.04, 0.302, stone)
        b.at(0, 0.096, 0.238, 0, 1.09, () => censer(b, night, false))
      })
    } else {
      b.at(0, 0.056, -0.098, 0, 1, () => room(b, night, 0.719, 0.408, red))
      b.at(0, 0, -0.085, 0, 1, () => {
        roof(b, 0.501, 0.905, 0.705, 0.203, 0.32, '#53756d')
        b.box(0, 0.57, 0, 0.519, 0.222, 0.397, timber)
        for (const s of sides) {
          b.at(0, 0.539, s * 0.199, 0, 0.636, () => screen(b, 0.559, night))
          lantern(b, s * 0.312, 0.467, 0.202, 0.671)
        }
        roof(b, 0.805, 0.779, 0.605, 0.241, 0, '#49736c')
        b.beam([0, 1.052, 0], [0, 1.191, 0], 0.048, brass, 0.007, 8)
        b.ball(0, 1.137, 0, 0.034, 0.042, 0.034, brass)
      })
      b.part('finish', () => {
        fragranceShelf(b, 0, 0.159)
        for (const s of sides) b.at(s * 0.26, 0.056, 0.28, 0, 0.884, () => censer(b, night, true))
      })
    }
  }
}

export function bazaarHouse(b, t, v, night) {
  if (t !== 'noodles' && t !== 'incense' && t !== 'parasol') return false
  paving(b, v === 0)
  if (t === 'noodles') noodles(b, v, night)
  else if (t === 'parasol') parasol(b, v, night)
  else incense(b, v, night)
  return true
}
