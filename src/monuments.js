import { jadeIsland } from './jadeIsland.js'
import { TAU, tone } from './ink.js'
import { littleGoose, riverTower } from './landmarkTowers.js'
import { resident } from './guests.js'
import { lingyin, jiming, chaotian, bracketCourse } from './sanctuaries.js'

const sides = [-1, 1],
  gilt = '#ce9b52',
  ash = '#42575b',
  brick = '#aa4f36',
  jade = '#377168',
  snow = '#efe4c8',
  stone = '#b5ac94',
  wood = '#693123'
function socle(b, width, depth, height, c = stone) {
  b.part('base', () => {
    const sections = Math.ceil(width * 4)
    b.box(0, 0, 0, width, height, depth, c, true, sections)
    b.box(0, height - 0.028, 0, width + 0.036, 0.028, depth + 0.04, snow, true, sections)
    for (let i = 0; i < 5; i++)
      b.box(
        0,
        (height * i) / 5,
        Math.min(0.49, depth / 2 + 0.105) - i * 0.021,
        0.34,
        height / 5,
        0.033,
        '#c9bda4',
      )
  })
}

function awning(b, s, market, lantern) {
  const dye = market ? (s > 0 ? '#265c70' : '#a64332') : s > 0 ? '#af7440' : '#598379'
  b.at(s * 1.021, 0.071, 0.23, 0, 1, () => {
    if (!market) {
      // Oiled paper parasols on the book stalls, with bamboo ribs.
      b.beam([0, 0, -0.059], [0, 0.59, -0.059], 0.014, wood, 0.01, 6)
      b.ball(0, 0.586, -0.059, 0.019, 0.031, 0.019, gilt)
      const shade = (i, k) => {
        const a = (i * TAU) / 18
        return [0.345 * k * Math.cos(a), 0.571 - 0.103 * k * k, -0.059 + 0.293 * k * Math.sin(a)]
      }
      b.part('roof', () => {
        for (let j = 0; j < 18; j++) {
          const hue = s > 0 ? '#b56840' : '#bf9146'
          b.tri(shade(j, 0), shade(j, 0.49), shade(j + 1, 0.49), hue, 1.13)
          b.quad(shade(j, 0.49), shade(j, 1), shade(j + 1, 1), shade(j + 1, 0.49), hue, j % 2 ? 1 : 0.95)
          b.path([shade(j, 0), shade(j, 0.49), shade(j, 1), shade(j + 1, 1)], '#865633')
        }
      })
      b.box(0.235 * s, 0.036, 0.016, 0.035, 0.312, 0.024, wood, false)
    } else {
      for (const u of sides) b.beam([u * 0.299, 0, -0.056], [u * 0.299, 0.457, -0.056], 0.012, wood)
      for (let j = 0; j < 9; j++) {
        const pt = (k, t) => [
          (k / 9 - 0.5) * 0.705,
          0.46 - 0.126 * t + 0.023 * Math.sin((k / 9) * Math.PI),
          -0.229 + 0.45 * t,
        ]
        b.quad(pt(j, 0), pt(j + 1, 0), pt(j + 1, 1), pt(j, 1), j % 3 ? dye : '#dfb981')
        const a = pt(j, 1),
          d = pt(j + 1, 1)
        b.quad(a, d, [d[0], d[1] - 0.039, d[2]], [a[0], a[1] - 0.039, a[2]], dye)
        b.line(a, d, '#f0cd8c')
      }
    }
    b.box(0, 0, 0.13, 0.58, 0.108, 0.175, '#915637')
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.102
      if (market && s > 0) {
        const c = j % 2 ? '#297373' : '#c38949'
        b.ball(x, 0.15, 0.137, 0.042, 0.047, 0.042, c)
        b.beam([x, 0.16, 0.137], [x, 0.21, 0.137], 0.019, c, 0.014)
      } else
        for (let k = 0; k < 3; k++)
          b.box(x, 0.111 + k * 0.019, 0.137, 0.086, 0.018, 0.118, ['#d2ad6d', '#a9bbad', '#e9d19e'][k], false)
    }
    if (market) lantern(b, 0.3 * s, 0.304, 0.206, 0.486)
    b.occupants(() =>
      b.at(market ? 0 : -s * 0.122, 0, -0.041, -Math.PI / 2, 0.89, () =>
        resident(b, s + 3, 'neighbour', s > 0 ? '#4a6659' : '#965435', true),
      ),
    )
  })
}
function marketCourt(b, market, light, roof, lantern, timber, rail) {
  socle(b, 2.831, 0.777, 0.069)
  const tiles = market ? '#395461' : '#4c5f55'
  b.at(0, 0.069, -0.095, 0, 1, () => {
    const w = market ? 0.716 : 1.238
    const h = market ? 0.467 : 0.735
    timber(b, w, 0.412, h, market ? 3 : 5, light, market ? '#8c4730' : brick, !market)
    bracketCourse(b, w, 0.412, h, market ? 3 : 5)
    roof(b, h, w + 0.314, 0.724, market ? 0.238 : 0.437, 0.59, tiles)
    if (market) {
      b.at(0, h + 0.132, 0, 0, 1, () => {
        timber(b, 0.626, 0.354, 0.364, 3, light)
        for (const s of sides) rail(b, 0.717, 0, s * 0.236, 6, brick)
        roof(b, 0.364, 0.998, 0.619, 0.252, 0.45, tiles)
      })
    } else {
      // Shadowed passage through the temple market, with shuttered
      // side bays. Both central rows of posts stay visible within.
      for (const s of sides)
        b.at(s * 0.366, 0, 0, 0, 1, () => {
          timber(b, 0.349, 0.278, 0.437, 2, light, wood)
          for (let k = -1; k <= 1; k++) b.box(0.105 * k, 0.027, 0.16, 0.078, 0.151, 0.032, brick, false)
        })
      b.box(0, 0.393, 0.181, 0.739, 0.046, 0.064, wood)
      b.beam([0, 0.316, 0.223], [0, 0.316, 0.245], 0.066, gilt, 0.063, 8)
      b.beam([0, 0.316, 0.245], [0, 0.316, 0.249], 0.045, jade, 0.044, 8)
      b.box(0, 0.368, 0.233, 0.018, 0.046, 0.013, wood, false)
    }
    for (const s of sides) lantern(b, s * w * 0.367, h - 0.124, 0.258, 0.743)
  })
  for (const s of sides) {
    awning(b, s, market, lantern)
    b.at(1.061 * s, 0.069, -0.26, 0, 0.64, () => {
      timber(b, 0.935, 0.256, market ? 0.722 : 0.447, 3, light)
      roof(b, market ? 0.722 : 0.447, 1.18, 0.478, 0.223, 0.49, tiles)
    })
  }
}

