// Open shop fronts face +Z. Keep the work at the front edge of the veranda,
// where the player can see the books, strings and stones from a steep view.
import { TAU, tone } from './ink.js'
import { roof, lantern, rail } from './craft.js'

const sides = [-1, 1]
const wood = '#8d5237',
  dark = '#583528',
  red = '#95412d',
  ochre = '#c19657'
const stone = '#beb198',
  ash = '#857967',
  plaster = '#e4d6b5',
  paper = '#eedcb6'
const jade = '#396660',
  slate = '#475e64',
  ink = '#423938'
const halfTurn = Math.PI / 2

function dais(b) {
  b.part('base', () => {
    b.box(0, 0.003, -0.025, 0.886, 0.041, 0.814, '#9d9077', ash, 4)
    b.box(0, 0.044, -0.025, 0.929, 0.019, 0.85, stone, ash, 5)
    b.box(0, 0, 0.424, 0.288, 0.035, 0.085, stone, ash)
    for (const s of sides) {
      b.box(s * 0.174, 0, 0.424, 0.048, 0.054, 0.091, '#afa18a', ash)
      for (let j = 0; j < 4; j++) {
        const z = 0.378 - j * 0.088
        b.line([s * 0.448, 0.064, z], [s * 0.027, 0.064, z], '#aa9f86')
      }
    }
  })
}

function post(b, x, z, h, color) {
  b.part('post', () => {
    b.box(x, 0, z, 0.051, 0.036, 0.051, ash, false)
    b.beam([x, 0.036, z], [x, h, z], 0.0215, color, 0.017, 8)
    b.box(x, h - 0.072, z, 0.06, 0.03, 0.057, color, false)
    b.box(x, h - 0.043, z, 0.087, 0.023, 0.075, dark, false)
    b.box(x, h - 0.02, z, 0.055, 0.022, 0.109, color, false)
  })
}

// A paper-backed screen with a lighter muntin and a darker outer frame.
function lattice(b, x, z, w, h, night) {
  b.part('window', () => {
    b.finish(2, () => b.box(x, 0.085, z, w, h - 0.165, 0.012, tone(night, '#ac8b5d', '#ffd58a'), false))
    for (const s of sides) b.box(x + (s * w) / 2, 0.075, z, 0.018, h - 0.139, 0.027, dark, false)
    for (const y of [0.072, h - 0.08]) b.box(x, y, z, w + 0.042, 0.018, 0.031, wood, false)
    for (let i = 1; i < 6; i++) {
      const u = x + (i / 6 - 0.5) * w
      b.line([u, 0.083, z + 0.008], [u, h - 0.078, z + 0.008], dark)
    }
    for (const y of [0.116, h - 0.11]) b.line([x - w / 2, y, z + 0.009], [x + w / 2, y, z + 0.009], wood)
  })
}

function timber(b, night, w, d, h, color) {
  for (const s of sides) {
    for (const u of sides) post(b, (s * w) / 2, (u * d) / 2, h, color)
    b.part('beam', () => {
      b.box(0, h - 0.043, (s * d) / 2, w + 0.072, 0.042, 0.046, color, false)
      b.line([-w / 2, h - 0.034, s * (d / 2 + 0.024)], [w / 2, h - 0.034, s * (d / 2 + 0.024)], ochre)
      b.box((s * w) / 2, h - 0.04, 0, 0.035, 0.038, d + 0.088, dark, false)
      b.beam([(s * w) / 2, h - 0.131, d / 2], [s * (w / 2 - 0.103), h - 0.034, d / 2], 0.014, color, 0.018, 4)
    })
    b.at((s * w) / 2, 0, 0, s * halfTurn, 1, () => {
      b.part('wall', () => b.box(0, 0, 0, d - 0.019, h - 0.039, 0.017, plaster, false))
      lattice(b, 0, 0.012, d * 0.64, h, night)
      b.box(0, 0.027, 0, d, 0.021, 0.029, color, false)
    })
  }
  b.part('wall', () => b.box(0, 0, -d / 2, w - 0.033, h - 0.02, 0.018, plaster, false))
  b.at(0, 0, -d / 2 - 0.012, Math.PI, 1, () => {
    for (const s of sides) lattice(b, s * w * 0.224, 0, w * 0.351, h, night)
    b.box(0, 0.038, 0, w, 0.016, 0.019, wood, false)
  })
}

