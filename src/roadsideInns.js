// The inns share a stone sill and timber bays with the courier stations.
// The furniture is built separately, leaving the central path to the doors open.
import { lantern, rail, roof } from './craft.js'
import { TAU, tone } from './ink.js'
import { windowFrame } from './finishes.js'

const wood = '#87482c',
  dark = '#573526',
  red = '#a63725',
  gold = '#cf9251',
  flax = '#e5bd7b',
  teal = '#385c5b',
  pale = '#efdcb2',
  stone = '#bcae94',
  sides = [-1, 1]

function foundation(b) {
  b.part('base', () => {
    b.box(0, 0, -0.018, 0.927, 0.047, 0.852, '#988772', true, 4)
    b.box(0, 0.047, -0.018, 0.952, 0.021, 0.874, stone, true, 4)
    b.box(0, 0, 0.447, 0.286, 0.033, 0.07, stone, false, 2)
    b.box(0, 0.033, 0.434, 0.256, 0.024, 0.039, '#d2bb98', false, 2)
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.139
      b.line([x, 0.069, 0.417], [x, 0.069, 0.269], '#94836a')
      b.line([x, 0.047, 0.421], [x, 0.069, 0.421], '#8c8168')
    }
    for (const z of [0.268, 0.136]) b.line([-0.47, 0.069, z], [0.47, 0.069, z], '#a59078')
    for (const s of sides) {
      for (const z of [-0.31, -0.162, -0.014]) {
        b.line([s * 0.17, 0.069, z], [s * 0.472, 0.069, z], '#a7977e')
      }
    }
  })
}

function pier(b, x, z, h, c) {
  b.part('post', () => {
    b.box(x, 0, z, 0.056, 0.037, 0.056, stone, false)
    b.box(x, 0.037, z, 0.035, h - 0.037, 0.035, c, false)
    b.box(x, 0.037, z, 0.043, 0.018, 0.043, dark, false)
    b.box(x, h - 0.068, z, 0.041, 0.018, 0.041, gold, false)
  })
  b.part('beam', () => {
    b.box(x, h - 0.05, z, 0.068, 0.027, 0.067, dark, false)
    b.box(x, h - 0.029, z, 0.104, 0.026, 0.051, c, false)
  })
}

function room(b, w, d, h, night, c) {
  b.part('wall', () => b.box(0, 0, 0, w, h, d, pale, true, 3))
  for (let j = 0; j < 4; j++) {
    b.at(0, 0, 0, (j * Math.PI) / 2, 1, () => {
      const z = (j % 2 ? w : d) * 0.5,
        width = j % 2 ? d : w
      b.part('beam', () => {
        b.box(0, h - 0.048, z, width + 0.026, 0.044, 0.03, dark, false)
        b.box(0, h - 0.059, z, width + 0.018, 0.011, 0.033, gold, false)
        b.box(0, 0.027, z, width, 0.016, 0.024, wood, false)
      })
      const bays = j % 2 ? 2 : 3
      for (let k = 0; k < bays; k++) {
        const x = width * ((k + 0.5) / bays - 0.5),
          door = j === 0 && k === 1
        const y = door ? 0.004 : h * 0.261,
          high = h * (door ? 0.819 : 0.494),
          span = (width / bays) * 0.764
        b.part('post', () => b.box(x - width / (2 * bays), 0, z, 0.031, h, 0.031, c, false))
        b.part('window', () => {
          if (door) {
            b.box(x, y, z, span, high, 0.027, dark)
            b.line([x, y, z + 0.015], [x, y + high, z + 0.015], gold)
            for (const s of sides)
              for (const v of [0.07, 0.54]) {
                const a = x + s * 0.056 * span,
                  u = x + s * 0.394 * span
                const lo = y + high * v,
                  top = lo + high * 0.38
                b.path(
                  [
                    [a, lo, z + 0.015],
                    [u, lo, z + 0.015],
                    [u, top, z + 0.015],
                    [a, top, z + 0.015],
                    [a, lo, z + 0.015],
                  ],
                  '#bb7740',
                )
              }
            b.box(x, 0, z + 0.027, span + 0.04, 0.018, 0.067, stone, false)
          } else {
            b.finish(2, () => b.box(x, y, z, span, high, 0.027, tone(night, '#907157', '#ffc66e'), false))
            b.box(x, y - 0.013, z + 0.014, span + 0.02, 0.017, 0.031, wood, false)
            for (let i = -1; i <= 1; i++) {
              const a = x + i * span * 0.266,
                h0 = y + high * 0.766,
                h1 = y + high * 0.978,
                mid = (h0 + h1) * 0.5
              b.path(
                [
                  [a, h0, z + 0.022],
                  [a + span * 0.118, mid, z + 0.022],
                  [a, h1, z + 0.022],
                  [a - span * 0.118, mid, z + 0.022],
                  [a, h0, z + 0.022],
                ],
                gold,
              )
            }
          }
          windowFrame(b, x, y, z, span, high, door, night)
        })
      }
      if (j !== 0) b.lamp(0, h * 0.47, z + 0.028, 0.18)
    })
  }
}

