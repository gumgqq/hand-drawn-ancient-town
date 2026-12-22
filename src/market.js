import { resident } from './guests.js'
import { oval, paperShade } from './ornament.js'
import { silkLamp } from './finishes.js'
import { TAU } from './ink.js'

const amber = '#c48744',
  rim = '#ebbb76',
  wood = '#75412c',
  bone = '#fff0ca'

function attendant(b, index, color) {
  b.occupants(() => resident(b, index, 'neighbour', color, true))
}

function basket(b, r, food, col, index) {
  const p = (i, y, d) => [d * Math.cos((i * TAU) / 16), y, d * Math.sin((i * TAU) / 16)]
  b.beam([0, 0, 0], [0, 0.037, 0], food ? r : r * 0.81, amber, r, 16)
  for (let i = 0; i < 16; i++) {
    for (const y of [0.009, 0.024, 0.034]) b.line(p(i, y, r), p(i + 1, y, r), y === 0.024 ? wood : rim)
    b.quad(p(i, 0.034, r), p(i + 1, 0.034, r), p(i + 1, 0.042, r), p(i, 0.042, r), rim, i % 2 ? 1 : 0.84)
    if (!food) b.line(p(i, 0, 0.81 * r), p(i, 0.041, r), wood)
  }
  for (let i = 0; i < 7; i++) {
    const a = (i * TAU) / 6 + index
    const [x, , z] = p((a * 16) / TAU, 0, i === 6 ? 0 : 0.047)
    const y = i === 6 ? 0.074 : 0.049
    oval(b, x, y, z, 0.024, 0.022, 0.024, col, 8)
    if (food) {
      for (let j = 0; j < 7; j++) {
        const tip = p((j * 16) / 7, 0, 0.017)
        b.line([x + tip[0], y + 0.016, z + tip[2]], [x, y + 0.023, z], '#ce9a65')
      }
      b.ball(x, y + 0.022, z, 0.008, 0.006, 0.008, '#fff4d5')
    } else {
      b.tri([x, y + 0.018, z], [x + 0.006, y + 0.039, z + 0.013], [x + 0.019, y + 0.04, z + 0.006], '#426e43')
      b.line([x, y + 0.014, z], [x - 0.006, y + 0.032, z], wood)
    }
  }
}
export function marketStall(b, t, roof) {
  const food = t === 'bun',
    v = b.look
  const c = food ? '#365f60' : v === 2 ? '#b98935' : '#a53229'
  b.box(0, 0.009, 0.078, 0.58, 0.099, 0.203, wood)
  b.box(0, 0.108, 0.078, 0.607, 0.017, 0.225, amber)
  for (const s of [-1, 1]) b.box(0.278 * s, 0, 0.08, 0.021, 0.11, 0.224, amber)
  for (let j = -3; j <= 3; j++) {
    const x = j * 0.075
    b.quad(
      [x - 0.036, 0.11, 0.195],
      [x + 0.036, 0.11, 0.195],
      [x + 0.033, 0.037, 0.2],
      [x - 0.033, 0.037, 0.2],
      c,
      j % 2 ? 0.89 : 1,
    )
    b.line([x - 0.033, 0.045, 0.201], [x + 0.033, 0.045, 0.201], rim)
    b.path(
      [
        [x - 0.018, 0.08, 0.2],
        [x, 0.097, 0.2],
        [x + 0.018, 0.08, 0.2],
        [x, 0.063, 0.2],
        [x - 0.018, 0.08, 0.2],
      ],
      bone,
    )
  }
  for (let i = 0; i < 3; i++) {
    const col = food ? bone : ['#ed8536', '#b4bd50', '#c83828'][(v + i) % 3]
    b.at((i - 1) * 0.186, 0.126, 0.081, 0, 1, () => basket(b, 0.084, food, col, i))
  }
  b.at(0, 0.001, -0.123, -Math.PI / 2, 1, () => attendant(b, 4, food ? '#4a7770' : '#a15938'))
  if (!food && v !== 1) {
    const high = v === 2 ? 0.633 : 0.555
    b.beam([0, 0, -0.207], [0, high - 0.05, -0.207], 0.012, wood)
    b.beam([0, high - 0.05, -0.207], [0, high - 0.006, -0.045], 0.009, wood)
    paperShade(b, 0, high, -0.045, 0.398, v === 2 ? 0.177 : 0.124, v === 2 ? '#e8b45c' : '#c84530')
  } else {
    for (const s of [-1, 1]) b.box(0.293 * s, 0, -0.126, 0.03, 0.436, 0.03, wood)
    roof(b, 0.411, 0.795, 0.562, 0.151, 0.68, food ? ['#dba454', '#657e78', '#aa563d'][v] : '#458573')
    for (const s of [-1, 1]) b.at(0.272 * s, 0.405, 0.169, 0, 0.64, () => silkLamp(b))
    b.box(0, 0.335, 0.219, 0.399, 0.071, 0.011, c)
    for (const y of [0.34, 0.399]) b.line([-0.199, y, 0.227], [0.199, y, 0.227], rim)
    for (let i = -3; i <= 3; i++) b.line([i * 0.05, 0.335, 0.229], [i * 0.05, 0.403, 0.229], amber)
  }
}

