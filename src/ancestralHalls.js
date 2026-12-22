// A raised ancestral court and a garden walk on piles share the same
// recessed fretwork, column shoes and painted ties beneath their eaves.
import { lantern, roof } from './craft.js'
import { TAU, tone } from './ink.js'
import { pavilion } from './gardenPavilions.js'
import { seasonal } from './phenology.js'

const wood = '#83472b',
  dark = '#553526',
  red = '#9e3722',
  brass = '#cd9e59',
  blue = '#365956'
const stone = '#b0a78f',
  pale = '#ddd0ad',
  sides = [-1, 1]
const timber = (b, x, y, z, w, h, d, c = wood) => b.box(x, y, z, w, h, d, c, false)

function post(b, x, z, y, h, c) {
  b.part('post', () => {
    timber(b, x, y, z, 0.061, 0.024, 0.061, stone)
    b.beam([x, y + 0.022, z], [x, y + 0.048, z], 0.033, pale, 0.024, 8)
    b.beam([x, y + 0.047, z], [x, h - 0.05, z], 0.021, c, 0.018, 8)
  })
  b.part('beam', () => {
    timber(b, x, h - 0.097, z, 0.052, 0.031, 0.056, dark)
    timber(b, x, h - 0.076, z, 0.094, 0.017, 0.059, blue)
    for (const s of sides) timber(b, x + 0.032 * s, h - 0.061, z, 0.021, 0.025, 0.075, brass)
    timber(b, x, h - 0.042, z, 0.097, 0.016, 0.094, c)
  })
}

function tie(b, w, z, h) {
  b.part('beam', () => {
    timber(b, 0, h - 0.052, z, w, 0.054, 0.039, blue)
    timber(b, 0, h - 0.064, z, w - 0.018, 0.012, 0.045, dark)
    for (const s of sides) {
      const at = (dx, y) => [s * (w / 2 - dx), h - y, z + 0.021]
      b.path([at(0.032, 0.012), at(0.128, 0.012), at(0.108, 0.032), at(0.08, 0.032), at(0.066, 0.019)], brass)
    }
  })
}

// A three-legged bronze censer has a flared lip, an ash bed, hollow
// upturned handles and three sticks with small vermilion tips.
function censer(b) {
  const bronze = '#526551'
  for (let i = 0; i < 3; i++)
    b.at(0, 0, 0, (i * TAU) / 3, 1, () => {
      b.beam([0, 0, 0.043], [0, 0.05, 0.032], 0.009, bronze, 0.015, 6)
    })
  const profile = [
    [0.027, 0.036],
    [0.057, 0.066],
    [0.084, 0.069],
    [0.096, 0.058],
    [0.103, 0.073],
    [0.112, 0.074],
    [0.112, 0.061],
  ]
  const p = (i, j) => [
    Math.sin((i * TAU) / 16) * profile[j][1],
    profile[j][0],
    Math.cos((i * TAU) / 16) * profile[j][1],
  ]
  for (let i = 0; i < 16; i++) {
    for (let j = 1; j < profile.length; j++)
      b.quad(p(i, j - 1), p(i + 1, j - 1), p(i + 1, j), p(i, j), j === 3 || j === 6 ? brass : bronze)
    b.tri(p(i, 6), p(i + 1, 6), [0, 0.104, 0], '#ac9b78')
  }
  for (const s of sides) {
    const arc = [
      [0.059, 0.064],
      [0.087, 0.069],
      [0.092, 0.127],
      [0.071, 0.132],
      [0.067, 0.107],
    ]
    for (let i = 1; i < arc.length; i++) {
      const pt = (k) => [s * arc[k][0], arc[k][1], 0]
      b.beam(pt(i - 1), pt(i), 0.006, bronze, 0.006, 5)
    }
  }
  for (let j = -1; j <= 1; j++) {
    b.beam([0.014 * j, 0.103, 0], [0.026 * j, 0.213, 0], 0.003, dark, 0.0026, 4)
    b.ball(0.026 * j, 0.213, 0, 0.003, 0.005, 0.003, '#e65725')
  }
}