// Woven blinds, laced down either side over a rolled bamboo hem.
function blind(b, x, y, z, w, h) {
  b.part('finish', () => {
    for (let j = 0; j < 10; j++) {
      const f = (u, v) => [x + u * w, y - h * v, z + 0.012 * v]
      const a = j / 10,
        d = a + 0.1
      b.quad(f(-0.5, a), f(0.5, a), f(0.5, d), f(-0.5, d), j % 2 ? '#c38c45' : '#dcb26c')
      b.line(f(-0.5, d), f(0.5, d), '#9e6734')
    }
    for (const s of sides) {
      const a = x + w * 0.35 * s
      b.line([a, y, z + 0.002], [a, y - h, z + 0.016], dark)
      b.line([a + 0.005, y, z + 0.002], [a + 0.005, y - h, z + 0.016], flax)
    }
    b.beam([x - w * 0.53, y - h, z + 0.013], [x + w * 0.53, y - h, z + 0.013], 0.015, '#a86931', 0.015, 8)
    for (const s of sides)
      b.beam(
        [x + w * 0.412 * s, y - h, z + 0.013],
        [x + w * 0.365 * s, y - h, z + 0.013],
        0.016,
        dark,
        0.016,
        8,
      )
  })
}

function bench(b, w) {
  for (const s of sides) {
    b.box(s * w * 0.39, 0, 0, 0.024, 0.098, 0.093, wood, false)
    b.box(s * w * 0.39, 0.091, 0, 0.04, 0.012, 0.117, dark, false)
  }
  b.box(0, 0.046, 0, w * 0.83, 0.015, 0.027, dark, false)
  b.box(0, 0.103, 0, w, 0.023, 0.137, '#a66539')
  b.box(0, 0.1, 0.065, w, 0.009, 0.01, gold, false)
}

function luggage(b) {
  b.box(0, 0, 0, 0.146, 0.079, 0.094, '#b27538')
  b.box(0, 0.061, 0, 0.151, 0.01, 0.097, dark, false)
  b.box(0, 0.035, 0.05, 0.019, 0.026, 0.006, gold, false)
  // A quilt, its rolled end and the two bindings of the travelling case.
  b.beam([-0.078, 0.109, 0], [0.078, 0.109, 0], 0.032, teal, 0.032, 10)
  for (const s of sides) {
    const x = 0.046 * s
    b.box(x, 0.001, 0, 0.009, 0.079, 0.098, '#6b3b24', false)
    b.beam([x - 0.005, 0.109, 0], [x + 0.005, 0.109, 0], 0.034, flax, 0.034, 10)
    const p = (i) => [s * 0.079, 0.109 + 0.002 * i * Math.sin(i * 0.83), 0.002 * i * Math.cos(i * 0.83)]
    for (let i = 1; i <= 13; i++) b.line(p(i - 1), p(i), flax)
  }
}