function tavern(b, light, roof, lantern, timber, rail) {
  socle(b, 2.803, 0.821, 0.081)
  // Five pavilions and two suspended galleries. The wings step down
  // towards the street, exposing the open upper storeys of the centre.
  for (const i of [-2, -1, 0, 1, 2]) {
    const big = i === 0,
      side = Math.abs(i) === 2
    const x = i * 0.564,
      z = side ? 0.192 : big ? -0.015 : -0.246
    const w = big ? 0.684 : side ? 0.487 : 0.358
    let y = 0.081
    for (let j = 0; j < (big ? 3 : 2); j++) {
      const height = big && j > 0 ? 0.422 : 0.318
      b.at(x, y, z, 0, 1, () => {
        timber(b, w, 0.314, height, 3, light, brick, j === 1 && side)
        b.box(0, 0, 0, w + 0.067, 0.031, 0.451, wood)
        if (j) rail(b, w + 0.038, 0.023, 0.215, 5, brick)
        for (const s of sides) lantern(b, s * w * 0.39, height - 0.03, 0.203, 0.56)
        roof(b, height - 0.002, w + 0.119, 0.551, j === 2 ? 0.221 : 0.141, 0.51, side ? '#456261' : ash)
      })
      y += height + 0.088
    }
  }
  for (const s of sides) {
    b.at(0.699 * s, 0.45, 0.138, 0, 1, () => {
      b.box(0, 0, 0, 0.748, 0.043, 0.231, wood)
      for (const f of sides) rail(b, 0.736, 0.043, f * 0.111, 8, brick)
      for (let i = -2; i <= 2; i++) lantern(b, i * 0.132, -0.008, 0.089, 0.54)
      b.occupants(() =>
        b.at(0, 0.043, 0, 0, 0.95, () => resident(b, 3 + s, 'woman', s > 0 ? '#cd8765' : jade)),
      )
    })
  }
}