// The centre of the rear wall remains visible through the open front.
function roundWindow(b, h, z, night) {
  b.part('window', () => {
    b.beam([0, h, z], [0, h, z + 0.019], 0.132, dark, 0.13, 24)
    b.finish(2, () =>
      b.beam([0, h, z + 0.019], [0, h, z + 0.021], 0.116, tone(night, '#d7bd8d', '#ffe3a2'), 0.116, 24),
    )
    for (const s of sides) {
      b.path(
        [
          [s * 0.109, h, z + 0.023],
          [0, h + 0.105 * s, z + 0.023],
          [-s * 0.109, h, z + 0.023],
        ],
        wood,
      )
      b.box(s * 0.053, h - 0.1, z + 0.023, 0.007, 0.2, 0.005, wood, false)
      b.box(0, h + 0.05 * s, z + 0.023, 0.202, 0.007, 0.005, wood, false)
    }
    b.lamp(0, h, z + 0.041, 0.3)
  })
}

function upperHall(b, t, night) {
  b.part('beam', () => {
    b.box(0, 0, 0, 0.735, 0.092, 0.396, wood)
    b.box(0, 0.087, 0.052, 0.792, 0.036, 0.568, dark)
    b.box(0, 0.121, 0.052, 0.793, 0.013, 0.576, '#b06a40', false)
  })
  b.at(0, 0.134, 0, 0, 1, () => {
    const qin = t === 'qinHouse'
    timber(b, night, 0.644, 0.316, 0.327, red)
    if (qin) {
      roundWindow(b, 0.147, -0.147, night)
      b.part('finish', () => {
        for (const s of sides) teaStand(b, s * 0.227)
      })
    } else if (t === 'bookshop') b.at(0, 0, -0.075, 0, 0.79, () => shelves(b))
    else {
      for (const s of sides) lattice(b, s * 0.17, -0.147, 0.196, 0.323, night)
      b.at(0, 0, 0.038, 0, 0.71, () => teaTable(b))
    }
    b.part('finish', () => {
      rail(b, 0.739, 0.31, 0, 0.085)
      for (const s of sides) b.at(0.363 * s, 0, 0.217, halfTurn, 1, () => rail(b, 0.18, 0, 0, 0.085))
    })
    roof(
      b,
      0.326,
      0.828,
      0.588,
      qin ? 0.273 : 0.21,
      qin ? 0.22 : t === 'chess' ? 0.48 : 0.836,
      qin ? jade : t === 'chess' ? '#985147' : slate,
    )
  })
}

function table(b, w, d, h, paint = wood) {
  for (const s of sides) {
    for (const u of sides)
      b.box(s * (w / 2 - 0.02), 0, u * (d / 2 - 0.018), 0.018, h - 0.019, 0.018, paint, false)
    b.box(0, h - 0.047, s * (d / 2 - 0.021), w - 0.027, 0.032, 0.016, paint, false)
  }
  b.box(0, h - 0.019, 0, w, 0.019, d, paint, dark)
  if (w > 0.212) {
    for (const s of sides) {
      const x = s * (w / 2 - 0.019),
        z = d / 2 - 0.019
      b.tri([x, h - 0.083, z], [x, h - 0.024, z], [x - s * 0.09, h - 0.024, z], paint)
      b.box(x, 0.008, z, 0.024, 0.012, 0.024, ochre, false)
      b.line([s * 0.031, h - 0.037, z + 0.009], [x, h - 0.037, z + 0.009], ochre)
    }
  }
}

function teaTable(b) {
  table(b, 0.42, 0.147, 0.13)
  b.ball(0, 0.166, 0, 0.044, 0.035, 0.044, '#819b91')
  b.beam([0.019, 0.149, 0], [0.077, 0.19, 0], 0.015, '#899c8c', 0.009, 6)
  b.ball(0, 0.204, 0, 0.025, 0.011, 0.025, jade)
  for (const s of sides) b.beam([s * 0.14, 0.13, 0], [s * 0.14, 0.165, 0], 0.017, plaster, 0.026, 8)
}

