import { lotSections } from './plotGeometry.js'
import { seasonal } from './phenology.js'
import { granary } from './granary.js'
import { shipyard } from './shipyard.js'
import { watermill } from './watermill.js'
import { beacon } from './beacon.js'
import { pondLotus } from './lotus.js'
import { paddy } from './paddy.js'
import { lakesidePavilion } from './lakesidePavilions.js'
import { roofCrown } from './finishes.js'
import { oval } from './ornament.js'
import { blossom } from './botany.js'
import { floor, lantern, rail, roof, tree } from './craft.js'
import { TAU } from './ink.js'

const wood = '#955638',
  red = '#b73626',
  gilt = '#ebb146',
  tile = '#465e67',
  jade = '#387f74',
  white = '#f8e5ba',
  stone = '#b5ad97'
const sides = [-1, 1]

function columns(b, y, h, x = 0.32, z = 0.28, color = red) {
  for (const s of sides)
    for (const v of sides) {
      b.box(s * x, y, z * v, 0.052, h, 0.052, color)
      b.box(s * x, y + h - 0.064, z * v, 0.107, 0.062, 0.098, gilt, false)
    }
}
function sign(b, y, z) {
  b.box(0, y, z, 0.315, 0.111, 0.032, '#214a48')
  for (let j = -1; j <= 1; j++) b.box(j * 0.077, y + 0.027, z + 0.019, 0.038, 0.057, 0.012, gilt, false)
}
function civic(b, t, night, q) {
  const temple = t === 'temple',
    custom = t === 'customs',
    school = t === 'academy',
    court = t === 'courtHall'
  const hue = temple ? gilt : custom ? jade : school ? tile : '#546778'
  b.box(0, 0.01, 0, 0.953, 0.084, 0.891, stone, true, 4)
  if (school) {
    for (const s of sides)
      b.at(0.358 * s, 0.094, 0.151, Math.PI / 2, 0.42, () => {
        floor(b, 0.938, 0.336, 0.47, false, white, '', night)
        roof(b, 0.458, 1.121, 0.574, 0.24, 0.75, tile)
      })
    b.box(0, 0.096, 0.387, 0.327, 0.033, 0.076, wood)
    for (const i of sides) b.box(i * 0.119, 0.126, 0.39, 0.084, 0.01, 0.086, white, false)
    if (q.books) b.at(0.26, 0.06, 0.27, 0, 0.37, () => tree(b, q.accent ?? (b.snow ? 'pine' : 'bamboo')))
  }
  const h = temple ? 0.616 : school ? 0.37 : 0.484
  b.at(0, 0.095, school ? -0.182 : -0.078, 0, 1, () => {
    floor(b, 0.732, 0.476, h, true, school ? white : temple ? red : '#d4915c', '', night)
    columns(b, 0, h, 0.337, 0.266)
    roof(b, h, 1.04, 0.83, temple ? 0.319 : 0.271, 0.56, hue)
    if (!school) {
      b.box(0, h + 0.088, 0, 0.66, 0.18, 0.427, custom ? white : red)
      roof(b, h + 0.249, 0.86, 0.61, 0.218, 0.55, hue)
    }
    sign(b, h - 0.146, 0.288)
  })
  if (temple) {
    b.beam([0, 0.12, 0.343], [0, 0.276, 0.343], 0.095, '#6e856c', 0.139, 10)
    for (let i = -1; i <= 1; i++) b.line([i * 0.04, 0.26, 0.343], [i * 0.061, 0.43, 0.343], red)
    if (q.mist) lantern(b, -0.297, 0.56, 0.264)
  } else if (!school)
    for (const s of sides) {
      b.beam([s * 0.39, 0, 0.371], [s * 0.39, 1.02, 0.371], 0.013, wood)
      b.ball(s * 0.39, 1.025, 0.371, 0.027, 0.027, 0.027, gilt)
      b.box(s * 0.32, 0.571, 0.371, 0.14, 0.389, 0.02, court ? red : jade)
      b.box(s * 0.32, 0.612, 0.37, 0.052, 0.126, 0.03, gilt, false)
    }
}
function lookout(b, t, night) {
  const books = t === 'library',
    drum = t === 'drum'
  const h = books ? 0.936 : 0.792
  if (books) {
    b.box(0, 0, 0, 0.831, 0.038, 0.733, stone)
    b.box(0, 0.448, 0, 0.749, 0.055, 0.629, wood, false)
    for (let j = 0; j < 2; j++)
      b.at(0, 0.038 + j * 0.462, 0, 0, 1, () => {
        const floorHeight = j ? 0.313 : 0.419
        floor(b, 0.73, 0.61, floorHeight, false, white, '', night)
        roof(b, floorHeight - 0.009, 0.918, 0.819, j ? 0.129 : 0.196, 0, jade)
      })
  } else {
    // The old upper deck swallowed the lower ridge, and an exposed
    // door stood one storey above the road. Step the plinth up to it.
    b.part('base', () => {
      b.box(0, 0, -0.049, 0.848, 0.277, 0.649, stone)
      b.box(0, 0.273, -0.046, 0.891, 0.044, 0.705, '#d5c5a5')
      for (let j = 0; j < 7; j++) {
        const z = 0.46 - 0.026 * j
        b.box(0, 0, z, 0.247, (0.317 * (j + 1)) / 7, 0.026, j % 2 ? '#b8ae94' : '#cec3a6', false)
        b.line(
          [-0.123, (0.317 * (j + 1)) / 7, z + 0.013],
          [0.123, (0.317 * (j + 1)) / 7, z + 0.013],
          '#907d61',
        )
      }
      for (const s of sides) {
        b.beam([0.126 * s, 0.041, 0.47], [0.126 * s, 0.323, 0.295], 0.021, '#c6baa2', 0.02, 4)
        for (let j = 1; j < 5; j++) {
          const y = j * 0.054
          b.line([s * 0.126, y, 0.277], [s * 0.422, y, 0.277], '#99896f')
          b.line([s * 0.425, y, 0.275], [s * 0.425, y, -0.371], '#99896f')
        }
      }
    })
    b.at(0, 0.317, 0, 0, 1, () => floor(b, 0.7, 0.57, 0.317, true, red, '', night))
    roof(b, h - 0.154, 0.921, 0.9, 0.133, 0, tile)
  }
  b.box(0, h - 0.123, 0, 0.532, 0.125, 0.532, '#703e2b', false)
  const w = 0.846
  b.box(0, h, 0, w, 0.072, w, wood)
  columns(b, h, 0.511, w * 0.365, w * 0.365)
  for (let i = 0; i < 4; i++)
    b.at(0, h + 0.068, 0, (i * TAU) / 4, 1, () => rail(b, w * 0.96, w * 0.48, 0, 0.111))
  if (drum) {
    b.beam([0, h + 0.274, -0.167], [0, h + 0.274, 0.167], 0.189, red, 0.189, 12)
    for (const s of sides) {
      b.beam([0, h + 0.274, s * 0.167], [0, h + 0.274, s * 0.18], 0.164, '#ffcf76', 0.164, 12)
      b.ball(0, h + 0.274, s * 0.18, 0.073, 0.073, 0.024, red)
    }
  } else if (books) {
    b.box(0, h + 0.065, 0, 0.548, 0.389, 0.469, '#ac6e43')
    for (let i = -4; i <= 4; i++) b.box(i * 0.053, h + 0.16, 0.236, 0.022, 0.191, 0.039, gilt, false)
  } else {
    b.beam([0, h + 0.166, 0], [0, h + 0.411, 0], 0.216, '#958248', 0.13, 10)
    b.beam([0, h + 0.131, 0], [0, h + 0.191, 0], 0.236, gilt, 0.214, 10)
    b.box(0, h + 0.411, 0, 0.037, 0.123, 0.036, wood)
  }
  const top = h + 0.495
  const lift = roof(b, top, 0.922, 0.922, 0.304, books ? 0.416 : 0, drum ? '#ae6240' : tile)
  if (!books) roofCrown(b, top + lift)
}
function arch(b, roads) {
  const lift = Math.max(0, ...(roads ?? [])) * 0.46
  for (const s of sides) {
    for (const x of [0.266, 0.45]) {
      b.box(s * x, 0.002, 0, 0.096, 0.126, 0.188, stone)
      b.box(s * x, 0.12, 0, 0.059, (x < 0.3 ? 0.861 : 0.614) + lift, 0.072, red)
    }
    b.at(0.401 * s, 0.721 + lift, 0, 0, 1, () => roof(b, 0, 0.34, 0.39, 0.092, 0.6, jade))
    lantern(b, 0.358 * s, 0.665 + lift, 0, 0.92)
  }
  for (let j = 0; j < 3; j++)
    b.box(0, 0.62 + lift + j * 0.09, 0, 0.86 - 0.121 * j, 0.049, 0.092, j % 2 ? gilt : red)
  roof(b, 0.886 + lift, 0.736, 0.496, 0.17, 0.63, tile)
  for (const s of sides) b.at(0, lift, 0, s < 0 ? Math.PI : 0, 1, () => sign(b, 0.691, 0.056))
}
function hillside(b, t, night) {
  if (t === 'pavilion') return lakesidePavilion(b, true, night)
  const h = 0.388
  columns(b, 0, h + 0.054, 0.314, 0.242, wood)
  for (const s of sides) b.beam([-0.314 * s, 0.058, 0.254], [0.314 * s, 0.369, 0.254], 0.023, wood)
  b.box(0, h, 0, 0.872, 0.056, 0.747, wood)
  b.at(0, h + 0.049, -0.041, 0, 1, () => floor(b, 0.696, 0.461, 0.419, false, '#c98d58', '', night))
  roof(b, h + 0.452, 0.979, 0.774, 0.262, 0.66, '#556961')
  rail(b, 0.847, 0.364, h + 0.056, 0.168)
  for (const s of sides) lantern(b, 0.329 * s, h + 0.445, 0.287)
}