// A shallow tiled apron ends at the balcony edge. A second full roof
// would put its ridge and finials through the landing of the upper room.
function apron(b) {
  b.part('roof', () =>
    b.finish(3, () => {
      const point = (face, u, v) => {
        const x = 0.351 + 0.095 * v,
          d = 0.269 + 0.091 * v
        const y = 0.608 - 0.084 * v + 0.039 * u ** 4 * v * v
        const a = face % 2 ? x : x * u,
          z = face % 2 ? -d * u : d
        return [face < 2 ? a : -a, y, (face < 2 ? z : -z) - 0.066]
      }
      for (let j = 0; j < 4; j++) {
        for (let i = 0; i < 14; i++) {
          const u = i / 7 - 1
          const a = point(j, u, 0),
            b0 = point(j, u, 1),
            c = point(j, u + 1 / 7, 1),
            d = point(j, u + 1 / 7, 0)
          b.quad(a, b0, c, d, b.snow ? '#dae4ea' : '#45706c', i % 2 ? 0.88 : 1)
          b.beam(a, b0, 0.007, '#375055', 0.008, 4)
          b.quad(b0, c, [c[0], c[1] - 0.027, c[2]], [b0[0], b0[1] - 0.027, b0[2]], wood)
          b.line(b0, c, dark)
        }
      }
    }),
  )
}

function hangingLamp(b, x, y, z, s) {
  b.part('beam', () => b.box(x, y + 0.012, z - 0.047, 0.018, 0.016, 0.132, dark, false))
  lantern(b, x, y, z, s)
}

function lintel(b, y, z) {
  b.part('finish', () => {
    b.box(0, y, z, 0.193, 0.071, 0.024, '#33514d', false)
    const q = (x, v) => [x, y + v, z + 0.013]
    b.path([q(-0.089, 0.007), q(0.089, 0.007), q(0.089, 0.065), q(-0.089, 0.065), q(-0.089, 0.007)], gold)
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.046,
        a = i ? 0.011 : 0.018
      b.quad(q(x, 0.036 - a), q(x + a, 0.036), q(x, 0.036 + a), q(x - a, 0.036), flax)
    }
  })
}

function inn(b, v, night) {
  const h = v === 0 ? 0.502 : 0.465
  b.at(0, 0.068, -0.112, 0, 1, () => room(b, 0.702, 0.453, h, night, v ? red : wood))
  // A single broad roof, a pair of stepped roofs, or a projecting open gallery.
  if (v < 2) {
    if (v === 1) apron(b)
    else b.at(0, 0.068, -0.048, 0, 1, () => roof(b, h, 0.9, 0.742, 0.235, 0.51, '#536c76'))
    for (const s of sides) b.at(0, 0.068, 0, 0, 1, () => pier(b, s * 0.364, 0.246, h, wood))
    b.box(0, h + 0.019, 0.244, 0.762, 0.043, 0.046, dark, false)
  }
  lintel(b, h - 0.046, v === 2 ? 0.306 : 0.274)
  if (!v) {
    for (const s of sides) {
      blind(b, s * 0.234, 0.52, 0.266, 0.195, s > 0 ? 0.111 : 0.165)
      hangingLamp(b, s * 0.348, 0.514, 0.313, 0.612)
      b.part('finish', () =>
        b.at(s * 0.273, 0.068, 0.329, 0.034 * s, 0.98, () => {
          bench(b, 0.228)
          if (s < 0) b.at(0.019, 0.126, 0, 0, 1, () => luggage(b))
        }),
      )
    }
    return
  }

  const deck = v === 1 ? 0.646 : 0.592,
    high = v === 1 ? 0.407 : 0.47
  const span = v === 1 ? 0.693 : 0.816,
    front = v === 1 ? 0.215 : 0.274
  if (v === 2) {
    b.at(0, 0.068, 0, 0, 1, () => {
      for (const s of sides) pier(b, s * 0.38, 0.274, 0.476, red)
    })
    b.box(0, 0.508, 0.266, 0.827, 0.043, 0.071, wood, false)
  }
  b.part('beam', () => {
    b.box(0, deck - 0.058, -0.066, span + 0.042, 0.043, (front + 0.066) * 2, wood, true, 3)
    b.box(0, deck - 0.015, -0.066, span + 0.058, 0.015, (front + 0.076) * 2, gold, false, 3)
    if (v === 2)
      for (let i = -3; i <= 3; i++)
        b.box(i * span * 0.147, deck - 0.077, front - 0.049, 0.033, 0.024, 0.147, dark, false)
  })
  b.at(0, deck, -0.103, 0, 1, () => room(b, v === 1 ? 0.592 : 0.549, 0.36, high, night, red))
  b.at(0, deck, -0.031, 0, 1, () =>
    roof(b, high, v === 1 ? 0.822 : 0.889, v === 1 ? 0.654 : 0.799, 0.234, 0.535, '#596568'),
  )
  b.part('beam', () => {
    b.box(0, deck + high - 0.04, front, span + 0.046, 0.041, 0.044, dark, false)
    b.box(0, deck + high - 0.046, front, span + 0.032, 0.009, 0.05, gold, false)
    if (v === 2)
      for (const s of sides) b.box(s * span * 0.5, deck + high - 0.037, -0.04, 0.04, 0.04, 0.673, red, false)
  })
  b.part('window', () => rail(b, span, front, deck, 0.109))
  for (const s of sides) {
    b.at(0, deck, 0, 0, 1, () => pier(b, s * span * 0.5, front, high, red))
    if (v === 2) {
      b.at(s * span * 0.5, deck, -0.065, (s * Math.PI) / 2, 1, () => rail(b, 0.661, 0, 0, 0.102))
      for (const z of [-0.31, -0.033]) b.at(0, deck, 0, 0, 1, () => pier(b, s * span * 0.5, z, high, red))
      blind(b, s * 0.206, deck + high - 0.023, 0.281, 0.241, 0.131)
    }
    hangingLamp(b, s * span * 0.401, deck + high - 0.047, front + 0.055, v === 1 ? 0.939 : 0.714)
    hangingLamp(b, s * 0.302, v === 1 ? 0.469 : deck - 0.106, front + 0.052, v === 1 ? 0.78 : 0.833)
    b.part('finish', () =>
      b.at(s * 0.248, 0.068, 0.246, 0.089 * s, 1, () => {
        if (s < 0) luggage(b)
        else {
          bench(b, 0.206)
          b.at(-0.023, 0.126, 0, 0.132, 1, () => packet(b, '#ad8b60'))
        }
      }),
    )
  }
  if (v === 1) for (const s of sides) hangingLamp(b, s * 0.108, deck + high - 0.039, front + 0.055, 0.891)
  else b.part('window', () => rail(b, 0.815, -0.396, deck, 0.102))
}