const covers = ['#415871', '#804e3e', '#5e785e', '#aa8248']
function volumes(b, x, y, z, n, offset) {
  for (let j = 0; j < n; j++) {
    const h = y + j * 0.025,
      u = x + 0.004 * Math.sin(3 * j + offset)
    const hue = covers[(j + offset) % 4]
    b.box(u, h, z, 0.148, 0.025, 0.089, hue, false)
    b.quad(
      [u - 0.067, h + 0.004, z + 0.045],
      [u + 0.067, h + 0.004, z + 0.045],
      [u + 0.067, h + 0.019, z + 0.045],
      [u - 0.067, h + 0.019, z + 0.045],
      paper,
    )
    b.line([u - 0.049, h + 0.026, z - 0.039], [u - 0.049, h + 0.026, z + 0.039], ochre)
  }
}

function shelves(b) {
  b.box(0, 0, -0.07, 0.651, 0.338, 0.016, dark, false)
  for (const s of sides) b.box(s * 0.323, 0, 0, 0.021, 0.347, 0.15, wood, false)
  for (let i = 0; i < 4; i++) {
    b.box(0, i * 0.11, 0, 0.66, 0.016, 0.142, wood, false)
    if (i < 3)
      for (let j = -1; j <= 1; j++)
        volumes(b, j * 0.202, 0.016 + i * 0.11, 0.017, 2 + ((i + j + 1) % 2), i + j + 2)
  }
}

function folio(b) {
  for (const s of sides) {
    const p = (u, z) => [u * 0.114 * s, 0.012 + Math.sin(u * Math.PI) * 0.019 - z * 0.49, z]
    for (let j = 0; j < 4; j++)
      b.quad(p(j / 4, 0), p((j + 1) / 4, 0), p((j + 1) / 4, -0.138), p(j / 4, -0.138), paper)
    for (let j = 1; j < 6; j++)
      for (let i = 0; i < 4 - (j % 2); i++)
        b.line(p(j / 6, -0.125 + i * 0.027), p(j / 6, -0.104 + i * 0.027), ink)
    b.line(p(0, 0), p(1, 0), ochre)
    b.quad(p(0, 0), p(1, 0), [s * 0.114, 0, 0], [0, 0, 0], stone)
    b.beam([s * 0.038, 0, -0.123], p(0.43, -0.12), 0.009, wood, 0.009, 4)
  }
}

function bookStall(b) {
  for (const s of sides) {
    for (const z of [-0.286, 0.159]) {
      post(b, s * 0.365, z, 0.519, wood)
      b.beam([s * 0.365, 0.368, z], [s * 0.267, 0.466, z], 0.011, wood, 0.018, 4)
    }
    b.box(s * 0.365, 0.466, -0.067, 0.036, 0.032, 0.515, wood, false)
    b.beam([s * 0.365, 0.476, -0.069], [s * 0.365, 0.608, -0.069], 0.014, wood)
    b.box(s * 0.175, 0.023, -0.301, 0.29, 0.288, 0.009, wood, dark)
    for (let i = 0; i < 2; i++) {
      const y = 0.119 + i * 0.108
      b.box(s * 0.175, y, -0.31, 0.312, 0.019, 0.018, dark, false)
    }
    b.box(0, 0.443, s > 0 ? 0.159 : -0.286, 0.787, 0.039, 0.036, wood, false)
  }
  b.part('roof', () => {
    const p = (i, j) => {
      const x = i / 5,
        z = j / 4
      return [x * 0.444, 0.498 + 0.129 * (1 - z * z) - 0.023 * (1 - x * x), -0.071 + 0.347 * z]
    }
    for (let i = -5; i < 5; i++) {
      for (let j = -4; j < 4; j++) {
        b.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), i % 2 ? '#627e82' : '#537175')
        if (!(i % 2)) b.line(p(i, j), p(i, j + 1), '#435959')
      }
      const [x, y, z] = p(i, 4),
        [u, v] = p(i + 1, 4)
      b.quad([x, y, z], [u, v, z], [u, v - 0.069, z], [x, y - 0.069, z], jade)
      b.line([x, y - 0.052, z + 0.001], [u, v - 0.052, z + 0.001], ochre)
    }
    for (const s of sides)
      for (let j = -4; j < 4; j++) b.beam(p(5 * s, j), p(5 * s, j + 1), 0.009, wood, 0.01, 4)
    for (const j of [-4, 0, 4])
      for (let i = -5; i < 5; i++) b.beam(p(i, j), p(i + 1, j), 0.011, wood, 0.011, 5)
    for (const s of sides)
      for (let j = -4; j < 4; j++) b.beam(p(4 * s, j), p(4 * s, j + 1), 0.009, wood, 0.009, 4)
  })
  b.beam([0.369, 0.465, 0.151], [0.369, 0.465, 0.242], 0.007, dark)
  lantern(b, 0.369, 0.442, 0.223, 0.64)
}

