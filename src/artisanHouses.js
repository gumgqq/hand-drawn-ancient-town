import { floor, lantern, rail, roof } from './craft.js'
import { TAU, tone } from './ink.js'

const wood = '#905437',
  dark = '#633723',
  pine = '#bc8853',
  sap = '#e0b673'
const iron = '#464345',
  edge = '#88837a',
  ash = '#948476',
  brick = '#884e39'
const paper = '#f4e4bc',
  bone = '#d9bf8d',
  stone = '#baa989'
const sides = [-1, 1]

// Work from a common yard level. Leave room for the shop's tools between the
// timber frame and the street. All positions are in the unbent plot frame.
function yard(b, flagstone) {
  b.part('base', () => {
    b.box(0, 0.004, 0, 0.936, 0.044, 0.896, flagstone ? '#af9e85' : '#bfaa82', '#897052', 5)
    b.box(0, 0.002, 0.458, 0.248, 0.022, 0.054, stone, '#8a7960')
    if (flagstone)
      for (let j = 0; j < 4; j++) {
        const z = 0.01 + j * 0.106
        b.line([-0.456, 0.049, z], [0.456, 0.049, z], '#958571')
        for (let i = -1; i <= 1; i++) {
          const x = i * 0.264 + (j % 2 ? 0.08 : -0.052)
          b.line([x, 0.049, z], [x, 0.049, z + 0.106], '#968773')
        }
      }
  })
}

// Paired barred vents and exposed lintels break up the back and side walls.
function vent(b, night, width, h) {
  const y = h * 0.348,
    tall = h * 0.343
  b.box(0, y - 0.013, 0, width + 0.018, tall + 0.023, 0.021, dark, false)
  b.finish(2, () => b.box(0, y, 0.011, width, tall, 0.006, tone(night, '#81654b', '#d6ac66'), false))
  b.box(0, y - 0.023, 0, width + 0.054, 0.023, 0.058, wood)
  for (let i = -2; i <= 2; i++) b.box(i * width * 0.17, y, 0.016, 0.009, tall, 0.009, wood, false)
  b.line([-width / 2, y + tall * 0.64, 0.024], [width / 2, y + tall * 0.64, 0.024], pine)
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * width * 0.33
    b.path(
      [
        [x - width * 0.155, y + tall * 0.65, 0.024],
        [x, y + tall * 0.97, 0.024],
        [x + width * 0.155, y + tall * 0.65, 0.024],
      ],
      pine,
    )
  }
}

