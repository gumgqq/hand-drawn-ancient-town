// The herbalist keeps an open counter at one side of the entrance. The
// florist uses a stepped display so the potted plants read from street level.
import { house, paving, room, table, vessel } from './bazaarHouses.js'
import { lantern, roof } from './craft.js'
import { blossom, specimen, spray } from './botany.js'
import { blade } from './flora.js'
import { seasonal, flowers } from './phenology.js'
import { TAU } from './ink.js'

const umber = '#603828',
  oak = '#955335',
  elm = '#bf854b',
  cane = '#d4a65c'
const brass = '#d0a05c',
  flax = '#f0d7a6',
  green = '#416b61',
  red = '#a45137'
const ash = '#7c7163',
  celadon = '#98b7a4',
  porcelain = '#ede6c9',
  coal = '#47382d'
const sides = [-1, 1]

function cabinet(b, x, z, n, rows) {
  const w = n * 0.096 + 0.02,
    h = 0.037 + rows * 0.056
  b.box(x, 0.056, z, w, h, 0.129, umber)
  b.box(x, 0.056, z, w + 0.024, 0.023, 0.15, oak, false)
  b.box(x, 0.056 + h, z, w + 0.018, 0.014, 0.15, elm)
  for (let i = 0; i < n; i++)
    for (let j = 0; j < rows; j++) {
      const u = x + (i - (n - 1) * 0.5) * 0.096,
        y = 0.084 + j * 0.056
      const out = j === 1 && i === n - 2 ? 0.037 : 0
      if (out) {
        b.box(u, y, z + 0.074, 0.086, 0.042, 0.051, oak, false)
        b.box(u, y + 0.042, z + 0.077, 0.07, 0.001, 0.028, '#786337', false)
      }
      const f = z + out + 0.073
      b.box(u, y, f, 0.09, 0.051, 0.017, ['#9e5630', '#a76339', '#b26c3f'][(i + 2 * j) % 3], false)
      b.box(u, y + 0.028, f + 0.009, 0.045, 0.018, 0.003, flax, false)
      b.line([u - 0.011, y + 0.037, f + 0.011], [u + 0.011, y + 0.037, f + 0.011], umber)
      b.beam([u, y + 0.016, f + 0.009], [u, y + 0.016, f + 0.017], 0.007, brass, 0.009, 6)
    }
  return 0.07 + h
}

// Double gourd hung by the waist on a cord, turned from a single profile.
function gourd(b, x, y, z, k) {
  b.at(x, y, z, 0.08, k, () => {
    vessel(b, [
      [0, 0.023],
      [0.019, 0.051, '#aa6227'],
      [0.061, 0.063, '#cd8034'],
      [0.088, 0.05, '#e7a74b'],
      [0.108, 0.024, '#e0a149'],
      [0.12, 0.022, red],
      [0.143, 0.039, '#dc8f38'],
      [0.166, 0.038, '#edb552'],
      [0.196, 0.014, '#e5a747'],
      [0.224, 0.012, '#a77037'],
      [0.227, 0, umber],
    ])
    const loop = [
      [-0.019, 0.111, 0.014],
      [-0.051, 0.193, 0],
      [0, 0.268, 0],
      [0.051, 0.193, 0],
      [0.019, 0.111, 0.014],
    ]
    b.path(loop, umber)
    b.path(
      [
        [-0.024, 0.117, 0],
        [0, 0.115, 0.024],
        [0.022, 0.117, 0],
        [0.048, 0.081, 0.043],
      ],
      red,
    )
    b.beam([0.048, 0.081, 0.043], [0.053, 0.033, 0.055], 0.005, red, 0.012, 7)
  })
}