function bookDisplay(b, v) {
  b.at(0, 0, -0.214, 0, 1, () => shelves(b))
  b.at(0, 0, 0.24, 0, 1, () => {
    table(b, 0.727, 0.201, 0.162)
    volumes(b, -0.237, 0.162, 0, 3, 2)
    volumes(b, 0.263, 0.162, 0.007, v === 1 ? 2 : 4, 0)
    if (v !== 1) b.at(0, 0.162, 0.067, 0, 1, () => folio(b))
    else {
      b.box(-0.011, 0.162, 0, 0.24, 0.018, 0.155, dark)
      for (let j = -5; j <= 5; j++)
        for (let k = 0; k < 4; k++) {
          const x = -0.01 + j * 0.019,
            z = k * 0.031 - 0.059
          b.line([x, 0.182, z], [x + 0.005, 0.182, z + 0.022], ochre)
        }
      for (let j = 0; j < 4; j++) {
        const x = 0.149 + 0.006 * j
        b.beam([x, 0.172, -0.035], [x + (j - 1) * 0.022, 0.314 + 0.017 * (j % 2), -0.037], 0.003, ochre)
      }
      b.beam([0.162, 0.162, -0.038], [0.162, 0.24, -0.038], 0.027, jade, 0.028, 9)
    }
  })
}

// Fan-shaped sprays on a gnarled pine kept in a celadon basin.
function basin(b) {
  b.beam([0, 0, 0], [0, 0.102, 0], 0.049, '#457872', 0.086, 10)
  b.beam([0, 0.099, 0], [0, 0.117, 0], 0.093, '#709083', 0.093, 10)
  b.beam([0, 0.117, 0], [0, 0.118, 0], 0.078, '#5c4833', 0.078, 10)
  const stem = [
    [0, 0.115, 0],
    [-0.031, 0.198, 0.008],
    [0.011, 0.263, 0],
    [-0.024, 0.366, -0.034],
  ]
  for (let j = 1; j < 4; j++) b.beam(stem[j - 1], stem[j], 0.022 - 0.004 * j, dark, 0.018 - 0.004 * j, 6)
  for (let j = 0; j < 6; j++) {
    const x = 0.107 * Math.cos(2.39 * j),
      z = 0.067 * Math.sin(2.39 * j),
      y = 0.212 + j * 0.03
    b.beam(stem[1 + Math.floor(j / 2)], [x, y, z], 0.009, wood, 0.005, 5)
    for (let k = 0; k < (b.scale < 0.4 ? 2 : 3); k++)
      b.ball(
        x + 0.036 * Math.sin(k * 2.1),
        y - k * 0.009,
        z + 0.03 * Math.cos(k * 2.1),
        0.057,
        0.033,
        0.048,
        ['#476845', '#57754a', '#749054'][k],
        0.2,
      )
  }
}