// Follow the span of the ridge with a sagging hemp cover, hooped bamboo
// matting, or a shallow grey-tiled gable. The hems hang clear of the counter.
function fishShelter(b, v) {
  const sides = [-1, 1],
    post = v === 2 ? '#853d2d' : wood
  const fabric = ['#d8be8c', '#c29050', '#51686c'][v]
  const roof = (u, t) => {
    const sag = (1 - u * u) * [0.031, 0.013, 0.006][v]
    const y = [
      0.738 - 0.19 * Math.abs(t),
      0.509 + 0.176 * Math.cos(t * 1.49),
      0.497 + 0.206 * (1 - Math.abs(t)) ** 1.5,
    ][v]
    return [0.467 * u, y - sag + (v === 0 ? 0.008 * Math.cos(u * 10 + t * 2) : 0), t * 0.352 - 0.043]
  }
  for (const x of sides) {
    for (const z of [-0.312, 0.222]) {
      b.box(x * 0.359, 0.036, z, 0.034, 0.451, 0.035, post)
      b.beam([x * 0.359, 0.326, z], [x * 0.25, 0.451, z], 0.012, post, 0.015, 5)
    }
    b.box(0.36 * x, 0.437, -0.037, 0.044, 0.039, 0.641, post, false)
    b.box(0.36 * x, 0.462, -0.044, 0.03, roof(0.77, 0)[1] - 0.489, 0.032, post, false)
    for (const t of sides) {
      const xy = roof(0.77 * x, t * 0.79)
      b.beam([x * 0.359, 0.464, xy[2]], [xy[0], xy[1] - 0.018, xy[2]], 0.015, post)
      const under = (u) => {
        const [a, h, c] = roof(0.77 * x, t * u)
        return [a, h - 0.023, c]
      }
      for (let j = 0; j < 4; j++) b.beam(under(j * 0.2), under((j + 1) * 0.2), 0.013, post)
    }
    b.box(0, 0.432, x * 0.266 - 0.045, 0.857, 0.035, 0.039, post, false)
  }
  b.part('roof', () =>
    b.finish(v === 2 ? 3 : 0, () => {
      const n = [6, 5, 9][v],
        m = v === 1 ? 9 : 4
      for (let i = -n; i < n; i++) {
        const a = i / n,
          d = (i + 1) / n
        for (let j = -m; j < m; j++) {
          const t = j / m,
            e = (j + 1) / m
          const p = roof(a, t),
            q = roof(d, t),
            r = roof(d, e),
            s = roof(a, e)
          const shade = v === 1 ? (j % 2 ? 0.92 : 1.05) : 1 + 0.035 * Math.sin(i * 11)
          if (v !== 2) b.quad(p, q, r, s, b.snow && Math.abs(j + 0.5) < m * 0.77 ? '#e1eae4' : fabric, shade)
          if (v === 1) b.line(p, q, '#a27944')
          if (i % 2 === 0 || v === 2) b.line(p, s, ['#b09465', '#896033', '#3e5052'][v])
          if (v === 2) {
            const high = (t) => {
              const r = roof((a + d) / 2, t)
              r[1] += 0.011
              return r
            }
            b.quad(p, high(t), high(e), s, b.snow ? '#e1eae4' : fabric, 1.09)
            b.quad(high(t), q, r, high(e), b.snow ? '#e1eae4' : fabric, 0.9)
          }
        }
        for (const t of sides) {
          const hem = (x, lift) => {
            const p = roof(x, t)
            p[1] -= lift * (v === 0 ? 0.065 + 0.013 * Math.sin(12 * x) : 0.026)
            return p
          }
          b.quad(hem(a, 0), hem(d, 0), hem(d, 1), hem(a, 1), v === 2 ? '#354949' : fabric)
          if (v === 0) b.quad(hem(a, 1), hem(d, 1), hem(d, 1.23), hem(a, 1.23), '#5a7971')
          b.line(hem(a, 0), hem(d, 0), v === 2 ? '#a79d7b' : '#88683f')
        }
      }
      for (const s of sides)
        for (let j = -m; j < m; j++)
          b.beam(roof(s, j / m), roof(s, (j + 1) / m), v === 2 ? 0.016 : 0.009, v === 2 ? '#3f5152' : wood)
      if (v === 2) b.beam([-0.494, 0.704, -0.043], [0.494, 0.704, -0.043], 0.019, '#75807d')
    }),
  )
}