// Curving courses follow both the domed kiln and the taper of the flue.
// The open mouth has a dark recess and a low, banked glow.
function firebrick(b, x, z, profile, sides) {
  const at = (i, j, offset = 0) => {
    const [y, r] = profile[j],
      angle = (i * TAU) / sides
    return [x + Math.cos(angle) * (r + offset), y, z + Math.sin(angle) * (r + offset)]
  }
  for (let j = 1; j < profile.length; j++)
    for (let i = 0; i < sides; i++) {
      const hue =
        j === profile.length - 1
          ? '#603b31'
          : j === profile.length - 2
            ? '#844630'
            : (i + j) % 3
              ? '#ae6447'
              : '#bd7751'
      b.quad(at(i, j - 1), at(i, j), at(i + 1, j), at(i + 1, j - 1), hue, 0.86 + 0.22 * b.rand())
      b.line(at(i, j), at(i + 1, j), '#835039')
      const mid = (k) => at(k, j - 1).map((a, n) => (a + at(k, j)[n]) * 0.5)
      if (j < profile.length - 1) {
        b.line(mid(i), mid(i + 1), '#91523b')
        const joint = at(i, j).map((a, n) => (a + at(i + 1, j)[n]) * 0.5)
        b.line(
          joint,
          mid(i).map((a, n) => (a + mid(i + 1)[n]) * 0.5),
          '#864630',
        )
      }
      if ((i + j) % 2 === 0) b.line(at(i, j), at(i, j - 1), '#8d573a')
      if (j === profile.length - 1) {
        b.quad(at(i, j), at(i + 1, j), at(i + 1, j, -0.021), at(i, j, -0.021), '#d09769')
        b.tri(at(i, j, -0.021), at(i + 1, j, -0.021), [x, profile[j][0], z], '#372b27')
      }
    }
}
function kiln(b) {
  b.part('base', () => b.box(0, 0.01, 0, 0.91, 0.057, 0.844, '#bc9365'))
  firebrick(
    b,
    -0.128,
    0.039,
    [
      [0.059, 0.292],
      [0.156, 0.301],
      [0.227, 0.294],
      [0.291, 0.277],
      [0.351, 0.25],
      [0.402, 0.208],
      [0.439, 0.146],
      [0.46, 0.085],
    ],
    16,
  )
  const count = [2, 1, 3][b.look ?? 0]
  for (let i = 0; i < count; i++) {
    const x = 0.135 + (i - (count - 1) * 0.5) * 0.21
    const h = 0.89 + 0.19 * Math.cos(3.2 * i + count)
    const rows = Array.from({ length: 9 }, (_, j) => [0.064 + (j * (h - 0.064)) / 8, 0.101 - (0.044 * j) / 8])
    rows.push([h + 0.006, 0.072], [h + 0.052, 0.072])
    firebrick(b, x, -0.254, rows, 12)
    for (const j of [2, 6, 8]) {
      const [y, r] = rows[j]
      b.beam(
        [x, y - 0.012, -0.254],
        [x, y + 0.009, -0.254],
        r + 0.006,
        j === 8 ? '#4a362d' : '#7b4436',
        r + 0.005,
        12,
      )
    }
    for (let j = 0; j < 12; j++) {
      const a = (j * TAU) / 12
      const p = (r, y) => [x + r * Math.cos(a), y, -0.254 + r * Math.sin(a)]
      b.line(p(0.073, h + 0.038), p(0.073, h + 0.006), '#683e2a')
    }
  }
  b.box(-0.128, 0.069, 0.335, 0.246, 0.12, 0.099, '#412e29', false)
  const arch = (i, r, z) => [
    -0.128 + r * Math.cos((i * Math.PI) / 10),
    0.186 + r * Math.sin((i * Math.PI) / 10),
    z,
  ]
  for (let i = 0; i < 10; i++) {
    b.tri(arch(i, 0.12, 0.384), arch(i + 1, 0.12, 0.384), [-0.128, 0.185, 0.384], '#422c26')
    b.quad(
      arch(i, 0.104, 0.398),
      arch(i, 0.155, 0.398),
      arch(i + 1, 0.155, 0.398),
      arch(i + 1, 0.104, 0.398),
      i % 2 ? '#d6905e' : '#ad5f43',
    )
    b.quad(
      arch(i, 0.155, 0.398),
      arch(i, 0.155, 0.243),
      arch(i + 1, 0.155, 0.243),
      arch(i + 1, 0.155, 0.398),
      '#a25b3f',
    )
  }
  for (const s of sides) b.box(-0.128 + s * 0.126, 0.068, 0.361, 0.053, 0.121, 0.08, '#9c5c44')
  b.part('lantern', () => {
    b.box(-0.128, 0.073, 0.393, 0.207, 0.017, 0.064, '#77322a', false)
    for (let i = -3; i <= 3; i++) {
      const x = -0.128 + 0.026 * i,
        h = 0.094 - 0.012 * Math.abs(i) + b.rand() * 0.066
      const a = [x, 0.084, 0.396],
        knee = [x + 0.009, 0.088 + h * 0.48, 0.394]
      b.beam(a, knee, 0.022, '#cb4421', 0.017, 6)
      b.beam(knee, [x - 0.012, 0.088 + h, 0.389], 0.018, '#e87026', 0.001, 6)
      b.tri(
        [x - 0.014, 0.086, 0.417],
        [x + 0.014, 0.086, 0.417],
        [x + 0.006, 0.083 + 0.65 * h, 0.411],
        '#ffce60',
      )
    }
    b.lamp(-0.128, 0.14, 0.41, 0.32)
  })
  b.part('finish', () => {
    // Workbench with open footed bowls and celadon bottles.
    for (const x of [0.202, 0.397])
      for (const z of [0.036, 0.328]) b.box(x, 0.066, z, 0.024, 0.145, 0.024, wood, false)
    for (let k = 0; k < 3; k++)
      b.box(0.3, 0.201, 0.05 + k * 0.129, 0.246, 0.023, 0.125, k === 1 ? '#91502d' : '#ac7243')
    for (let i = 0; i < 6; i++) {
      const x = 0.244 + 0.109 * (i % 2),
        z = 0.061 + Math.floor(i / 2) * 0.13,
        form = (i + count) % 3
      const color = [white, '#88b9aa', '#4c8983'][form]
      const end = (y) => [x, 0.224 + y, z]
      b.beam(end(0), end(0.012), 0.03, '#c79766', 0.029, 10)
      if (!form) {
        b.beam(end(0.011), end(0.058), 0.03, color, 0.053, 10)
        b.beam(end(0.058), end(0.061), 0.053, '#d6b27f', 0.053, 10)
        b.beam(end(0.061), end(0.063), 0.047, '#f9ecd2', 0.047, 10)
      } else {
        oval(b, x, 0.28, z, 0.045, 0.055, 0.045, color, 10)
        const h = form === 1 ? 0.151 : 0.111
        b.beam(end(0.095), end(h), 0.023, color, 0.015, 10)
        b.beam(end(h), end(h + 0.011), 0.023, color, 0.025, 10)
        b.beam(end(h + 0.011), end(h + 0.012), 0.017, '#3e4339', 0.017, 10)
      }
    }
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 5 - k; i++) {
        const x = 0.3 + (i - (4 - k) / 2) * 0.04,
          y = 0.088 + 0.034 * k,
          z = 0.414 - 0.014 * b.rand()
        b.beam([x, y, 0.203], [x, y, z], 0.02, '#694332', 0.02, 6)
        b.beam([x, y, z], [x, y, z + 0.003], 0.016, '#dca462', 0.016, 6)
      }
  })
}
function garden(b, t, q) {
  const water = t === 'lotus',
    rice = t === 'rice'
  const sections = lotSections(b.site?.x, b.site?.r)
  b.box(0, 0, 0, 0.999, 0.03, 1, water ? '#559e97' : rice ? '#b99b51' : '#98ac57', false, sections)
  if (water) {
    for (let i = 0; i < (b.look === 2 ? 39 : 24); i++) {
      const x = b.rand() * 0.79 - 0.396,
        z = b.rand() * 0.79 - 0.396
      const flower = b.look !== 2 && i % (b.look === 1 ? 3 : 5) === 0
      pondLotus(b, x, 0.03, z, 0.048 + b.rand() * 0.041, flower, b.look === 1)
    }
  } else if (rice) return paddy(b, b.look)
  else
    for (let j = -2; j <= 2; j++) {
      // Clipped hedges, with new growth breaking the top of each row.
      for (let i = -4; i <= 4; i++) {
        const x = j * (b.look === 1 ? 0.16 : 0.19) + (b.look === 1 ? 0.07 * Math.sin(i * 0.636) : 0)
        const z = i * 0.096
        const hue = j % 2 ? '#517f48' : '#749749'
        const y = 0.076 + b.rand() * 0.04
        b.ball(x, y, z, 0.094, 0.095, 0.106, hue, 0.22)
        for (let k = 0; k < 5; k++) {
          const l = x + 0.136 * (b.rand() - 0.5),
            v = z + 0.08 * (b.rand() - 0.5)
          b.tri(
            [l - 0.034, y + 0.068, v],
            [l + 0.032, y + 0.095, v + 0.003],
            [l, y + 0.12, v - 0.04],
            k % 2 ? '#91ad55' : hue,
          )
        }
        if (b.look === 2 && i % 2 === 0)
          seasonal(b, 'hedge', [x, y + 0.091, z], () => blossom(b, x, y + 0.091, z, 0.039, white))
      }
    }
  for (let i = 0; i < 4; i++)
    if (!q.edges?.[i])
      b.at(0, 0, 0, (i * TAU) / 4, 1, () =>
        b.box(0, 0.028, 0.466, 1, 0.05, 0.059, water ? stone : wood, false, i % 2 ? 1 : sections),
      )
}
export function special(b, t, q, night) {
  switch (t) {
    case 'arch':
      arch(b, q.roads)
      break
    case 'temple':
    case 'courtHall':
    case 'academy':
    case 'customs':
      civic(b, t, night, q)
      break
    case 'beacon':
      beacon(b, b.look, night)
      break
    case 'library':
    case 'drum':
    case 'bell':
      lookout(b, t, night)
      break
    case 'granary':
      granary(b, b.look)
      break
    case 'pavilion':
    case 'lodge':
      hillside(b, t, night)
      break
    case 'mill':
      watermill(b, b.look, night)
      break
    case 'shipyard':
      shipyard(b, b.look)
      break
    case 'kiln':
      kiln(b)
      break
    case 'lotus':
    case 'rice':
    case 'hedge':
      garden(b, t, q)
      break
    default:
      return false
  }
  return true
}