// The changing waist and shoulder widths follow the seven-string soundboard.
function zither(b, v) {
  const profile = [
    [-0.25, 0.027],
    [-0.208, 0.038],
    [-0.163, 0.032],
    [-0.151, 0.041],
    [0.098, 0.053],
    [0.116, 0.042],
    [0.151, 0.049],
    [0.175, 0.061],
    [0.237, 0.055],
  ]
  const p = (j, s, y) => [profile[j][0], y, s * profile[j][1]]
  for (let i = 1; i < profile.length; i++) {
    b.quad(
      p(i - 1, -1, 0.033),
      p(i, -1, 0.033),
      p(i, 1, 0.033),
      p(i - 1, 1, 0.033),
      v === 2 ? '#472526' : '#372826',
    )
    for (const s of sides)
      b.quad(p(i - 1, s, 0.006), p(i, s, 0.006), p(i, s, 0.033), p(i - 1, s, 0.033), s > 0 ? '#723021' : dark)
  }
  for (const j of [0, profile.length - 1])
    b.quad(p(j, -1, 0.006), p(j, -1, 0.033), p(j, 1, 0.033), p(j, 1, 0.006), dark)
  for (const s of sides) {
    b.box(s * 0.156, 0, 0, 0.027, 0.007, 0.095, red, false)
    b.box(s * 0.211, 0.032, 0, 0.008, 0.009, 0.078, wood, false)
  }
  for (let j = -3; j <= 3; j++)
    b.line([-0.211, 0.042, j * 0.006], [0.211, 0.042, j * 0.009], j % 2 ? '#aa865d' : '#cab07c')
  for (let j = -6; j <= 6; j++) {
    const u = 0.218 * Math.sin(j * 0.17)
    b.line([u, 0.034, 0.029], [u + 0.005, 0.034, 0.029], paper)
  }
}

function blind(b, x, y, w, h) {
  b.part('finish', () => {
    b.box(x, y - h, 0, w, h, 0.01, '#b8985d', false)
    for (let j = 0.007; j < h; j += 0.014)
      b.line([x - w / 2, y - j, 0.006], [x + w / 2, y - j, 0.006], '#91673e')
    for (const s of sides) b.line([x + w * 0.35 * s, y, 0.007], [x + w * 0.35 * s, y - h, 0.007], wood)
    b.beam([x - w / 2 - 0.009, y - h, 0], [x + w / 2 + 0.009, y - h, 0], 0.016, '#d8ae66', 0.016, 7)
  })
}

function musicRoom(b, v, night) {
  const x = v === 0 ? -0.093 : 0
  if (v === 1) {
    for (const s of sides) {
      b.at(0, 0, 0.093, 0, 1, () => blind(b, 0.251 * s, 0.369, 0.165, s < 0 ? 0.189 : 0.257))
      // Lacquered instrument cases in a wooden rack behind the blinds.
      b.box(s * 0.235, 0.009, -0.191, 0.082, 0.045, 0.088, wood, false)
      b.box(s * 0.235, 0.053, -0.191, 0.058, 0.231, 0.048, '#4b2b29', false)
      b.box(s * 0.235, 0.276, -0.191, 0.039, 0.075, 0.038, wood, false)
      for (const y of [0.116, 0.241]) b.box(s * 0.235, y, -0.191, 0.059, 0.017, 0.049, ochre, false)
    }
    b.at(0, 0, 0.094, 0, 1, () => blind(b, 0, 0.369, 0.304, 0.055))
  }
  b.at(x, 0, 0, 0, 1, () => roundWindow(b, 0.184, -0.319, night))
  if (v !== 1) for (const s of sides) hangingScroll(b, x + s * (v === 0 ? 0.184 : 0.238))
  b.part('finish', () => {
    b.at(x, 0, 0.237, v === 1 ? 0.117 : 0, 1, () => {
      table(b, 0.55, 0.153, 0.164, v === 2 ? red : wood)
      b.at(0, 0.164, 0, 0, 1, () => zither(b, v))
      b.at(0, 0, -0.15, 0, 1, () => table(b, 0.167, 0.101, 0.087))
    })
    if (v === 0) b.at(0.317, 0, 0.194, 0, 0.76, () => basin(b))
    else {
      const u = v === 1 ? -0.351 : 0.364
      b.beam([u, 0, 0.242], [u, 0.156, 0.242], 0.048, dark, 0.032, 8)
      b.box(u, 0.153, 0.242, 0.113, 0.015, 0.111, wood)
      b.ball(u, 0.198, 0.242, 0.045, 0.033, 0.043, '#758c77')
      b.beam([u, 0.218, 0.242], [u, 0.235, 0.242], 0.043, ochre, 0.021, 9)
      b.ball(u, 0.239, 0.242, 0.009, 0.014, 0.009, ochre)
    }
  })
}