// Individual flat woven trays and wet, silver-backed fish, arranged like a fan.
function catchTray(b, species) {
  const edge = (j, y, r) => [Math.sin((TAU * j) / 14) * r, y, Math.cos((TAU * j) / 14) * r]
  b.beam([0, 0, 0], [0, 0.017, 0], 0.076, '#ad7543', 0.099, 14)
  b.beam([0, 0.017, 0], [0, 0.019, 0], 0.088, '#74583f', 0.088, 14)
  for (let i = 0; i < 14; i++) {
    b.line(edge(i, 0.019, 0.097), edge(i + 1, 0.019, 0.097), rim)
    b.line(edge(i, 0.018, 0.085), edge(i, 0.019, 0.098), wood)
  }
  for (let i = -1; i <= 1; i++)
    b.at(i * 0.043, 0.029, 0.005 * Math.abs(i), i * -0.21, 1, () => {
      const back = ['#41696c', '#638b93', '#8d6242'][species]
      const fin = species === 2 ? '#b55f38' : '#47696a'
      const p = (x, y, z) => [x, y + 0.013 * z, z]
      for (const s of [-1, 1]) {
        b.tri(p(0, 0.005, -0.033), p(s * 0.025, 0.003, -0.077), p(0, 0.006, -0.061), fin)
        b.tri(p(0, 0, 0.018), p(s * 0.025, 0.005, -0.013), p(s * 0.012, 0.007, -0.012), fin)
      }
      b.ball(0, 0, 0.003, 0.018, 0.013, 0.056, '#d2d5c2')
      b.ball(-0.004, 0.004, 0.001, 0.013, 0.011, 0.053, back)
      b.line([0.003, 0.016, 0.031], [0.008, 0.012, -0.033], '#e6dec6')
      b.ball(-0.005, 0.013, 0.035, 0.004, 0.003, 0.004, '#292427')
    })
}