function spiritLamp(b, x, night) {
  const z = 0.303
  b.part('lantern', () => {
    timber(b, x, 0.09, z, 0.114, 0.031, 0.111, stone)
    b.beam([x, 0.12, z], [x, 0.242, z], 0.037, stone, 0.024, 8)
    timber(b, x, 0.232, z, 0.092, 0.018, 0.09, pale)
    b.finish(2, () => timber(b, x, 0.249, z, 0.06, 0.072, 0.06, tone(night, '#d9bf83', '#ffe2a0')))
    for (const i of sides)
      for (const j of sides) timber(b, x + i * 0.032, 0.247, z + j * 0.032, 0.009, 0.077, 0.009, stone)
    b.beam([x, 0.319, z], [x, 0.362, z], 0.081, '#777767', 0.023, 8)
    b.ball(x, 0.373, z, 0.016, 0.024, 0.016, pale)
    b.lamp(x, 0.282, z, 0.32)
  })
}

function shrine(b, v, night) {
  const color = v === 0 ? wood : red,
    h = [0.526, 0.586, 0.618][v]
  b.part('base', () => {
    b.box(0, 0.002, -0.022, 0.903, 0.065, 0.843, stone, true, 5)
    b.box(0, 0.067, -0.022, 0.922, 0.025, 0.856, b.snow ? '#e0e8e3' : pale, true, 4)
    for (let i = -3; i <= 3; i++) b.line([i * 0.116, 0.093, 0.136], [i * 0.116, 0.093, 0.399], '#a99377')
    for (let j = 0; j < 3; j++)
      b.box(0, j * 0.031, 0.463 - j * 0.031, 0.319 - j * 0.015, 0.031, 0.044, stone, true, 3)
  })
  b.part('wall', () => {
    b.box(0, 0.092, -0.184, 0.711, h - 0.093, 0.402, v === 1 ? '#b8422a' : '#efe1be')
    timber(b, 0, 0.093, -0.184, 0.731, 0.044, 0.42, '#887d68')
    for (const s of sides) {
      timber(b, s * 0.35, 0.092, -0.371, 0.037, h - 0.09, 0.037, color)
      for (const z of [-0.342, -0.061]) timber(b, s * 0.358, 0.135, z, 0.028, h - 0.14, 0.031, color)
    }
  })
  for (const s of sides) for (const x of [0.14, 0.34]) post(b, s * x, 0.115, 0.092, h, color)
  tie(b, 0.762, 0.115, h)
  b.part('beam', () => timber(b, 0, h - 0.036, -0.132, 0.757, 0.031, 0.531, dark))
  b.part('window', () => {
    for (const s of sides) {
      // Centre doors and narrow gilded pulls between the two flanking screens.
      const x = 0.065 * s
      b.box(x, 0.096, 0.028, 0.127, h - 0.167, 0.028, v === 1 ? '#9d311d' : '#653624')
      for (const j of [0.144, 0.278]) {
        const p = (u, y) => [x + u, j + y, 0.043]
        b.path([p(-0.047, 0), p(0.047, 0), p(0.047, 0.099), p(-0.047, 0.099), p(-0.047, 0)], '#c08d50')
      }
      b.ball(s * 0.025, 0.251, 0.046, 0.01, 0.011, 0.008, brass)
      for (let j = 0; j < 3; j++)
        for (const k of [0.151, 0.351]) b.ball(x + (j - 1) * 0.033, k, 0.046, 0.004, 0.004, 0.003, brass)
    }
    for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      b.at(0, 0, -0.184, angle, 1, () => {
        const flank = Math.abs(angle) === Math.PI / 2,
          z = flank ? 0.36 : 0.205
        for (const j of flank ? [0] : angle === 0 ? [-1, 1] : [-1, 0, 1]) {
          const x = j * 0.243
          timber(b, x, 0.19, z, 0.179, 0.214, 0.017, dark)
          b.finish(2, () =>
            timber(b, x, 0.204, z + 0.011, 0.161, 0.188, 0.007, tone(night, '#ba9264', '#ffda8a')),
          )
          for (let i = -2; i <= 2; i++) timber(b, x + i * 0.026, 0.203, z + 0.016, 0.006, 0.19, 0.008, wood)
          for (const y of [0.244, 0.352]) timber(b, x, y, z + 0.017, 0.165, 0.008, 0.01, wood)
          timber(b, x, 0.181, z + 0.007, 0.202, 0.021, 0.039, wood)
        }
      })
    }
    b.box(0, h - 0.15, 0.134, 0.248, 0.098, 0.022, brass)
    timber(b, 0, h - 0.142, 0.147, 0.234, 0.082, 0.008, '#324540')
    for (const x of [-0.067, 0, 0.067]) {
      const tip = (u, v) => [x + u, h - 0.102 + v, 0.152]
      b.path([tip(-0.016, 0), tip(0, -0.022), tip(0.016, 0), tip(0, 0.022), tip(-0.016, 0)], brass)
      b.line(tip(-0.013, 0), tip(0.013, 0), brass)
    }
  })
  for (const s of sides) lantern(b, s * 0.254, h - 0.045, 0.153, 0.62)
  b.at(0, 0, -0.09, 0, 1, () => roof(b, h, 0.905, 0.683, v === 2 ? 0.155 : 0.224, 0.526, '#546562'))
  if (v === 2) {
    b.part('wall', () => {
      timber(b, 0, h + 0.05, -0.09, 0.564, 0.18, 0.399, red)
      for (const s of sides) {
        timber(b, s * 0.284, h + 0.151, -0.09, 0.022, 0.043, 0.379, blue)
        for (let i = -1; i <= 1; i++)
          timber(b, s * 0.287, h + 0.143, i * 0.106 - 0.09, 0.028, 0.066, 0.021, brass)
      }
      for (const z of [0.114, -0.294]) {
        timber(b, 0, h + 0.14, z, 0.612, 0.051, 0.038, blue)
        for (let i = -3; i <= 3; i++) timber(b, i * 0.083, h + 0.142, z, 0.026, 0.07, 0.052, brass)
      }
    })
    b.at(0, 0, -0.09, 0, 1, () => roof(b, h + 0.225, 0.769, 0.538, 0.243, 0.76, '#435353'))
  }
  if (v === 1) {
    for (const s of sides) {
      b.box(s * 0.292, 0.093, 0.254, 0.282, 0.144, 0.042, '#d6b695')
      b.box(s * 0.408, 0.093, 0.129, 0.038, 0.144, 0.272, '#d6b695')
      timber(b, s * 0.408, 0.233, 0.127, 0.061, 0.034, 0.281, blue)
      timber(b, s * 0.29, 0.233, 0.254, 0.302, 0.034, 0.069, blue)
      b.part('finish', () => {
        // Carved seal panels and a row of miniature coping tiles.
        const x = s * 0.286
        timber(b, x, 0.111, 0.277, 0.189, 0.107, 0.012, stone)
        timber(b, x, 0.119, 0.285, 0.169, 0.091, 0.006, pale)
        for (const a of sides) {
          const p = (dx, dy) => [x + a * dx, 0.164 + dy, 0.29]
          b.path([p(0.015, 0), p(0.039, 0.023), p(0.065, 0), p(0.039, -0.023), p(0.015, 0)], wood)
        }
        for (let i = -4; i <= 4; i++) {
          const x = s * 0.285 + i * 0.023
          b.beam([x, 0.269, 0.219], [x, 0.269, 0.289], 0.008, '#516565', 0.009, 5)
        }
      })
      for (const x of [0.162, 0.407]) {
        timber(b, s * x, 0.092, 0.254, 0.045, 0.214, 0.054, red)
        timber(b, s * x, 0.288, 0.254, 0.069, 0.022, 0.074, brass)
      }
    }
  }
  if (v === 2) for (const s of sides) spiritLamp(b, s * 0.311, night)
  b.part('finish', () => {
    b.box(0, 0.092, 0.245, 0.215, 0.035, 0.192, stone)
    b.at(0, 0.127, 0.245, 0, 1, () => censer(b))
  })
}