// Open colonnade or shuttered rear room. Windows face the yard even in
// the shared, very compact lean-to behind the two furnace stacks.
function workshop(b, night, w, d, h, tile, shop = false, loft = false) {
  const x = w / 2 - 0.088,
    z = d / 2 - 0.078
  const front = shop ? z - 0.076 : -z + 0.034
  b.part('post', () => {
    for (const s of sides)
      for (const q of sides) {
        b.box(s * x, 0, z * q, 0.037, h, 0.037, wood)
        b.box(s * x, 0, z * q, 0.056, 0.038, 0.056, ash, false)
        b.box(s * x, h - 0.092, z * q, 0.063, 0.045, 0.074, dark, false)
      }
  })
  b.part('beam', () => {
    for (const s of sides) {
      b.box(0, h - 0.052, s * z, w - 0.089, 0.047, 0.052, dark)
      b.box(s * x, h - 0.045, 0, 0.044, 0.036, d - 0.04, wood, false)
      b.box(s * x, h - 0.066, z, 0.109, 0.024, 0.088, pine, false)
      b.beam([s * x, h - 0.167, z], [s * (x - 0.112), h - 0.051, z], 0.016, dark, 0.018, 4)
    }
  })
  b.part('wall', () => {
    b.box(0, 0, (front - z) / 2, x * 2, h - 0.022, z + front, shop ? paper : '#815039')
    for (const s of sides) {
      b.box(0, 0, s < 0 ? -z : front, x * 2, 0.054, 0.025, shop ? ash : dark, false)
      if (shop) b.box(s * x, 0, front, 0.032, h - 0.042, 0.042, wood, false)
      else b.box(s * x, 0, 0, 0.029, 0.104, z * 2, wood, false)
    }
  })
  b.part('window', () => {
    const panels = shop ? 3 : 2
    for (let j = 0; j < panels; j++) {
      const door = shop && j === 1
      const a = ((j - (panels - 1) / 2) * 2 * x) / panels
      const sill = door ? 0.008 : h * 0.27
      const length = door ? h * 0.788 : h * 0.485
      const span = (1.62 * x) / panels
      b.box(a, sill, front + 0.006, span, length, 0.019, dark)
      if (door) {
        b.line([a, sill, front + 0.017], [a, length, front + 0.017], pine)
        for (const s of sides) b.ball(a + 0.018 * s, h * 0.36, front + 0.017, 0.008, 0.01, 0.006, '#ca9b58')
      } else {
        b.finish(2, () =>
          b.box(
            a,
            sill + 0.016,
            front + 0.017,
            span - 0.036,
            length - 0.032,
            0.005,
            tone(night, '#ae895d', '#ffd993'),
            false,
          ),
        )
        for (let k = -2; k <= 2; k++) {
          const u = a + span * 0.141 * k
          b.line([u, sill + 0.009, front + 0.022], [u, sill + length - 0.009, front + 0.022], dark)
        }
        for (const l of [0.27, 0.73])
          b.line(
            [a - span * 0.43, sill + length * l, front + 0.022],
            [a + span * 0.43, sill + length * l, front + 0.022],
            wood,
          )
      }
      if (j) b.box(a - x / panels, 0, front + 0.018, 0.026, h - 0.037, 0.023, dark, false)
    }
    for (const a of sides) {
      b.at(a * x * 0.446, 0, -z, Math.PI, 1, () => vent(b, night, x * 0.578, h))
      if (shop) b.at(a * x, 0, -0.038, (a * Math.PI) / 2, 1, () => vent(b, night, 0.132, h))
      b.box(a * x * 0.09, 0, -z, 0.024, h - 0.048, 0.035, wood, false)
    }
    b.box(0, h - 0.098, -z, 2 * x, 0.037, 0.052, wood, false)
    for (let i = -4; i <= 4; i++)
      b.line(
        [i * x * 0.21, 0.069, -z - 0.002],
        [i * x * 0.21, h - 0.061, -z - 0.002],
        shop ? '#b6a683' : '#664232',
      )
  })
  b.lamp(0, h * 0.48, front + 0.04, 0.3)
  lantern(b, x - 0.081, h - 0.061, z + 0.052, 0.638)
  if (loft) {
    b.part('beam', () => b.box(0, h - 0.019, 0, w - 0.053, 0.041, d - 0.04, wood))
    b.at(0, h + 0.022, -0.044, 0, 1, () => floor(b, w - 0.227, d - 0.244, 0.328, false, paper, '', night))
    rail(b, w - 0.098, d / 2 - 0.051, h + 0.023)
    h += 0.35
  }
  // A work yard has undecorated ridges even if its shop style would normally add gilded ornaments.
  const style = b.look
  b.look = 0
  const lift = loft ? 0.254 : shop ? 0.214 : w > 0.72 ? 0.18 : 0.136
  roof(b, h, w, d, lift, loft ? 0.439 : shop ? 0.71 : 0.576, tile)
  b.look = style
}