function drumTower(b, light, roof, lantern, timber, rail) {
  // Wide red masonry plinth with five arched openings. The drum hall is
  // open between columns so the skins, stands and pegs are visible.
  b.part('base', () => {
    b.box(0, 0, 0, 2.269, 0.432, 0.744, '#ab4730')
    b.box(0, 0.432, 0, 2.305, 0.028, 0.784, snow)
  })
  for (const s of sides) {
    rail(b, 2.24, 0.462, s * 0.364, 16)
    b.at(0, 0, 0, s > 0 ? 0 : Math.PI, 1, () => {
      b.part('wall', () => {
        for (let i = -2; i <= 2; i++) {
          const x = i * 0.406,
            w = i ? 0.096 : 0.124
          b.box(x, 0.005, 0.375, w * 2, 0.204, 0.011, wood, false)
          b.ball(x, 0.205, 0.375, w, w, 0.009, wood)
          for (let j = 0; j < 12; j++) {
            const p = (a) => [x + w * Math.cos(a), 0.205 + w * Math.sin(a), 0.386]
            b.beam(p((j * Math.PI) / 12), p(((j + 1) * Math.PI) / 12), 0.011, stone)
          }
          for (const k of sides) b.box(x + w * k, 0.006, 0.381, 0.019, 0.204, 0.022, stone, false)
          b.box(x, 0.006, 0.382, 0.006, 0.229, 0.008, '#392c24', false)
        }
        b.box(0, 0.382, 0.374, 2.27, 0.023, 0.018, '#d4ad79', false)
      })
    })
    for (const x of [0.349, 0.846]) lantern(b, s * x, 0.96, 0.314, 0.73)
  }
  b.at(0, 0.464, 0, 0, 1, () => timber(b, 1.952, 0.549, 0.606, 7, light, '#a94029', true))
  b.part('window', () => {
    b.box(0, 0.481, -0.249, 1.926, 0.442, 0.021, '#502e23')
    for (let j = -3; j <= 3; j++) {
      const x = (j * 1.952) / 7,
        r = j ? 0.093 : 0.132
      b.box(x, 0.468, 0.078, 0.169, 0.143, 0.222, wood)
      b.beam([x, 0.696, -0.051], [x, 0.696, 0.197], r, brick, r, 16)
      b.beam([x, 0.696, 0.198], [x, 0.696, 0.216], r * 0.96, '#e4bc83', r * 0.96, 16)
      for (let k = 0; k < 12; k++) {
        const a = (TAU * k) / 12
        b.ball(x + Math.cos(a) * r * 0.845, 0.696 + Math.sin(a) * r * 0.845, 0.219, 0.007, 0.007, 0.004, wood)
      }
    }
  })
  for (let i = 0; i < 3; i++) {
    const y = 1.068 + i * 0.29
    if (i) b.at(0, y - 0.194, 0, 0, 1, () => timber(b, 1.781 - 0.083 * i, 0.469, 0.203, 7, light))
    roof(b, y, 2.404 - 0.138 * i, 0.902 - 0.087 * i, i === 2 ? 0.302 : 0.186, 0.67, i === 2 ? '#42635d' : ash)
  }
}