function jar(b, x, y, z, k, hue) {
  b.at(x, y, z, 0.15, k, () => {
    vessel(
      b,
      [
        [0, 0.029],
        [0.011, 0.035, green],
        [0.063, 0.041, hue],
        [0.08, 0.036, hue],
        [0.089, 0.023, hue],
        [0.098, 0.024, green],
        [0.103, 0.03, oak],
        [0.111, 0.027, elm],
        [0.114, 0, oak],
      ],
      10,
    )
    b.box(0, 0.033, 0.04, 0.029, 0.036, 0.003, flax, false)
    for (const i of [-1, 0, 1])
      b.line([-0.007, 0.051 + i * 0.008, 0.042], [0.007, 0.051 + i * 0.008, 0.042], coal)
  })
}
function mortar(b, x, z) {
  b.at(x, 0.056, z, x > 0 ? 1.98 : 0.18, 1, () => {
    vessel(b, [
      [0, 0.054],
      [0.01, 0.069, ash],
      [0.079, 0.084, '#b3a893'],
      [0.096, 0.087, '#d8ceb6'],
      [0.096, 0.067, '#d1c6b2'],
      [0.044, 0.046, ash],
      [0.04, 0, '#6b603b'],
    ])
    b.beam([0.009, 0.05, 0], [0.104, 0.209, 0], 0.025, elm, 0.017, 9)
    b.beam([0.098, 0.198, 0], [0.109, 0.215, 0], 0.021, oak, 0.022, 8)
    spray(b, -0.021, 0.067, 0.018, 2, 0.044, '#678245', 5)
  })
}

function herbs(b, v, night) {
  paving(b, v === 1)
  const loft = v === 2
  if (v === 1) {
    b.at(-0.117, 0.056, -0.154, 0, 0.9, () => room(b, night, 0.574, 0.36, oak))
    b.at(-0.117, 0, -0.14, 0, 1, () => roof(b, 0.454, 0.662, 0.58, 0.135, 0.46, '#59796e'))
    b.part('beam', () => {
      for (const s of sides) {
        b.beam([0.364, 0.056, s * 0.181 - 0.126], [0.364, 0.467, s * 0.181 - 0.126], 0.015, oak)
        b.beam([0.098, 0.428, s * 0.181 - 0.126], [0.396, 0.441, s * 0.181 - 0.126], 0.015, elm)
      }
      for (let i = 0; i < 9; i++) {
        const z = i * 0.051 - 0.334
        b.beam([0.09, 0.454, z], [0.419, 0.451, z], 0.011, cane, 0.008, 5)
      }
    })
  } else house(b, night, loft ? '#495f62' : '#517c73', loft)
  const x = loft ? -0.296 : 0.354,
    y = loft ? 0.847 : 0.462
  b.part('finish', () => {
    b.beam([x, y, 0.018], [x, y, 0.316], 0.01, oak, 0.013, 7)
    gourd(b, x, y - 0.268, 0.29, 1)
    const l = loft ? 0.132 : -0.136
    if (v !== 1) {
      const h = cabinet(b, l, 0.216, 5, 3)
      for (let j = -1; j <= 1; j++) jar(b, l + j * 0.131, h, 0.218, j ? 0.78 : 1, j ? celadon : porcelain)
      mortar(b, loft ? -0.285 : 0.247, 0.307)
      if (loft) {
        cabinet(b, 0, -0.083, 5, 4)
        for (let j = -2; j <= 2; j++) jar(b, 0.103 * j, 0.544, 0.038, 0.85, j % 2 ? celadon : porcelain)
      }
    } else {
      cabinet(b, -0.12, -0.045, 4, 4)
      mortar(b, 0.244, 0.304)
      for (const s of sides) {
        const cx = s * 0.139 - 0.103
        b.at(cx, 0.056, 0.254, 0, 1, () => {
          table(b, 0.247, 0.214, 0.099)
          b.at(0, 0.099, 0, 0, 1, () => {
            vessel(
              b,
              [
                [0, 0.095],
                [0.027, 0.109, elm],
                [0.034, 0.111, cane],
                [0.034, 0.102, cane],
                [0.018, 0.098, oak],
                [0.018, 0, '#987144'],
              ],
              16,
            )
            for (let i = 0; i < 10; i++) {
              const a = i * 2.4,
                r = Math.sqrt(i) * 0.024
              const dx = r * Math.cos(a),
                dz = r * Math.sin(a)
              if (s < 0) spray(b, dx, 0.026, dz, a, 0.033, i % 2 ? '#748946' : '#5e783f', 3)
              else
                b.beam(
                  [dx, 0.031, dz],
                  [dx + 0.013, 0.039, dz + 0.012],
                  0.012,
                  i % 3 ? '#e7b972' : '#c88041',
                  0.011,
                  6,
                )
            }
          })
        })
      }
      for (let j = 0; j < 3; j++) jar(b, 0.309, 0.056, -0.25 + 0.105 * j, 1.08, celadon)
    }
  })
  lantern(b, loft ? 0.31 : -0.317, loft ? 0.471 : 0.429, 0.13, 0.57)
}