// A run of mortar joints follows each taper. Keep the chimney mouth open
// and turn an iron collar over the soot-dark inner lip.
function hearth(b, night, h) {
  const p = (i, y, r) => [Math.sin((TAU * (i - 0.5)) / 12) * r, y, Math.cos((TAU * (i - 0.5)) / 12) * r]
  const rings = [
    [0, 0.139],
    [0.044, 0.142],
    [0.212, 0.13],
    [0.249, 0.141],
    [0.34, 0.097],
    [0.412, 0.076],
    [h - 0.06, 0.061],
    [h - 0.044, 0.076],
    [h, 0.077],
    [h, 0.051],
    [h - 0.072, 0.049],
  ]
  const colors = [ash, '#955943', brick, '#994f37', '#754131', '#754b39', dark, '#745344', '#a18061', iron]
  b.part('wall', () => {
    for (let j = 0; j < rings.length - 1; j++) {
      const [y, r] = rings[j],
        [Y, R] = rings[j + 1]
      const courses = Math.max(1, Math.round((Y - y) / 0.054))
      for (let i = 0; i < 12; i++) {
        const a = p(i, y, r),
          c = p(i, Y, R)
        b.quad(a, p(i + 1, y, r), p(i + 1, Y, R), c, colors[j], 0.88 + 0.04 * ((i * 7 + j) % 6))
        for (let k = 0; k < courses; k++) {
          const t = k / courses
          const pos = (i, t) => p(i, y + (Y - y) * t, r + (R - r) * t)
          b.line(pos(i, t), pos(i + 1, t), '#624532')
          if ((i + k + j) % 2 === 0) b.line(pos(i, t), pos(i, t + 1 / courses), '#684934')
        }
      }
    }
    b.beam([0, h - 0.082, 0], [0, h - 0.072, 0], 0.051, '#322b29', 0.051, 12)
    for (const [y, r] of [
      [0.219, 0.138],
      [0.362, 0.097],
      [h - 0.089, 0.067],
    ]) {
      for (let i = 0; i < 12; i++)
        b.quad(p(i, y, r), p(i + 1, y, r), p(i + 1, y + 0.012, r), p(i, y + 0.012, r), iron)
    }
  })
  b.part('finish', () => {
    b.box(0, 0.021, 0.139, 0.194, 0.067, 0.128, '#665249')
    b.box(0, 0.079, 0.148, 0.223, 0.021, 0.142, ash)
    const arc = (i, r, z) => [Math.cos((Math.PI * i) / 10) * r, 0.123 + Math.sin((Math.PI * i) / 10) * r, z]
    for (let i = 0; i < 10; i++) {
      b.tri([0, 0.119, 0.14], arc(i, 0.077, 0.14), arc(i + 1, 0.077, 0.14), '#302624')
      b.quad(
        arc(i, 0.075, 0.149),
        arc(i + 1, 0.075, 0.149),
        arc(i + 1, 0.104, 0.147),
        arc(i, 0.104, 0.147),
        i % 2 ? ash : '#a8886d',
      )
      b.quad(
        arc(i, 0.104, 0.147),
        arc(i + 1, 0.104, 0.147),
        arc(i + 1, 0.104, 0.069),
        arc(i, 0.104, 0.069),
        '#754938',
      )
      b.quad(
        arc(i, 0.075, 0.15),
        arc(i + 1, 0.075, 0.15),
        arc(i + 1, 0.075, 0.132),
        arc(i, 0.075, 0.132),
        dark,
      )
    }
    b.box(0, 0.094, 0.135, 0.163, 0.034, 0.012, '#312926', false)
    b.finish(1, () => {
      for (let i = -3; i <= 3; i++) {
        const x = i * 0.019
        const hot = tone(night, '#cd4f23', '#ef6727')
        b.ball(x, 0.108, 0.16, 0.02, 0.017, 0.018, hot, 0.37)
        const crest = 0.042 + 0.032 * Math.cos(i * 1.71) ** 4 - 0.005 * Math.abs(i)
        const knot = (t, w) => [
          x + 0.013 * Math.sin(t * 6 + i) + w * (1 - t * t),
          0.112 + crest * t,
          0.154 + 0.008 * Math.sin(i + t * 5),
        ]
        for (let j = 0; j < 3; j++) {
          const t = j / 4,
            u = (j + 1) / 4
          b.quad(
            knot(t, -0.013),
            knot(t, 0.013),
            knot(u, 0.013),
            knot(u, -0.013),
            j === 0 ? '#ffcc5c' : j === 1 ? '#f4993a' : hot,
          )
        }
        b.tri(knot(0.75, -0.013), knot(0.75, 0.013), knot(1, 0), hot)
        b.ball(
          x + 0.009,
          0.104 + (i % 2) * 0.004,
          0.194,
          0.014,
          0.009,
          0.018,
          i % 2 ? '#522f28' : '#8c4430',
          0.28,
        )
      }
    })
    b.lamp(0, 0.145, 0.196, 0.61)
  })
}

function anvil(b) {
  b.beam([0, 0, 0], [0, 0.1, 0], 0.076, '#73442e', 0.071, 9)
  b.beam([0, 0.079, 0], [0, 0.093, 0], 0.073, iron, 0.073, 9)
  b.box(0, 0.099, 0, 0.137, 0.019, 0.096, iron)
  b.box(0, 0.116, 0, 0.079, 0.055, 0.072, iron, false)
  b.box(0, 0.165, 0, 0.161, 0.034, 0.09, iron)
  b.box(0, 0.199, 0, 0.163, 0.007, 0.089, edge, false)
  b.beam([-0.073, 0.18, 0], [-0.137, 0.191, 0], 0.026, iron, 0.008, 6)
  b.beam([0.031, 0.214, 0], [0.09, 0.21, 0.084], 0.009, pine, 0.008, 6)
  b.box(0.027, 0.206, -0.011, 0.069, 0.036, 0.026, iron)
}