// Draped silk follows each bay, gathering into two heavier folds at the
// columns. A narrow woven border is part of the cloth, not a bright line.
function ziYunDrape(b, width, inside) {
  const point = (i, v) => {
    const t = i / 12,
      drop = Math.sin(Math.PI * t),
      fold = Math.cos(t * TAU * 3)
    return [width * (t - 0.5), -v * (0.039 + 0.061 * drop), 0.011 * fold + 0.013 * drop * v]
  }
  b.part('window', () => {
    for (let i = 0; i < 12; i++) {
      const dye = inside ? '#865157' : '#714657'
      b.quad(
        point(i, 0),
        point(i + 1, 0),
        point(i + 1, 0.88),
        point(i, 0.88),
        dye,
        0.92 + 0.18 * Math.sin(1.57 * i),
      )
      b.quad(point(i, 0.88), point(i + 1, 0.88), point(i + 1, 1), point(i, 1), '#b58a5b')
    }
  })
}

function ziYunRail(b, span, count) {
  const w = span / count
  b.part('beam', () => {
    b.box(0, 0.096, 0, span + 0.023, 0.019, 0.027, brick, false)
    b.box(0, 0.025, 0, span, 0.015, 0.017, wood, false)
    for (let i = 0; i < count; i++) {
      const x = i * w - span / 2
      b.box(x, 0, 0, 0.022, 0.13, 0.022, brick, false)
      b.beam([x, 0.126, 0], [x, 0.143, 0], 0.017, gilt, 0.009, 6)
      for (const s of sides) {
        b.beam([x, 0.064, 0], [x + w / 2, 0.064 + s * 0.032, 0], 0.007, brick, 0.007, 4)
        b.beam([x + w / 2, 0.064 + s * 0.032, 0], [x + w, 0.064, 0], 0.007, brick, 0.007, 4)
      }
    }
  })
}