export function fishMarket(b, v, lantern) {
  const fabric = ['#426862', '#994c39', '#334e62'][v]
  b.part('base', () => {
    b.box(0, 0, 0, 0.885, 0.038, 0.79, '#918471')
    for (let j = -2; j <= 2; j++)
      b.box(j * 0.175, 0.036, 0, 0.174, 0.019, 0.773, j % 2 ? '#b6a78c' : '#c0af90', '#776350')
  })
  fishShelter(b, v)
  b.part('wall', () => {
    for (let j = -5; j <= 5; j++) {
      b.box(j * 0.062, 0.055, -0.311, 0.062, 0.346, 0.016, j % 2 ? '#ac7545' : '#be8a59', false)
      b.line([j * 0.062, 0.055, -0.3], [j * 0.062, 0.395, -0.3], '#885734')
    }
    b.box(0, 0.287, -0.294, 0.69, 0.022, 0.029, wood, false)
    for (const s of [-1, 1]) {
      b.box(0.31 * s, 0.054, 0.238, 0.039, 0.123, 0.189, wood)
      b.box(0, 0.158, 0.243 + s * 0.095, 0.683, 0.036, 0.028, wood, false)
    }
    b.box(0, 0.181, 0.259, 0.716, 0.023, 0.242, '#b17746')
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.098
      b.quad(
        [x - 0.048, 0.195, 0.386],
        [x + 0.048, 0.195, 0.386],
        [x + 0.045, 0.095, 0.395],
        [x - 0.047, 0.09, 0.395],
        fabric,
        0.96 + 0.034 * Math.sin(i),
      )
      b.line([x - 0.043, 0.104, 0.396], [x + 0.044, 0.108, 0.396], '#d0b991')
    }
  })
  b.part('finish', () => {
    b.at(0.027, 0.056, 0.044, -1.46, 1, () => attendant(b, 7 + v, ['#6f7772', '#4f6570', '#805647'][v]))
    for (let i = 0; i < 3; i++)
      b.at((i - 1) * 0.224, 0.204, 0.26, i === 1 ? 0.15 : -0.26, 1, () => catchTray(b, i))
    // Bamboo fish creels and a small water tub beside the attendant.
    for (const s of [-1, 1]) {
      const x = s * 0.247
      b.beam([x, 0.055, -0.049], [x, 0.192, -0.049], 0.068, '#bd8148', 0.086, 12)
      b.beam([x, 0.189, -0.049], [x, 0.197, -0.049], 0.083, wood, 0.084, 12)
      b.beam([x, 0.197, -0.049], [x, 0.2, -0.049], 0.071, s === 1 ? '#649493' : '#5f4133', 0.071, 12)
      for (let j = 0; j < 12; j++) {
        const at = (i, y, r) => [x + r * Math.sin((TAU * i) / 12), y, -0.049 + r * Math.cos((TAU * i) / 12)]
        b.line(at(j, 0.065, 0.07), at(j, 0.189, 0.086), wood)
        for (const y of [0.089, 0.165])
          b.line(at(j, y, 0.069 + (y - 0.055) * 0.14), at(j + 1, y, 0.069 + (y - 0.055) * 0.14), rim)
      }
    }
    // Dyed shop pennant with a fish cut from unbleached cloth.
    b.beam([0.354, 0.45, 0.222], [0.354, 0.45, 0.46], 0.009, wood)
    b.box(0.35, 0.447, 0.431, 0.141, 0.014, 0.014, wood, false)
    b.quad([0.29, 0.44, 0.43], [0.41, 0.44, 0.43], [0.414, 0.296, 0.437], [0.294, 0.284, 0.437], fabric)
    b.ball(0.34, 0.36, 0.439, 0.034, 0.018, 0.003, bone)
    b.tri([0.366, 0.36, 0.44], [0.392, 0.383, 0.44], [0.392, 0.34, 0.44], bone)
    b.ball(0.324, 0.365, 0.443, 0.004, 0.004, 0.002, wood)
    for (const y of [0.306, 0.421]) b.line([0.304, y, 0.439], [0.4, y, 0.439], rim)
  })
  b.box(-0.34, 0.443, 0.285, 0.028, 0.018, 0.166, wood, false)
  lantern(b, -0.34, 0.444, 0.35, 0.594, 0.42)
}