// The two ties pass over the seal and underneath the same folded packet.
function packet(b, c) {
  b.box(0, 0, 0, 0.124, 0.05, 0.09, c)
  b.box(0, 0, 0, 0.007, 0.052, 0.093, wood, false)
  b.box(0, 0, 0, 0.127, 0.053, 0.007, wood, false)
  b.box(0.016, 0.051, 0.019, 0.033, 0.006, 0.024, pale, false)
  b.box(0.024, 0.057, 0.019, 0.011, 0.003, 0.012, red, false)
}

function dispatches(b) {
  bench(b, 0.315)
  b.at(-0.072, 0.126, 0, 0, 1, () => packet(b, '#b58953'))
  b.at(-0.066, 0.177, -0.002, 0.06, 0.904, () => packet(b, '#d7b071'))
  for (const [x, y] of [
    [0.036, 0.146],
    [0.084, 0.146],
    [0.06, 0.179],
  ]) {
    b.beam([x, y, -0.06], [x, y, 0.06], 0.02, pale, 0.02, 9)
    b.beam([x, y, 0.005], [x, y, 0.016], 0.022, red, 0.022, 9)
    b.beam([x, y, 0.06], [x, y, 0.062], 0.009, '#926442', 0.009, 7)
  }
}

// Split-tail courier flag. The border, folds and crest all follow its surface.
function pennant(b, x, z, s, h, c) {
  b.part('post', () => {
    b.box(x, 0.068, z, 0.067, 0.076, 0.068, '#91846e')
    b.beam([x, 0.144, z], [x, h + 0.025, z], 0.015, dark, 0.01, 8)
    b.ball(x, h + 0.039, z, 0.019, 0.029, 0.019, gold)
    b.beam([x, h - 0.25, z], [x, h - 0.222, z], 0.018, gold, 0.018, 8)
  })
  b.part('finish', () => {
    const p = (u, v) => [
      x + s * 0.239 * u,
      h - 0.208 * v - 0.039 * u - 0.021 * Math.sin(4.97 * u),
      z + 0.03 * Math.sin(7 * u) + 0.018 * u * v,
    ]
    const edge = (u, v) => {
      const q = p(u, v)
      q[2] += 0.002
      return q
    }
    for (let i = 0; i < 8; i++) {
      const a = i / 8,
        k = a + 0.125
      b.quad(p(a, 0), p(k, 0), p(k, 1), p(a, 1), c, 0.84 + 0.12 * Math.cos(i))
      for (const v of [0, 0.937]) {
        b.quad(edge(a, v), edge(k, v), edge(k, v + 0.063), edge(a, v + 0.063), gold)
      }
    }
    for (const v of [0, 1]) b.tri(p(1, v), p(1.225, v + 0.04 * (v ? 1 : -1)), p(1, 0.5), c)
    for (const d of [0.19, 0.123]) {
      const f = (u, v) => {
        const q = p(u, v)
        q[2] += 0.007
        return q
      }
      b.path([f(0.5 - d, 0.5), f(0.5, 0.5 - d), f(0.5 + d, 0.5), f(0.5, 0.5 + d), f(0.5 - d, 0.5)], flax)
    }
  })
}