function toolRack(b) {
  for (const s of sides) b.box(s * 0.183, 0, 0, 0.026, 0.281, 0.041, wood)
  for (const y of [0.047, 0.231]) b.box(0, y, 0, 0.398, 0.027, 0.037, dark)
  for (let j = -2; j <= 2; j++) {
    const x = j * 0.071
    b.beam([x, 0.071, 0.026], [x, 0.261, 0.026], 0.009, pine)
    if (j % 2) {
      b.box(x, 0.239, 0.026, 0.052, 0.029, 0.043, iron, false)
    } else {
      b.quad(
        [x - 0.022, 0.247, 0.041],
        [x + 0.022, 0.247, 0.041],
        [x + 0.031, 0.178, 0.051],
        [x - 0.027, 0.183, 0.051],
        iron,
      )
      b.line([x - 0.027, 0.184, 0.051], [x + 0.031, 0.178, 0.051], '#a4aba3')
    }
  }
}

function forge(b, v, night) {
  if (v === 0) {
    b.at(-0.167, 0, -0.08, 0, 1, () => workshop(b, night, 0.572, 0.652, 0.399, '#736760'))
    b.at(0.272, 0, -0.071, -0.23, 1, () => hearth(b, night, 0.772))
  } else {
    b.at(0, 0, -0.212, 0, 1, () =>
      workshop(b, night, 0.868, 0.46, v === 1 ? 0.479 : 0.402, v === 1 ? '#52626a' : '#704f42', v === 1),
    )
    for (const side of v === 2 ? sides : [-1])
      b.at(side * 0.293, 0, 0.19, -0.157 * side, 0.954, () => hearth(b, night, v === 2 ? 0.857 : 0.655))
  }
  b.part('finish', () => {
    b.at(v === 0 ? -0.158 : v === 1 ? 0.073 : 0.021, 0, v === 1 ? 0.146 : 0.307, -0.2, 1, () => anvil(b))
    if (v !== 2) b.at(v === 1 ? 0.213 : -0.135, 0, v === 1 ? 0.356 : -0.123, 0, 1, () => toolRack(b))
    if (v === 0) {
      b.box(0.275, 0, 0.297, 0.219, 0.081, 0.182, '#5f4135')
      for (let i = 0; i < 14; i++)
        b.ball(
          0.199 + 0.035 * (i % 5),
          0.09 + b.rand() * 0.023,
          0.247 + 0.044 * Math.floor(i / 5),
          0.036,
          0.032,
          0.039,
          i % 2 ? '#423938' : iron,
          0.29,
        )
    } else {
      for (let i = 0; i < 4; i++)
        b.box(
          v === 1 ? 0.328 : -0.022,
          0.011 + i * 0.025,
          v === 1 ? 0.163 : 0.033,
          0.168,
          0.019,
          0.061,
          iron,
          '#72665b',
        )
    }
  })
}

function trestle(b, w) {
  for (const s of sides) {
    for (const f of sides)
      b.beam([s * w * 0.344, 0.009, f * 0.077], [s * w * 0.344, 0.143, -f * 0.062], 0.017, wood, 0.017, 4)
    b.box(s * w * 0.344, 0.124, 0, 0.044, 0.027, 0.177, dark)
  }
  b.box(0, 0.061, 0, w * 0.76, 0.021, 0.024, pine, false)
  b.box(0, 0.148, 0, w, 0.039, 0.139, pine)
  for (const x of sides) b.box(x * w * 0.49, 0.149, 0, 0.008, 0.036, 0.136, sap, false)
}