// Slender reeds use individual autumn plumes, matching the flower calendar.
// Dry and snowbound sites retain only the rocks at the waterline.
function shallows(b, x, z, s) {
  b.ball(x, 0.054, z, 0.082, 0.048, 0.073, '#8c9485', 0.24)
  b.ball(x + 0.069 * s, 0.048, z + 0.026, 0.045, 0.032, 0.045, '#aea998', 0.14)
  if (b.snow) b.ball(x, 0.084, z, 0.072, 0.028, 0.064, '#eaf2f3')
  if (b.snow || b.accent === 'rock') return
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4,
      u = x + 0.054 * Math.sin(angle),
      w = z + 0.039 * Math.cos(angle)
    const tip = [u + s * 0.026, 0.151 + b.rand() * 0.104, w + 0.018 * Math.cos(angle)]
    b.line([u, 0.06, w], tip, '#69804d')
    for (let j = 0; j < 4; j++) {
      const a = angle + j * 1.7
      const blade = (r, y, dx) => [
        u + r * Math.sin(a) + dx * Math.cos(a),
        y,
        w + r * Math.cos(a) - dx * Math.sin(a),
      ]
      const l = blade(0.045, 0.151 + 0.01 * j, 0.008),
        r = blade(0.045, 0.151 + 0.01 * j, -0.008)
      b.tri([u, 0.065, w], l, r, j % 2 ? '#97a664' : '#617c4f')
      b.tri(l, blade(0.078, 0.129 + 0.017 * j, 0), r, j % 2 ? '#879350' : '#75884c')
    }
    if (i % 2 === 0)
      seasonal(b, 'reeds', tip, () => {
        b.beam(tip, [tip[0] + s * 0.016, tip[1] + 0.058, tip[2]], 0.007, '#dbca9d', 0.002, 4)
      })
  }
}