function trough(b) {
  b.box(0, 0, 0, 0.271, 0.063, 0.102, '#827764')
  for (const s of sides) {
    b.box(s * 0.129, 0.055, 0, 0.019, 0.045, 0.119, stone, false)
    b.box(0, 0.055, s * 0.051, 0.271, 0.045, 0.018, '#a39277', false)
  }
  b.finish(4, () => b.box(0, 0.07, 0, 0.24, 0.012, 0.088, '#609496', false))
  for (let i = -1; i <= 1; i++)
    b.line([i * 0.05 - 0.02, 0.083, 0.015 * i], [i * 0.05 + 0.02, 0.083, 0.015 * i], '#b5d0b9')
}

function saddle(b) {
  for (const x of [-0.073, 0.073]) {
    for (const s of sides) b.beam([x, 0, 0.068 * s], [x, 0.165, 0], 0.014, wood, 0.011, 4)
  }
  b.beam([-0.115, 0.158, 0], [0.115, 0.158, 0], 0.025, dark, 0.025, 8)
  for (const s of sides) {
    const p = (u, v) => [0.095 * u, 0.185 + 0.046 * u * u - 0.082 * v * v, s * 0.081 * v]
    for (let i = 0; i < 8; i++) {
      const u = i / 4 - 1,
        a = u + 0.25
      for (let j = 0; j < 3; j++) {
        const v = j / 3,
          k = v + 1 / 3
        b.quad(p(u, v), p(a, v), p(a, k), p(u, k), j === 2 ? '#963f2b' : '#673625')
      }
      b.line(p(u, 1), p(a, 1), flax)
    }
    for (let j = 0; j < 5; j++) b.beam(p(s, j / 5), p(s, (j + 1) / 5), 0.006, gold, 0.006, 4)
    b.box(0, 0.065, s * 0.084, 0.014, 0.093, 0.008, dark, false)
    const iron = (i) => [0.023 * Math.cos((i * TAU) / 8), 0.061 + 0.023 * Math.sin((i * TAU) / 8), s * 0.09]
    for (let i = 0; i < 8; i++) b.beam(iron(i), iron(i + 1), 0.004, '#43433b', 0.004, 4)
  }
}

function drum(b) {
  for (const s of sides) {
    b.box(s * 0.128, 0, 0, 0.026, 0.203, 0.048, dark)
    b.box(s * 0.128, 0, 0, 0.059, 0.035, 0.158, wood, false)
  }
  b.beam([-0.145, 0.17, 0], [0.145, 0.17, 0], 0.013, gold)
  for (const s of sides) {
    b.beam([0, 0.17, 0], [0, 0.17, 0.071 * s], 0.128, red, 0.106, 16)
    b.beam([0, 0.17, 0.071 * s], [0, 0.17, 0.08 * s], 0.108, '#e4b974', 0.109, 16)
    for (let j = 0; j < 16; j++) {
      const a = (TAU * j) / 16
      b.ball(0.096 * Math.cos(a), 0.17 + 0.096 * Math.sin(a), 0.082 * s, 0.005, 0.005, 0.005, dark)
    }
  }
}