function ziYunLodge(b, light, roof, lantern, timber) {
  // Five enclosed bays on the stone dais. The end walls have separate
  // paper screens behind the columns rather than an unbroken red wall.
  socle(b, 0.91, 0.728, 0.134)
  b.part('base', () => {
    b.box(0, 0.026, 0, 0.933, 0.022, 0.742, '#d8cdb0', false)
    for (const s of sides) {
      b.beam([s * 0.18, 0.038, 0.476], [s * 0.18, 0.151, 0.376], 0.023, '#d4c6ab', 0.023, 4)
      for (let i = 1; i < 4; i++)
        b.line(
          [s * i * 0.139, 0.134, 0.259],
          [s * i * 0.139, 0.134, 0.382],
          tone(light, '#9b8f77', '#494034'),
        )
    }
  })
  const brackets = (w, d, h, n) =>
    b.at(0, h, 0, 0, 0.69, () => bracketCourse(b, w / 0.69, d / 0.69, 0, n, '#2e5d59'))
  b.at(0, 0.134, 0, 0, 1, () => {
    timber(b, 0.745, 0.505, 0.407, 5, light)
    brackets(0.745, 0.505, 0.407, 5)
    for (const s of sides) {
      b.at(s * 0.358, 0, 0, (s * Math.PI) / 2, 1, () => {
        b.part('window', () => {
          for (const u of sides) {
            b.box(u * 0.087, 0.085, 0.009, 0.137, 0.224, 0.012, tone(light, '#d4ad77', '#ffd384'), false)
            for (let i = -2; i <= 2; i++)
              b.box(u * 0.087 + 0.024 * i, 0.083, 0.018, 0.006, 0.227, 0.008, wood, false)
          }
          for (const y of [0.075, 0.131, 0.259, 0.305]) b.box(0, y, 0.02, 0.341, 0.011, 0.015, wood, false)
          b.box(0, 0.328, 0.015, 0.54, 0.055, 0.052, jade, false)
        })
        b.beam([0, 0, 0.045], [0, 0.381, 0.045], 0.017, brick)
      })
      b.at(0, 0, s * 0.194, s < 0 ? Math.PI : 0, 1, () =>
        b.part('window', () => {
          b.box(0, 0.008, 0.013, 0.146, 0.016, 0.045, wood, false)
          b.box(0, 0.263, 0.009, 0.153, 0.04, 0.022, '#663222', false)
          b.box(0, 0.268, 0.024, 0.125, 0.029, 0.012, '#366058', false)
          for (const u of sides) {
            b.box(u * 0.069, 0.013, 0.013, 0.013, 0.26, 0.023, wood, false)
            for (const y of [0.061, 0.189, 0.227])
              for (let j = 1; j <= 3; j++) b.ball(u * j * 0.016, y, 0.012, 0.0036, 0.0036, 0.002, gilt)
            b.path(
              [
                [u * 0.055, 0.279, 0.032],
                [u * 0.022, 0.279, 0.032],
                [0, 0.29, 0.032],
              ],
              '#c18c49',
            )
          }
        }),
      )
      for (const u of sides) lantern(b, u * 0.296, 0.313, s * 0.314, 0.5, 0.29)
    }
    roof(b, 0.408, 0.935, 0.842, 0.146, 0.556, '#485e65')
    b.part('beam', () => {
      b.box(0, 0.466, 0, 0.651, 0.079, 0.399, '#66362b', false)
      for (const s of sides) {
        for (let i = -4; i <= 4; i++) b.box(0.084 * i, 0.504, s * 0.247, 0.033, 0.05, 0.132, '#8f422c', false)
        b.box(0, 0.519, s * 0.307, 0.834, 0.029, 0.029, jade, false)
      }
      b.box(0, 0.543, 0, 0.847, 0.029, 0.633, wood, '#4b2e24')
    })
  })
  // Deep, open viewing gallery with hanging woven panels on both faces.
  b.at(0, 0.706, 0, 0, 1, () => {
    timber(b, 0.615, 0.398, 0.431, 3, light, brick, true)
    brackets(0.615, 0.398, 0.431, 3)
    for (const s of sides) {
      b.at(0, 0, 0.301 * s, s < 0 ? Math.PI : 0, 1, () => ziYunRail(b, 0.81, 6))
      b.at(s * 0.405, 0, 0, (s * Math.PI) / 2, 1, () => ziYunRail(b, 0.602, 4))
      b.at(s * 0.307, 0.343, 0, (s * Math.PI) / 2, 1, () => ziYunDrape(b, 0.398, true))
      for (let i = -1; i <= 1; i++)
        b.at(i * 0.205, 0.345, 0.195 * s, s < 0 ? Math.PI : 0, 1, () => ziYunDrape(b, 0.205, !i))
      for (const u of sides) lantern(b, s * 0.309, 0.327, u * 0.27, 0.565, 0.344)
      b.part('window', () => {
        b.box(0.25 * s, 0, 0, 0.071, 0.054, 0.246, wood, false)
        b.box(0.25 * s, 0.054, 0, 0.111, 0.022, 0.265, '#b06845', false)
        b.box(0.25 * s, 0.076, 0, 0.097, 0.023, 0.173, '#9e605f', false)
      })
    }
    roof(b, 0.431, 0.935, 0.751, 0.257, 0.613, '#415f64')
  })
}

export function additionalSite(b, key, light, roof, lantern, timber, rail) {
  switch (key) {
    case 'ziyun':
      return ziYunLodge(b, light, roof, lantern, timber)
    case 'liuhe':
      return riverTower(b, light)
    case 'xiaoyan':
      return littleGoose(b, light)
    case 'beihai':
      return jadeIsland(b, light)
    case 'fanlou':
      return tavern(b, light, roof, lantern, timber, rail)
    case 'gulou':
      return drumTower(b, light, roof, lantern, timber, rail)
    case 'lingyin':
      return lingyin(b, light, roof, lantern, timber, rail)
    case 'chaotian':
      return chaotian(b, light, roof, lantern, timber, rail)
    case 'jiming':
      return jiming(b, light, roof, lantern, timber, rail)
    case 'xishi':
    case 'xiangguo':
      return marketCourt(b, key === 'xishi', light, roof, lantern, timber, rail)
    default:
      throw new Error('未知古迹 ' + key)
  }
}