// Keep the side pots light enough to use alongside a full specimen.
// Each flower follows the same local calendar as a plant in the garden.
function sprigs(b, t, v, main) {
  const woody = ['cedar', 'bamboo', 'maple', 'ginkgo', 'banana'].includes(t)
  const leaves =
    t === 'cedar' ? '#426c59' : t === 'maple' ? '#a23f2b' : t === 'ginkgo' ? '#c69a39' : '#658449'
  const hue =
    t === 'osmanthus'
      ? '#efbf4a'
      : t === 'narcissus'
        ? '#fff4ce'
        : t === 'plum'
          ? '#ba3940'
          : ['#c63a4d', '#f1dcb8', '#ebb04e'][v]
  if (!['narcissus', 'bamboo'].includes(t)) {
    for (let i = 0; i < 2; i++) spray(b, 0, 0.053 + 0.032 * i, 0, v + i, 0.078, leaves, 6)
  }
  for (let j = 0; j < (main ? 6 : 3); j++) {
    const a = 2.4 * j + v,
      r = 0.022 + j * (main ? 0.011 : 0.018),
      x = r * Math.cos(a),
      z = r * Math.sin(a),
      h = (woody ? 0.191 : 0.153) - j * 0.016 + (main ? 0.05 : 0)
    const tip = [x, h, z]
    b.beam([x * 0.33, 0, z * 0.33], tip, 0.005, woody ? umber : '#56713e', 0.003, 4)
    if (t === 'narcissus' || t === 'bamboo') {
      const daffodil = t === 'narcissus'
      for (let i = 0; i < 4; i++) {
        const base = daffodil ? [0, 0, 0] : [x * 0.8, h * 0.8, z * 0.8]
        blade(b, base, a + i * 1.64, 0.063, daffodil ? h * 0.7 : -0.004, 0.026, 0.008, leaves)
      }
    } else {
      for (const s of [0.56, 0.85]) spray(b, x * s, h * s, z * s, a + s, 0.054, leaves, t === 'cedar' ? 6 : 4)
    }
    if (!flowers[t]) continue
    seasonal(b, t, tip, () => {
      blossom(b, ...tip, j % 3 ? 0.034 : 0.025, hue)
      if (main && (t === 'peony' || t === 'camellia')) blossom(b, x + 0.002, h + 0.011, z, 0.021, hue)
    })
  }
}
function pot(b, x, y, z, k, style, main = false) {
  const t = b.accent ?? (b.snow ? 'plum' : 'peony')
  const glaze = [green, celadon, '#af563a'][style]
  b.at(x, y, z, (style - 1) * 0.23, k, () => {
    vessel(
      b,
      [
        [0, 0.046],
        [0.011, 0.052, umber],
        [0.017, 0.052, celadon],
        [0.064, 0.081, glaze],
        [0.072, 0.081, glaze],
        [0.075, 0.088, cane],
        [0.086, 0.089, glaze],
        [0.086, 0.078, celadon],
        [0.076, 0.075, umber],
        [0.076, 0, coal],
      ],
      8,
    )
    for (let i = 0; i < 8; i++) {
      const a = (TAU * i) / 8
      const p = (d, h, r) => [Math.sin(a + d) * r, h, Math.cos(a + d) * r]
      b.path([p(-0.19, 0.048, 0.073), p(0, 0.062, 0.082), p(0.19, 0.048, 0.073)], style === 1 ? green : flax)
    }
    if (main && b.look !== 2 && ['peony', 'camellia'].includes(t)) {
      b.at(0, 0.076, 0, 0, t === 'peony' ? 0.307 : 0.241, () => specimen(b, t, style))
    } else b.at(0, 0.076, 0, 0, 1, () => sprigs(b, t, style, main))
  })
}