function pond(b) {
  b.part('base', () => {
    timber(b, 0, 0.002, 0, 0.97, 0.051, 0.963, '#958d78')
    b.finish(4, () => b.box(0, 0.049, 0, 0.926, 0.012, 0.919, b.snow ? '#a6bec1' : '#659a92', false, 4))
    for (const s of sides) {
      b.box(s * 0.472, 0.051, 0, 0.026, 0.029, 0.96, stone)
      b.box(0, 0.051, s * 0.47, 0.916, 0.029, 0.024, stone, true, 6)
    }
    for (let i = 0; i < 16; i++) {
      const x = (b.rand() - 0.5) * 0.75,
        z = 0.138 + 0.293 * b.rand(),
        w = 0.033 + 0.047 * b.rand()
      b.path(
        [
          [x - w, 0.063, z],
          [x, 0.063, z + 0.006],
          [x + w, 0.063, z - 0.008],
        ],
        i % 3 ? '#85b2a0' : '#bdcbb0',
      )
    }
  })
}

function planks(b, w, d) {
  b.part('base', () => {
    b.box(0, 0.115, 0, w, 0.04, d, '#a56840', true, 4)
    const count = Math.ceil(w / 0.075)
    for (let i = 1; i < count; i++) {
      const x = w * (i / count - 0.5)
      b.line([x, 0.157, -d / 2], [x, 0.157, d / 2], '#724e36')
    }
    for (const s of sides) {
      timber(b, 0, 0.099, s * (d / 2 - 0.038), w, 0.026, 0.038, dark)
      for (const t of sides)
        timber(b, t * (w / 2 - 0.043), 0.051, s * (d / 2 - 0.041), 0.043, 0.065, 0.043, '#686653')
    }
  })
}

function bench(b, x, z, w) {
  b.part('finish', () => {
    for (const s of sides) {
      const u = x + s * w * 0.436
      timber(b, u, 0.155, z, 0.023, 0.066, 0.063, wood)
      b.beam([u, 0.212, z], [u, 0.308, z + 0.044], 0.009, red, 0.008, 4)
    }
    b.box(x, 0.203, z, w, 0.02, 0.078, '#a95331')
    for (let i = 1; i < 6; i++) {
      const u = x + w * (i / 6 - 0.5)
      b.line([u, 0.218, z + 0.015], [u, 0.302, z + 0.044], wood)
    }
    timber(b, x, 0.298, z + 0.044, w, 0.019, 0.019, red)
    b.line([x - w / 2, 0.317, z + 0.055], [x + w / 2, 0.317, z + 0.055], brass)
  })
}

function walk(b, w, h, night, bays, tile) {
  const span = (w - 0.12) / bays
  planks(b, w, 0.355)
  for (const s of sides) {
    const z = s * 0.118
    for (let i = 0; i <= bays; i++) {
      const x = span * (i - bays / 2)
      post(b, x, z, 0.155, h, red)
      if (s > 0) timber(b, x, h - 0.034, 0, 0.026, 0.032, 0.306, wood)
    }
    b.at(0, 0, 0, s > 0 ? 0 : Math.PI, 1, () => {
      tie(b, w - 0.023, 0.118, h)
      b.part('window', () => {
        for (let i = 0; i < bays; i++) {
          const x = span * (i - (bays - 1) / 2)
          for (let j = 0; j < 4; j++) {
            const a = span * 0.18
            const u = x + (j - 1.5) * a
            const p = (dx, dy) => [u + a * dx, h - 0.033 + dy, 0.139]
            b.path(
              [p(-0.5, 0), p(0, 0.016), p(0.5, 0), p(0, -0.016), p(-0.5, 0)],
              tone(night, '#ceab72', '#ffca77'),
            )
          }
        }
      })
    })
  }
  if (b.look === 2) {
    // The connecting arm slips under the pavilion's eave. Shorten its
    // ridge and the inner upturn before the valley, not through its tiles.
    b.at(-0.03, 0, 0, 0, 1, () => roof(b, h, 0.344, 0.359, 0.092, 0.38, tile))
  } else roof(b, h, w + 0.047, 0.419, 0.145, 0.577, tile)
}