function logPile(b) {
  for (const z of [-0.132, 0.122]) {
    const loop = [
      [-0.143, 0.047],
      [-0.035, 0.233],
      [0, 0.256],
      [0.035, 0.233],
      [0.143, 0.047],
      [0.122, 0.005],
      [-0.122, 0.005],
      [-0.143, 0.047],
    ]
    for (let i = 1; i < loop.length; i++)
      b.beam([...loop[i - 1], z], [...loop[i], z], 0.008, '#b99b65', 0.008, 5)
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3 - j; i++) {
      const x = (i + j * 0.5 - 1) * 0.093,
        y = 0.049 + j * 0.079,
        z = 0.253 - 0.017 * ((i + 2 * j) % 3)
      b.beam([x, y, -0.247], [x, y, z], 0.049, i % 2 ? wood : dark, 0.046, 9)
      b.beam([x, y, z], [x, y, z + 0.004], 0.039, sap, 0.038, 9)
      b.beam([x, y, -0.247], [x, y, -0.25], 0.039, sap, 0.039, 9)
      for (let k = 0; k < 8; k++) {
        const pt = (k) => [
          x + Math.cos((k * TAU) / 8) * 0.022,
          y + Math.sin((k * TAU) / 8) * 0.024,
          z + 0.005,
        ]
        b.line(pt(k), pt(k + 1), '#a86d3e')
      }
    }
}

function curls(b, x, z) {
  for (let i = 0; i < 11; i++) {
    const r = 0.011 + 0.012 * b.rand(),
      u = x + 0.128 * (b.rand() - 0.5),
      v = z + 0.091 * (b.rand() - 0.5)
    const p = (j, offset) => [
      u + r * Math.cos(j * 0.726 + i),
      0.006 + (1 + Math.sin(j * 0.726 + i)) * r,
      v + offset + 0.002 * j,
    ]
    for (let j = 0; j < 7; j++) b.quad(p(j, 0), p(j, 0.008), p(j + 1, 0.008), p(j + 1, 0), i % 2 ? sap : pine)
  }
}
function wheel(b, r) {
  const p = (i, d, z) => [Math.cos((TAU * i) / 24) * r * d, Math.sin((TAU * i) / 24) * r * d, z]
  for (let i = 0; i < 24; i++) {
    const j = i + 1
    b.quad(p(i, 1, -0.022), p(j, 1, -0.022), p(j, 1, 0.022), p(i, 1, 0.022), iron)
    b.quad(p(i, 0.855, -0.022), p(j, 0.855, -0.022), p(j, 0.855, 0.022), p(i, 0.855, 0.022), dark)
    for (const s of sides) {
      const z = s * 0.022
      b.quad(p(i, 1, z), p(j, 1, z), p(j, 0.855, z), p(i, 0.855, z), i % 3 === 0 ? '#a36539' : pine)
      b.line(p(i, 1, z), p(j, 1, z), iron)
    }
    if (i % 2 === 0) b.beam(p(i, 0.18, 0), p(i, 0.88, 0), 0.011, wood, 0.008, 4)
  }
  b.beam([0, 0, -0.041], [0, 0, 0.041], r * 0.217, wood, r * 0.21, 10)
  for (const s of sides) b.beam([0, 0, s * 0.042], [0, 0, s * 0.056], r * 0.126, iron, r * 0.109, 8)
}