function arbor(b) {
  for (const x of [-0.354, 0.354]) {
    for (const z of [-0.302, 0.151]) {
      b.part('post', () => {
        b.box(x, 0.056, z, 0.061, 0.032, 0.065, ash)
        b.beam([x, 0.088, z], [x, 0.529, z], 0.016, oak, 0.018, 7)
      })
      b.part('beam', () => {
        for (const y of [0.449, 0.465]) b.beam([x, y, z], [x, y + 0.008, z], 0.023, cane, 0.023, 8)
        b.beam([x, 0.364, z], [x * 0.69, 0.479, z], 0.012, elm)
      })
    }
    b.box(x, 0.482, -0.07, 0.032, 0.023, 0.636, umber, false)
  }
  b.part('wall', () => {
    b.box(0, 0.056, -0.313, 0.692, 0.394, 0.021, green, false)
    for (let i = -8; i <= 8; i++) {
      b.box(i * 0.039, 0.077, -0.313, 0.031, 0.374, 0.027, i % 2 ? '#bc8951' : '#d3a566', false)
    }
    for (const h of [0.089, 0.268, 0.425]) b.box(0, h, -0.313, 0.716, 0.024, 0.04, umber, false)
  })
  b.part('roof', () => {
    for (const z of [-0.352, -0.076, 0.187]) b.box(0, 0.493, z, 0.878, 0.033, 0.029, oak)
    for (let i = -6; i <= 6; i++) {
      const x = i * 0.069
      b.beam([x, 0.514, -0.408], [x, 0.524, 0.261], 0.014, b.snow ? '#e8ede6' : elm, 0.012, 7)
      for (const z of [-0.352, 0.187])
        b.line([x - 0.015, 0.527, z - 0.008], [x + 0.016, 0.527, z + 0.008], umber)
    }
    for (let i = 0; i < 14; i++) {
      const x = 0.217 + 0.104 * Math.sin(2.24 * i),
        z = -0.337 + i * 0.042
      spray(b, x, 0.531, z, i, 0.077, b.snow ? '#bed1bc' : i % 2 ? '#436858' : '#789853', 6)
    }
  })
  lantern(b, -0.311, 0.485, 0.192, 0.57)
}
function florist(b, v, night) {
  paving(b, v === 0)
  if (v === 0) arbor(b)
  else house(b, night, v === 1 ? '#526e69' : '#9e6048', v === 2)
  if (v === 1) lantern(b, 0.3, 0.472, 0.152, 0.64)
  b.part('finish', () => {
    if (v === 0) {
      b.at(0, 0.056, -0.132, 0, 1, () => table(b, 0.772, 0.218, 0.151))
      for (let i = 0; i < 3; i++) pot(b, (i - 1) * 0.257, 0.207, -0.124, 0.94, i)
      pot(b, -0.245, 0.056, 0.249, 1.07, 2)
      pot(b, 0.025, 0.056, 0.157, 1.25, 0, true)
      pot(b, 0.28, 0.056, 0.276, 0.74, 1)
    } else {
      const side = v === 1 ? -1 : 1
      b.at(0.171 * side, 0.056, 0.175, 0, 1, () => table(b, 0.378, 0.162, 0.115))
      pot(b, 0.25 * side, 0.171, 0.182, 0.94, 0)
      pot(b, 0.059 * side, 0.171, 0.182, 0.845, 2)
      pot(b, 0.174 * side, 0.056, 0.347, 0.746, 1)
      pot(b, -0.182 * side, 0.056, 0.235, 1.225, v, true)
      if (v === 1) pot(b, -0.352 * side, 0.056, 0.333, 0.658, 2)
      if (v === 2) {
        for (const i of sides) pot(b, i * 0.155, 0.544, 0.141, 0.94, (i + 1) % 3)
        for (const s of sides) {
          const x = s * 0.344
          b.beam([x, 0.47, 0.066], [x, 0.47, 0.344], 0.009, oak)
          for (let i = 0; i < 3; i++) {
            const a = (TAU * i) / 3
            b.line([x, 0.467, 0.33], [x + 0.055 * Math.sin(a), 0.277, 0.33 + 0.055 * Math.cos(a)], umber)
          }
          pot(b, x, 0.232, 0.33, 0.637, s < 0 ? 0 : 1)
        }
      }
    }
  })
}

export function merchant(b, t, v, night) {
  if (t === 'herbs') herbs(b, v, night)
  else florist(b, v, night)
}