function rail(b, x, z, w, angle) {
  b.at(x, 0.151, z, angle, 1, () =>
    b.part('finish', () => {
      for (const s of sides) {
        timber(b, (s * w) / 2, 0, 0, 0.022, 0.133, 0.022, wood)
        timber(b, (s * w) / 2, 0.129, 0, 0.03, 0.013, 0.03, brass)
      }
      timber(b, 0, 0.093, 0, w, 0.022, 0.022, red)
      timber(b, 0, 0.017, 0, w, 0.013, 0.012, wood)
      const n = Math.ceil(w / 0.08)
      for (let j = 0; j < n; j++) {
        const u = w * (j / n - 0.5)
        for (const s of sides)
          b.path(
            [
              [u, 0.061, 0.004],
              [u + w / n / 2, 0.061 + s * 0.031, 0.004],
              [u + w / n, 0.061, 0.004],
            ],
            wood,
          )
      }
    }),
  )
}

function gallery(b, v, night) {
  pond(b)
  if (v === 0) {
    b.at(0, 0, -0.118, 0, 1, () => {
      walk(b, 0.852, 0.623, night, 3, '#47716b')
      rail(b, 0, -0.117, 0.702, 0)
      for (const s of sides) {
        bench(b, s * 0.244, 0.089, 0.192)
        lantern(b, 0.246 * s, 0.564, 0.145, 0.604)
      }
    })
    b.at(0, 0, 0.261, Math.PI / 2, 1, () => {
      planks(b, 0.406, 0.226)
      for (const s of sides) rail(b, 0, s * 0.101, 0.365, 0)
    })
  } else if (v === 1) {
    // The shorter arm ends under the higher wing so the eaves overlap
    // without leaving freestanding corners or exposed rafters.
    b.at(0, 0, -0.201, 0, 1, () => {
      walk(b, 0.817, 0.659, night, 2, '#495f67')
      rail(b, 0, -0.118, 0.661, 0)
      bench(b, -0.178, 0.086, 0.287)
      lantern(b, -0.195, 0.602, 0.139, 0.572)
    })
    b.at(0.173, 0, 0.192, Math.PI / 2, 1, () => {
      walk(b, 0.431, 0.528, night, 1, '#47716b')
      rail(b, 0, 0.12, 0.292, 0)
      bench(b, 0, -0.096, 0.26)
      lantern(b, -0.084, 0.471, -0.13, 0.565)
    })
    b.box(0.173, 0.075, 0.433, 0.268, 0.057, 0.071, stone)
  } else {
    // Turn the two openings toward the covered approach and the water.
    b.part('base', () => b.beam([0.144, 0.044, -0.012], [0.144, 0.094, -0.012], 0.223, stone, 0.217, 12))
    b.at(0.144, 0.093, -0.012, Math.PI / 2, 0.69, () =>
      pavilion(b, {
        n: 6,
        tile: b.snow ? '#dee6ec' : '#46726f',
        border: '#375355',
        tea: true,
      }),
    )
    b.at(-0.258, 0, -0.012, 0, 1, () => {
      walk(b, 0.365, 0.371, night, 1, '#586d6c')
      rail(b, 0, -0.117, 0.22, 0)
      rail(b, 0, 0.117, 0.22, 0)
      lantern(b, -0.079, 0.306, 0.137, 0.461)
    })
    b.at(0.387, 0, -0.012, 0, 1, () => planks(b, 0.143, 0.213))
  }
  b.part('finish', () => {
    shallows(b, -0.313, 0.315, 1)
    if (v !== 1) shallows(b, 0.284, 0.321, -1)
    else shallows(b, -0.168, 0.107, 1)
  })
}

export function ancestralHall(b, t, v, night) {
  if (t === 'shrine') shrine(b, v, night)
  else if (t === 'gallery') gallery(b, v, night)
}