function joinery(b, v, night) {
  if (v === 0) {
    b.at(-0.143, 0, -0.126, 0, 1, () => workshop(b, night, 0.579, 0.593, 0.412, '#a37749'))
    b.part('finish', () => {
      curls(b, -0.291, 0.336)
      b.at(0.281, 0, -0.115, 0, 1, () => logPile(b))
      b.at(-0.03, 0, 0.307, -0.085, 1, () => {
        trestle(b, 0.691)
        for (const s of sides) b.box(s * 0.128, 0.186, 0, 0.016, 0.149, 0.022, wood, false)
        b.box(0, 0.261, 0, 0.307, 0.018, 0.021, pine)
        b.box(0, 0.198, 0, 0.257, 0.024, 0.007, iron, false)
        b.line([-0.132, 0.333, 0], [0.132, 0.333, 0], pine)
        for (let i = 0; i < 8; i++)
          b.tri(
            [i * 0.029 - 0.116, 0.2, 0.004],
            [i * 0.029 - 0.094, 0.2, 0.004],
            [i * 0.029 - 0.112, 0.19, 0.004],
            edge,
          )
      })
    })
  } else if (v === 1) {
    b.at(0, 0, -0.204, 0, 1, () => workshop(b, night, 0.867, 0.439, 0.476, '#647069', true))
    b.part('finish', () => {
      curls(b, 0.036, 0.352)
      // Trial-fit a scaled timber frame with projecting tenons.
      b.at(-0.143, 0, 0.258, 0, 1, () => {
        trestle(b, 0.536)
        for (const s of sides) {
          for (const f of sides) b.box(s * 0.186, 0.187, f * 0.056, 0.029, 0.251, 0.024, wood)
          b.box(s * 0.186, 0.386, 0, 0.041, 0.03, 0.218, dark)
          b.box(0, 0.397, s * 0.056, 0.486, 0.026, 0.023, pine)
          b.box(0, 0.417, s * 0.056, 0.03, 0.106, 0.026, wood)
          for (const f of sides)
            b.beam([f * 0.249, 0.4, s * 0.056], [0, 0.512, s * 0.056], 0.017, pine, 0.017, 4)
        }
        b.box(0, 0.503, 0, 0.034, 0.026, 0.202, dark)
      })
      for (let i = 0; i < 5; i++) b.box(0.307, i * 0.037, 0.173, 0.157, 0.036, 0.386, i % 2 ? sap : pine)
      b.box(0.305, 0.183, 0.131, 0.069, 0.047, 0.151, dark)
      b.box(0.305, 0.212, 0.138, 0.128, 0.014, 0.019, pine, false)
      b.beam([0.306, 0.205, 0.142], [0.306, 0.276, 0.123], 0.022, iron, 0.014, 4)
      for (const z of [0.057, 0.289]) {
        b.box(0.307, 0.004, z, 0.16, 0.182, 0.014, '#815331', false)
        b.line([0.228, 0.187, z], [0.386, 0.187, z], bone)
      }
    })
  } else {
    b.at(0.087, 0, -0.207, 0, 1, () => workshop(b, night, 0.709, 0.455, 0.491, '#617077'))
    b.part('finish', () => {
      curls(b, -0.052, 0.299)
      b.at(-0.334, 0, -0.114, 0, 0.74, () => logPile(b))
      for (const s of sides) {
        const x = s * 0.226 + 0.009
        const r = s === 1 ? 0.139 : 0.189
        b.box(x, 0, 0.263, 0.248, 0.032, 0.122, wood)
        b.box(x, 0, 0.229, 0.033, r + 0.056, 0.034, dark)
        b.at(x, r + 0.028, 0.297, s * 0.147, 1, () => wheel(b, r))
      }
      b.at(0.195, 0.15, 0.105, 0, 1, () => wheel(b, 0.15))
      for (let i = 0; i < 4; i++)
        b.beam([-0.143, 0.012 + i * 0.013, 0.417], [0.259, 0.012 + i * 0.013, 0.417], 0.01, pine, 0.009, 6)
    })
  }
}

function dryingRack(b, w, count) {
  for (const s of sides) {
    const x = (s * w) / 2
    b.box(x, 0, 0, 0.039, 0.03, 0.146, wood)
    b.beam([x, 0, 0], [x, 0.413, 0], 0.012, pine, 0.01, 6)
  }
  b.beam([-w / 2 - 0.02, 0.37, 0], [w / 2 + 0.02, 0.37, 0], 0.011, wood, 0.009, 6)
  for (let i = 0; i < count; i++) {
    const width = w / count
    const x = (i + 0.5) * width - w / 2
    const point = (u, t) => {
      const curl = Math.sin(5 * u + i) * t
      return [
        x + width * u,
        0.376 - (0.236 + 0.016 * (i % 3)) * t + 0.006 * curl,
        0.014 + t * t * 0.034 + 0.015 * curl,
      ]
    }
    for (let j = 0; j < 6; j++) {
      const l = (j - 3) * 0.139,
        r = (j - 2) * 0.139
      for (let k = 0; k < 3; k++)
        b.quad(
          point(l, k / 3),
          point(r, k / 3),
          point(r, (k + 1) / 3),
          point(l, (k + 1) / 3),
          i % 2 ? '#f4e7be' : '#efe2c4',
          1 - (j % 3) * 0.039,
        )
      b.line(point(l, 1), point(r, 1), bone)
    }
    b.box(x, 0.363, 0, 0.036, 0.028, 0.035, dark, false)
    // Slight deckle, with short strands still visible in the hanging sheets.
    for (let j = -2; j <= 2; j++) {
      const p = point(0.141 * j, 0.998)
      b.line(p, [p[0] + 0.006, p[1] - 0.007 + 0.004 * Math.sin(i + j), p[2] + 0.002], bone)
    }
  }
}