const match = [
  [4, 4],
  [3, 5],
  [4, 6],
  [5, 5],
  [4, 5],
  [3, 4],
  [5, 3],
  [6, 4],
  [4, 8],
  [2, 5],
  [15, 4],
  [14, 15],
  [15, 14],
  [15, 15],
  [14, 14],
  [13, 15],
  [10, 8],
  [11, 9],
  [5, 14],
  [9, 9],
]
function board(b) {
  b.box(0, 0, 0, 0.285, 0.045, 0.285, '#ca8e49', dark)
  b.box(0, 0.044, 0, 0.289, 0.009, 0.289, '#dcb772', '#805132')
  const unit = 0.014
  for (let i = -9; i <= 9; i++) {
    b.line([unit * i, 0.054, -0.126], [unit * i, 0.054, 0.126], '#97622f')
    b.line([-0.126, 0.054, unit * i], [0.126, 0.054, unit * i], '#97622f')
  }
  for (const [j, [u, v]] of match.entries())
    b.ball((u - 9) * unit, 0.056, (v - 9) * unit, 0.007, 0.0048, 0.007, j % 2 ? '#f5ecd9' : '#393536', 0)
}
function chessTable(b, v) {
  for (const s of sides) {
    b.at(s * 0.274, 0, 0.183, 0, 1, () => {
      if (v === 0) {
        b.beam([0, 0, 0], [0, 0.081, 0], 0.049, ash, 0.037, 8)
        b.beam([0, 0.081, 0], [0, 0.105, 0], 0.067, stone, 0.067, 8)
      } else table(b, 0.107, 0.121, 0.093)
    })
    const x = -s * 0.183,
      z = 0.181 + s * 0.091
    b.ball(x, 0.146, z, 0.036, 0.035, 0.036, dark)
    b.beam([x, 0.159, z], [x, 0.168, z], 0.034, wood, 0.035, 9)
    b.beam([x, 0.168, z], [x, 0.169, z], 0.029, s > 0 ? '#e8dec9' : ink, 0.029, 9)
  }
  b.at(0, 0, 0.179, 0, 1, () => {
    table(b, 0.447, 0.305, 0.119, v === 0 ? ash : wood)
    b.at(0, 0.119, 0, 0, 1, () => board(b))
  })
}

function courtyard(b) {
  // Freestanding screen with a hollow circular opening, slate saddle and
  // raised coping. Build the plaster in strips around the opening.
  b.at(0, 0, -0.287, 0, 1, () => {
    b.part('wall', () => {
      b.box(0, 0, 0, 0.799, 0.067, 0.079, ash)
      for (let i = 0; i < 32; i++) {
        const p = (j, outer, z) => {
          const a = (j * TAU) / 32,
            u = Math.cos(a),
            v = Math.sin(a)
          const t = outer ? 1 / Math.max(Math.abs(u), Math.abs(v)) : 1
          return [t * u * (outer ? 0.392 : 0.128), 0.22 + t * v * (outer ? 0.162 : 0.128), z]
        }
        for (const s of sides) {
          const z = s * 0.029
          b.quad(p(i, false, z), p(i, true, z), p(i + 1, true, z), p(i + 1, false, z), plaster)
          b.line(p(i, false, z), p(i + 1, false, z), dark)
        }
        b.quad(p(i, false, -0.029), p(i, false, 0.029), p(i + 1, false, 0.029), p(i + 1, false, -0.029), ash)
      }
    })
    for (const s of sides) {
      post(b, 0.39 * s, 0, 0.391, wood)
      // Ink bamboo on both faces of the screen.
      for (const u of sides)
        b.at(s * 0.248, 0, u * 0.031, u === 1 ? 0 : Math.PI, 1, () => {
          b.part('finish', () => {
            const v = (i) => [0.039 * s * Math.sin(i * 0.77 - 0.75), 0.071 + i * 0.044, 0]
            b.path(
              Array.from({ length: 7 }, (_, i) => v(i)),
              jade,
            )
            for (let i = 1; i <= 5; i++) {
              const [x, y] = v(i)
              const d = i % 2 ? 1 : -1
              for (let j = 0; j < 4; j++) {
                const dx = d * (0.031 + 0.014 * j),
                  dy = 0.06 - 0.029 * j
                b.tri(
                  [x, y, 0],
                  [x + dx * 0.52, y + dy * 0.52 + 0.013, 0],
                  [x + dx, y + dy, 0],
                  j % 2 ? '#728061' : '#576c57',
                )
              }
            }
          })
        })
    }
    roof(b, 0.379, 0.887, 0.201, 0.092, 0.766, slate)
  })
  b.at(-0.315, 0, -0.033, -0.114, 0.758, () => basin(b))
  b.at(0.318, 0, -0.097, 0, 0.549, () => basin(b))
  lantern(b, 0.318, 0.36, -0.219, 0.61)
}