function station(b, v, night) {
  const yard = v === 1,
    tower = v === 2
  const x = yard ? -0.136 : 0,
    h = yard ? 0.384 : 0.443
  b.at(x, 0.068, -0.165, 0, 1, () => {
    room(b, yard ? 0.464 : 0.686, 0.362, h, night, wood)
    if (!tower) roof(b, h, yard ? 0.59 : 0.888, 0.536, 0.193, 0.486, '#a36139')
  })
  if (!tower) {
    if (!yard) lintel(b, 0.408, 0.043)
    pennant(b, 0.382, 0.304, -1, yard ? 0.704 : 0.768, red)
    if (yard) {
      b.part('finish', () => {
        b.at(-0.309, 0.068, 0.261, 0, 1, () => trough(b))
        b.at(0.155, 0.068, 0.231, -0.23, 1.139, () => saddle(b))
        // A sheaf of bound fodder against the rear of the hitching rail.
        for (const x of [0.18, 0.256])
          b.at(x, 0, -0.21, -0.047, 1, () => {
            b.beam([0, 0.068, 0], [0, 0.233, 0], 0.045, '#c19751', 0.036, 9)
            for (let j = 0; j < 9; j++) {
              const a = (j * TAU) / 9
              const p = (r, y) => [r * Math.cos(a), y, r * Math.sin(a)]
              b.beam(p(0.019, 0.16), p(0.041, 0.265 + 0.013 * Math.sin(j * 3)), 0.006, flax, 0.014, 4)
              b.line(p(0.045, 0.069), p(0.036, 0.217), '#836135')
            }
            b.beam([0, 0.181, 0], [0, 0.199, 0], 0.044, '#875b2e', 0.042, 9)
          })
      })
      for (const s of sides) {
        b.box(0.334, 0.068, -0.087 + s * 0.216, 0.049, 0.229, 0.049, wood)
        b.box(0.334, 0.289, -0.087 + s * 0.216, 0.064, 0.029, 0.065, dark, false)
      }
      for (const y of [0.131, 0.237]) b.box(0.334, y, -0.087, 0.034, 0.028, 0.449, '#995b3d')
      hangingLamp(b, -0.304, 0.401, 0.076, 0.707)
    } else {
      b.part('finish', () => {
        b.at(-0.233, 0.068, 0.203, 0, 1, () => dispatches(b))
        b.at(0.234, 0.068, 0.166, -0.071, 1, () => packet(b, '#b48a57'))
        b.at(0.238, 0.119, 0.157, 0.021, 0.826, () => packet(b, '#aa7643'))
      })
      for (const s of sides) hangingLamp(b, s * 0.303, 0.46, 0.079, 0.749)
    }
    return
  }
  b.part('beam', () => {
    b.box(0, 0.508, -0.096, 0.812, 0.042, 0.686, dark, true, 3)
    b.box(0, 0.55, -0.096, 0.839, 0.015, 0.698, gold, false)
    for (let i = -3; i <= 3; i++) b.box(i * 0.119, 0.475, 0.126, 0.038, 0.038, 0.293, wood, false)
  })
  b.at(0, 0.565, -0.079, 0, 1, () => {
    b.part('beam', () => {
      for (const s of sides) {
        b.box(0, 0.369, 0.232 * s, 0.717, 0.055, 0.062, dark, false)
        b.box(0.315 * s, 0.371, 0, 0.053, 0.053, 0.52, wood, false)
      }
    })
    b.box(0, 0.031, 0.278, 0.701, 0.019, 0.026, red, false)
    for (const s of sides) {
      b.box(0.325 * s, 0, 0.278, 0.037, 0.123, 0.037, wood, false)
      b.box(0.325 * s, 0.109, 0.278, 0.053, 0.033, 0.047, gold, false)
    }
    for (const s of sides) {
      for (const a of sides) pier(b, s * 0.314, a * 0.232, 0.417, red)
      b.at(s * 0.346, 0, 0, Math.PI / 2, 1, () => rail(b, 0.5, 0, 0, 0.107))
      hangingLamp(b, s * 0.298, 0.386, 0.287, 0.764)
    }
    rail(b, 0.716, -0.264, 0, 0.102)
    b.part('finish', () => drum(b))
    roof(b, 0.42, 0.867, 0.72, 0.218, 0.42, '#995536')
  })
  for (const s of sides) pennant(b, 0.376 * s, 0.354, -s, s > 0 ? 0.794 : 0.867, s > 0 ? red : '#cb8438')
  b.part('finish', () => b.at(-0.176, 0.068, 0.176, 0, 1, () => dispatches(b)))
}

export function roadsideInn(b, t, v, night) {
  foundation(b)
  if (t === 'inn') inn(b, v, night)
  else station(b, v, night)
}