function vat(b) {
  b.box(0, 0, 0, 0.443, 0.142, 0.25, wood)
  for (const s of sides) {
    b.box(0, 0.134, s * 0.137, 0.501, 0.032, 0.03, pine)
    b.box(s * 0.227, 0.134, 0, 0.033, 0.031, 0.338, pine)
    b.box(s * 0.196, 0, 0.128, 0.022, 0.134, 0.026, dark)
  }
  b.finish(4, () => b.box(0, 0.14, 0, 0.432, 0.005, 0.245, '#91a48d', false))
  for (const s of sides) {
    b.beam([-0.159, 0.148, s * 0.093], [0.162, 0.267, s * 0.093], 0.011, wood, 0.011, 5)
    b.beam(
      [s * 0.159, 0.207 + s * 0.058, -0.119],
      [s * 0.159, 0.207 + s * 0.058, 0.119],
      0.014,
      pine,
      0.014,
      6,
    )
  }
  const pt = (x, z) => [x, 0.207 + 0.369 * x, z]
  b.quad(pt(-0.16, -0.092), pt(-0.16, 0.092), pt(0.16, 0.092), pt(0.16, -0.092), '#ece4ba')
  for (let i = -5; i <= 5; i++) b.line(pt(i * 0.026, -0.089), pt(i * 0.026, 0.089), '#bca977')
  for (let j = -2; j <= 2; j++) b.line([j * 0.073, 0.013, 0.126], [j * 0.073, 0.132, 0.126], dark)
}
function stock(b) {
  for (let i = 0; i < 6; i++) b.box(0, 0.019 * i, 0, 0.194, 0.018, 0.162, i % 2 ? bone : paper, '#b89f72')
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3 - j; i++) {
      const z = (i + j / 2 - 1) * 0.05,
        y = 0.14 + j * 0.043
      b.beam([-0.102, y, z], [0.102, y, z], 0.024, paper, 0.024, 8)
      b.beam([-0.009, y, z], [0.009, y, z], 0.025, '#98543c', 0.025, 8)
      for (const s of sides) b.beam([s * 0.101, y, z], [s * 0.104, y, z], 0.01, '#a68958', 0.01, 6)
    }
}

function papermaker(b, v, night) {
  if (v === 0) {
    b.at(0, 0, -0.175, 0, 1, () => workshop(b, night, 0.838, 0.493, 0.392, '#a28157'))
    b.part('finish', () => {
      b.at(-0.136, 0, 0.234, 0, 1, () => vat(b))
      b.at(0.291, 0, 0.267, -Math.PI / 2, 0.93, () => stock(b))
      for (let j = -3; j <= 3; j++)
        b.beam(
          [0.311 + j * 0.017, 0, 0.094],
          [0.309 + j * 0.024, 0.308 + 0.022 * Math.cos(j * 3), 0.034],
          0.011,
          j % 2 ? sap : pine,
        )
    })
  } else if (v === 1) {
    b.at(-0.132, 0, -0.19, 0, 1, () => workshop(b, night, 0.622, 0.458, 0.383, '#53746c', true))
    b.part('finish', () => {
      b.at(0, 0, 0.275, -0.099, 1, () => dryingRack(b, 0.793, 4))
      b.at(0.303, 0, -0.121, Math.PI / 2, 1, () => dryingRack(b, 0.474, 2))
      b.at(-0.281, 0, 0.097, 0, 0.7, () => stock(b))
    })
  } else {
    b.at(0, 0, -0.141, 0, 1, () => workshop(b, night, 0.851, 0.548, 0.386, '#535f75', true, true))
    b.part('finish', () => {
      b.at(-0.194, 0, 0.311, 0, 1, () => dryingRack(b, 0.394, 2))
      b.at(0.226, 0, 0.26, -Math.PI / 2, 1, () => stock(b))
    })
  }
}

export function artisanHouse(b, t, v, night) {
  if (t !== 'smith' && t !== 'joiner' && t !== 'paperMill') return false
  yard(b, t !== 'joiner')
  b.at(0, 0.048, 0, 0, 1, () => {
    if (t === 'smith') forge(b, v, night)
    else if (t === 'joiner') joinery(b, v, night)
    else papermaker(b, v, night)
  })
  return true
}