// Shallow enamel basin with a clipped pine on a table-top stand.
function teaStand(b, x) {
  b.at(x, 0, 0.192, 0, 1, () => {
    table(b, 0.141, 0.133, 0.164, dark)
    b.at(0, 0.164, 0, 0, 0.367, () => basin(b))
  })
}

function bookSign(b) {
  b.part('finish', () => {
    const x = -0.396
    b.beam([x, 0, 0.238], [x, 0.582, 0.238], 0.011, dark, 0.01, 6)
    b.beam([x, 0.529, 0.233], [x, 0.529, 0.464], 0.011, wood, 0.01, 6)
    b.box(x, 0.014, 0.238, 0.053, 0.057, 0.056, ash)
    b.at(x, 0.507, 0.356, -0.126, 1, () => {
      const p = (u, v, d = 0) => [d + 0.026 * v * v - 0.015 * Math.cos(u * 2) * v, -0.284 * v, 0.081 * u]
      for (let j = 0; j < 5; j++) {
        const a = j / 5,
          c = (j + 1) / 5
        b.quad(p(-1, a), p(1, a), p(1, c), p(-1, c), '#955039')
        for (const s of sides) b.line(p(s * 0.793, a), p(s * 0.793, c), ochre)
      }
      for (const s of sides) {
        b.line(p(s * 0.829, 0), [0, 0.026, s * 0.066], dark)
        b.line(p(-0.78, s < 0 ? 0.139 : 0.896), p(0.78, s < 0 ? 0.139 : 0.896), ochre)
        b.path([p(0, 0.371), p(s * 0.562, 0.305), p(s * 0.562, 0.61), p(0, 0.686)], paper)
      }
      b.line(p(0, 0.372), p(0, 0.678), paper)
    })
    for (let j = 0; j < 4; j++) b.box(x, 0.088 + 0.013 * j, 0.238, 0.024, 0.007, 0.024, ochre, false)
  })
}

function chessHall(b, night) {
  // A framed game record for the audience, with two partly opened panels.
  b.part('finish', () => {
    b.box(0, 0.05, -0.205, 0.356, 0.304, 0.027, dark)
    b.box(0, 0.064, -0.189, 0.324, 0.279, 0.016, '#cc9b65')
    for (let j = -9; j <= 9; j++) {
      b.line([j * 0.013, 0.087, -0.178], [j * 0.013, 0.321, -0.178], wood)
      b.line([-0.117, 0.204 + j * 0.013, -0.178], [0.117, 0.204 + j * 0.013, -0.178], wood)
    }
    for (const [i, [u, v]] of match.entries())
      b.ball((u - 9) * 0.013, 0.204 + (v - 9) * 0.013, -0.174, 0.0065, 0.0065, 0.004, i % 2 ? paper : ink)
    for (const s of sides) {
      b.box(0.129 * s, 0, -0.209, 0.027, 0.09, 0.028, wood, false)
      b.at(0.251 * s, 0, -0.142, -s * 0.698, 1, () => {
        b.box(0, 0, 0, 0.183, 0.362, 0.012, '#78412e', false)
        lattice(b, 0, 0.009, 0.138, 0.395, night)
      })
    }
  })
}

function hangingScroll(b, x) {
  b.part('finish', () => {
    b.at(x, 0, -0.293, 0, 1, () => {
      b.box(0, 0.035, 0, 0.107, 0.292, 0.009, jade, false)
      b.box(0, 0.079, 0.004, 0.086, 0.201, 0.007, paper, false)
      for (const y of [0.038, 0.328]) b.beam([-0.069, y, 0], [0.069, y, 0], 0.008, wood, 0.008, 6)
      b.path(
        [
          [-0.045, 0.327, 0],
          [0, 0.366, 0],
          [0.045, 0.327, 0],
        ],
        dark,
      )
      b.path(
        [
          [-0.023, 0.081, 0.009],
          [0.007, 0.148, 0.009],
          [-0.013, 0.214, 0.009],
          [0.023, 0.268, 0.009],
        ],
        ink,
      )
      for (let i = 0; i < 5; i++) {
        const s = i % 2 ? 1 : -1,
          y = 0.13 + 0.024 * i
        b.tri([0, y, 0.009], [0, y + 0.011, 0.009], [0.042 * s, y + 0.029, 0.009], jade)
      }
      b.box(0.027, 0.091, 0.008, 0.017, 0.021, 0.005, red, false)
    })
  })
}

export function literatiHouse(b, t, v, night) {
  const books = t === 'bookshop',
    qin = t === 'qinHouse',
    chess = t === 'chess'
  if (!books && !qin && !chess) return false
  const fixed = b.fixedTile
  b.fixedTile = true
  dais(b)
  b.at(0, 0.063, 0, 0, 1, () => {
    if (books && v === 0) bookStall(b)
    else if (chess && v === 0) courtyard(b)
    else {
      const narrow = qin && v === 0
      const h = v === 2 ? 0.401 : 0.414
      const tile = books ? '#516a74' : qin ? '#537874' : '#576957'
      b.at(narrow ? -0.084 : 0, 0, -0.124, 0, 1, () => {
        timber(b, night, narrow ? 0.516 : 0.707, 0.421, h, v === 2 ? red : wood)
        roof(
          b,
          h,
          narrow ? 0.715 : 0.887,
          0.644,
          v === 2 ? 0.14 : 0.205,
          v === 2 ? 0 : books ? 0.539 : qin ? 0.301 : 0.473,
          tile,
        )
        if (v === 2) b.at(0, h + 0.058, 0, 0, 1, () => upperHall(b, t, night))
        if (chess && v === 1) {
          // Short side galleries frame the playing table without hiding it.
          for (const s of sides) {
            post(b, s * 0.383, 0.464, 0.346, wood)
            b.beam([s * 0.383, 0.339, 0.464], [s * 0.353, 0.39, 0.181], 0.019, wood, 0.018, 5)
            b.at(s * 0.362, 0, 0.353, halfTurn, 1, () => rail(b, 0.216, 0, 0, 0.077))
            b.part('roof', () =>
              b.finish(3, () => {
                const p = (j, k) => [
                  s * (0.261 + j * 0.022),
                  0.428 - 0.077 * k + 0.032 * Math.sin((j * Math.PI) / 9),
                  0.153 + 0.351 * k,
                ]
                for (let j = 0; j < 9; j++) {
                  b.quad(p(j, 0), p(j + 1, 0), p(j + 1, 1), p(j, 1), tile, j % 2 ? 1 : 0.81)
                  if (j % 2 === 0) b.line(p(j, 0), p(j, 1), slate)
                }
                b.box(s * 0.36, 0.327, 0.496, 0.212, 0.027, 0.029, wood, false)
                for (const j of [0, 9]) b.beam(p(j, 0), p(j, 1), 0.009, slate, 0.013, 5)
              }),
            )
          }
          lantern(b, -0.326, 0.333, 0.494, 0.489)
          b.at(0, 0, 0.144, 0, 1, () => rail(b, 0.694, 0, 0, 0.084))
          b.part('finish', () => b.at(0, 0, -0.055, 0, 1, () => teaTable(b)))
        }
        if (!(chess && v === 1)) {
          for (const s of v === 1 ? [1] : sides) {
            const x = s * (narrow ? 0.201 : 0.317)
            b.box(x, h - 0.02, 0.243, 0.022, 0.019, 0.097, dark, false)
            lantern(b, x, h - 0.037, 0.258, 0.611)
          }
        }
      })
    }
    if (books) {
      if (v !== 0) bookSign(b)
      b.part('finish', () => bookDisplay(b, v))
    }
    if (qin) musicRoom(b, v, night)
    if (chess) {
      if (v === 2) chessHall(b, night)
      b.part('finish', () => chessTable(b, v))
    }
  })
  b.fixedTile = fixed
  return true
}
