import { palaceGate } from './palaceGates.js'
import { additionalSite } from './monuments.js'
import { deshouGarden, xuandeGate } from './songPrecincts.js'
import { standOnPlinth } from './lotFit.js'
import { porcelainCourt } from './sanctuaries.js'
import { ironCourt, ironPortal } from './ironCourt.js'
import { imperialHall, prayerHall, wildGoose } from './dynastyBuildings.js'
import { tone, TAU } from './ink.js'
import { windowFrame } from './finishes.js'
import { lakeStone } from './garden.js'
import { bamboo } from './groves.js'

const red = '#a94029',
  beam = '#683625',
  jade = '#386861',
  gilt = '#d9a954',
  ash = '#50636a',
  chalk = '#ded0ae',
  stone = '#aaa08b',
  sides = [-1, 1]

// A bay of framed screens with an outer colonnade. Dimensions are in
// local coordinates so the small cloisters can use the same joinery.
function timber(b, w, d, h, bays, light, wood = red, open = false) {
  const dx = w / bays
  if (!open) {
    b.part('wall', () => b.box(0, 0, 0, w * 0.96, h * 0.88, d * 0.72, wood === red ? '#932e21' : '#d5bb91'))
    for (const s of sides)
      b.at(0, 0, 0, s > 0 ? 0 : Math.PI, 1, () =>
        b.part('window', () => {
          for (let i = 0; i < bays; i++) {
            const x = dx * (i - (bays - 1) * 0.5),
              door = Math.abs(x) < dx * 0.4
            const y = door ? 0.005 : h * 0.203,
              top = h * 0.78,
              z = d * 0.36
            b.box(x, y, z, dx * 0.84, top - y, 0.018, door ? wood : tone(light, '#d9b679', '#ffd582'), false)
            windowFrame(b, x, y, z - 0.009, dx * 0.84, top - y, door, light)
            if (door) b.line([x, y, z + 0.011], [x, top, z + 0.011], beam)
          }
        }),
      )
  }
  for (const s of sides) {
    const z = d * 0.5 * s
    b.part('beam', () => {
      b.box(0, h * 0.86, z, w + 0.059, h * 0.1, 0.049, wood === red ? jade : beam)
      b.box(0, h * 0.93, z, w + 0.072, 0.012, 0.054, wood === red ? gilt : '#b68c5f', false)
    })
    for (let i = 0; i <= bays; i++) {
      const x = dx * (i - bays / 2),
        r = Math.min(dx * 0.09, h * 0.058)
      b.part('post', () => {
        b.beam([x, 0, z], [x, h * 0.9, z], r, wood, r * 0.91, 7)
        b.beam([x, 0, z], [x, 0.08 * h, z], r * 1.45, stone, r * 1.22, 8)
      })
      b.part('beam', () => {
        b.box(x, h * 0.79, z, r * 3.8, h * 0.073, r * 3.6, wood, false)
        for (const u of sides)
          b.beam(
            [x, h * 0.82, z],
            [x + u * dx * 0.22, h * 0.98, z + s * 0.041],
            r * 0.56,
            wood === red ? jade : beam,
            r * 0.73,
            4,
          )
        b.box(x, h * 0.955, z + s * 0.035, dx * 0.51, 0.021, 0.064, wood === red ? gilt : wood, false)
      })
    }
  }
}
function rail(b, w, y, z, n, paint = chalk) {
  for (const h of [0.02, 0.088]) b.box(0, y + h, z, w, 0.019, 0.018, paint, false)
  for (let i = 0; i <= n; i++) {
    const x = w * (i / n - 0.5)
    b.box(x, y, z, 0.019, 0.123, 0.018, paint, false)
    b.ball(x, y + 0.126, z, 0.014, 0.016, 0.014, paint)
    if (i < n) b.line([x, y + 0.033, z], [x + w / n, y + 0.087, z], stone)
  }
}
function dais(b, w, d, h) {
  b.part('base', () => {
    b.box(0, 0, 0, w, h, d, stone)
    b.box(0, h * 0.75, 0, w + 0.03, h * 0.25, d + 0.038, chalk)
    for (let j = 0; j < 5; j++)
      b.box(0, (h * j) / 5, d * 0.5 + 0.119 - j * 0.03, w * 0.26, h * 0.2, 0.041, chalk)
  })
}
function court(b, north, light, roof, lantern) {
  dais(b, 2.55, 0.77, 0.17)
  const w = north ? 2.11 : 1.39,
    h = north ? 0.61 : 0.56
  b.at(0, 0.17, 0, 0, 1, () => timber(b, w, 0.555, h, north ? 7 : 5, light))
  for (const s of sides) {
    b.at(s * 0.831, 0.17, 0, 0, 1, () => rail(b, 0.784, 0, 0.376, 5))
    lantern(b, s * 0.45, h * 0.77 + 0.17, 0.337, 0.84)
    if (north) lantern(b, s * 0.902, h * 0.77 + 0.17, 0.337, 0.72)
    else
      b.at(s * 1.026, 0.17, 0.012, Math.PI / 2, 0.76, () => {
        timber(b, 0.724, 0.42, 0.4, 3, light, beam, true)
        roof(b, 0.405, 1, 0.692, 0.18, 0.58, ash)
      })
  }
  roof(b, h + 0.17, w + 0.388, 0.965, north ? 0.282 : 0.419, 0.63, north ? '#638379' : '#526977')
  if (north) {
    b.at(0, 1.015, 0, 0, 1, () => timber(b, 1.72, 0.439, 0.29, 7, light))
    roof(b, 1.31, 2.103, 0.76, 0.347, 0.61, '#b98739')
  }
}
function gate(b, key, light, roof, lantern) {
  const imperial = key === 'xuande',
    wings = key === 'wufeng',
    fort = key === 'jingfeng' || key === 'jubao'
  const hue = key === 'jubao' ? '#737573' : fort ? '#998673' : imperial ? '#ba5841' : '#a95940'
  // Keep the centre physically open for the full height of the litter.
  b.part('base', () => {
    for (const s of sides) {
      b.box(s * 0.35, 0, 0, 0.3, 0.587, 0.641, hue)
      b.box(s * 0.35, 0, 0, 0.304, 0.08, 0.657, stone)
      for (const f of sides) {
        const z = f * 0.327
        for (let i = 0; i < 7; i++) {
          const y = 0.081 + 0.069 * i
          b.line([s * 0.205, y, z], [s * 0.499, y, z], fort ? '#746556' : '#99442e')
          b.line([s * (i % 2 ? 0.39 : 0.318), y, z], [s * (i % 2 ? 0.39 : 0.318), y + 0.066, z], '#80533e')
        }
        if (!fort)
          for (const u of imperial ? [0.277, 0.417] : [0.35]) {
            const x = s * u,
              w = imperial ? 0.109 : 0.171
            b.box(x, 0, z, w + 0.021, 0.366, 0.022, beam)
            b.box(x, 0, z + f * 0.011, w, 0.345, 0.025, '#96291d', false)
            for (const half of sides)
              for (let k = 1; k <= 5; k++)
                b.ball(x + half * w * 0.234, k * 0.057, z + f * 0.026, 0.007, 0.007, 0.005, gilt)
          }
      }
      b.box(s * 0.198, 0, 0, 0.024, 0.56, 0.675, beam)
    }
    b.box(0, 0.516, 0, 1, 0.112, 0.644, hue)
    b.box(0, 0.615, 0, 1.031, 0.036, 0.69, chalk)
    b.box(0, 0.494, 0, 0.471, 0.041, 0.687, beam)
  })
  for (const s of sides) {
    if (fort) {
      for (let i = -4; i <= 4; i++) b.box(i * 0.111, 0.65, s * 0.32, 0.066, 0.083, 0.044, stone)
      for (let j = -2; j <= 2; j++) b.box(s * 0.485, 0.65, j * 0.109, 0.045, 0.083, 0.066, stone)
    } else rail(b, 0.97, 0.65, s * 0.321, 8)
    lantern(b, 0.167 * s, 0.494, 0.358, 0.718)
  }
  if (key === 'jubao') {
    for (const s of sides)
      for (let j = 0; j < 9; j++)
        b.box(0.423 * s, j * 0.071, -0.349 + j * 0.078, 0.138, 0.071, 0.085, '#8a8271')
  }
  const width = wings ? 0.439 : fort ? 0.626 : 0.813
  const h = fort ? 0.283 : imperial ? 0.358 : 0.333
  b.at(0, 0.657, wings ? -0.09 : 0, 0, 1, () =>
    timber(b, width, 0.382, h, imperial ? 5 : 3, light, fort ? beam : red),
  )
  roofAt(0, 0.657 + h, wings ? -0.09 : 0, width + 0.2, 0.663, fort ? 0.24 : 0.211, imperial ? '#bd8938' : ash)
  if (wings || imperial) {
    b.at(0, 0.806 + h, wings ? -0.09 : 0, 0, 1, () => timber(b, width * 0.8, 0.298, 0.213, 3, light))
    roofAt(0, 1.02 + h, wings ? -0.09 : 0, width + 0.095, 0.527, 0.205, imperial ? '#d79f41' : '#44766b')
  }
  if (wings) {
    for (const s of sides)
      for (const front of sides)
        b.at(s * 0.375, 0.655, front * 0.157, 0, 0.466, () => {
          timber(b, 0.406, 0.398, front > 0 ? 0.704 : 0.558, 2, light)
          roof(b, front > 0 ? 0.705 : 0.559, 0.637, 0.61, 0.284, 0.18, '#54796f')
        })
  }
  if (key === 'shunyu') {
    for (const s of sides) {
      b.beam([s * 0.45, 0.65, 0], [s * 0.45, 1.51, 0], 0.012, beam)
      b.ball(s * 0.45, 1.515, 0, 0.019, 0.025, 0.019, gilt)
      const pt = (i, j) => [s * (0.45 - 0.14 * i), 1.478 - 0.193 * j - 0.017 * i, 0.035 * Math.sin(i * 4)]
      for (let i = 0; i < 5; i++)
        b.quad(pt(i / 5, 0), pt((i + 1) / 5, 0), pt((i + 1) / 5, 1), pt(i / 5, 1), i === 4 ? gilt : red)
    }
  }
  function roofAt(x, y, z, w, d, h, tile) {
    b.at(x, y, z, 0, 1, () => roof(b, 0, w, d, h, 0.5, tile))
  }
}

// Each face is a chord of the same octagon. Corners turn up along the
// eaves and the top rings taper independently from the brick core.
function pagoda(b, iron, light, porcelain = false) {
  const n = porcelain ? 9 : iron ? 13 : 5,
    largeIron = iron && b.site?.plaza,
    dt = TAU / 8
  const point = (j, r, y) => [Math.sin((j - 0.5) * dt) * r, y, Math.cos((j - 0.5) * dt) * r]
  function belt(r, y, r2, y2, c) {
    for (let j = 0; j < 8; j++) {
      const a = point(j, r, y),
        d = point(j + 1, r, y)
      b.quad(a, d, point(j + 1, r2, y2), point(j, r2, y2), c)
      b.line(a, d, '#563d32')
    }
  }
  const fired = '#744833',
    patina = '#4d625d'
  b.part('base', () => {
    belt(0.459, 0, 0.438, 0.075, stone)
    belt(0.438, 0.075, 0.47, 0.108, chalk)
    belt(0.47, 0.108, 0.001, 0.108, chalk)
  })
  standOnPlinth(b)
  const radius = (t) => largeIron ? 0.353 - 0.177 * t : 0.321 - (iron ? 0.165 : 0.091) * t
  let y = 0.109
  for (let i = 0; i < n; i++) {
    const t = i / n,
      r = radius(t),
      step = porcelain
        ? 0.411 - 0.106 * t
        : iron
          ? (largeIron && i ? 0.192 : 0.208) - 0.056 * t + (i === 0 ? 0.116 : 0)
          : 0.488 - 0.095 * t,
      h = step * (largeIron ? 0.835 : 0.75)
    const wide = r + (largeIron ? 0.067 : iron ? 0.082 : 0.176),
      body = porcelain ? '#f6f0df' : iron ? fired : '#dbb17d'
    b.part('wall', () => {
      belt(r, y, r * 0.973, y + h, body)
      if (iron)
        for (let k = 1; k < 5; k++)
          belt(
            r * (1 - 0.005 * k),
            y + h * k * 0.175,
            r * (1 - 0.005 * k),
            y + h * k * 0.175 + 0.003,
            k % 2 ? '#845640' : '#8b6747',
          )
    })
    for (let j = 0; j < 8; j++)
      b.at(0, y, 0, j * dt, 1, () => {
        const z = r * 0.92,
          w = r * 0.28
        b.part('window', () => {
          if (largeIron && !i && !j) return ironPortal(b, r, h, light)
          const dark = (j + i) % 2 === 0
          b.box(
            0,
            h * 0.14,
            z,
            w,
            h * 0.57,
            0.012,
            dark ? tone(light, '#382422', '#ffce75') : iron ? '#a47647' : red,
          )
          if (iron) {
            b.ball(0, h * 0.7, z, w * 0.51, h * 0.158, 0.009, dark ? '#432c21' : '#a67743')
            if (!dark) b.ball(0, h * 0.48, z + 0.012, w * 0.21, h * 0.187, 0.01, '#ca9856')
            // Thin bars of light under the arches, scattered among the
            // unlit niches rather than a continuous illuminated band.
            if (largeIron && dark && (i * 3 + j) % 5 < 2) {
              const paper = tone(light, '#493124', '#e4a258')
              b.finish(2, () => {
                for (const s of sides) {
                  const p = (u, v) => [s * w * u, v * h, z + 0.01]
                  b.quad(p(0.055, 0.2), p(0.329, 0.2), p(0.329, 0.65), p(0.055, 0.73), paper)
                }
              })
            }
          } else windowFrame(b, 0, h * 0.137, z - 0.009, w, h * 0.58, !dark, light)
          for (const s of sides)
            b.line([s * w * 0.62, h * 0.074, z + 0.006], [s * w * 0.62, h * 0.77, z + 0.006], '#603429')
        })
        const u = point(1, r, 0)
        b.beam(
          u,
          [u[0] * 0.978, h, u[2] * 0.978],
          0.015,
          porcelain ? chalk : iron ? '#563628' : red,
          0.013,
          6,
        )
        if (!iron && !porcelain) {
          const a = point(0, wide * 0.822, 0.025),
            c = point(1, wide * 0.822, 0.025)
          b.beam(a, [a[0], h, a[2]], 0.016, red, 0.014, 6)
          for (const q of [0.03, 0.116]) b.beam([a[0], q, a[2]], [c[0], q, c[2]], 0.009, beam)
          for (let k = 1; k <= 3; k++) b.box(a[0] * (1 - k * 0.5), 0.03, a[2], 0.01, 0.084, 0.009, red, false)
          b.box(0, h * 0.816, z + 0.028, r * 0.762, 0.042, 0.11, jade)
        }
      })
    b.part('roof', () => {
      const edge = (j, k, dy = 0) => {
        const a = point(j, wide, 0),
          c = point(j + 1, wide, 0)
        return [
          a[0] * (1 - k) + c[0] * k,
          y + h + dy + (iron ? 0.019 : 0.055) * (1 - 2 * k) ** 2,
          a[2] * (1 - k) + c[2] * k,
        ]
      }
      const head = (j, k) => {
        // Meet the next octagonal wall at its chord, including the
        // intermediate tile vertices, so the deep eaves have no gaps.
        if (largeIron && i < n - 1) {
          const d = radius((i + 1) / n),
            a = point(j, d, y + step),
            c = point(j + 1, d, y + step)
          return [a[0] * (1 - k) + c[0] * k, y + step, a[2] * (1 - k) + c[2] * k]
        }
        return point(
          j + k,
          i === n - 1 ? 0.009 : r * 0.843,
          y + step + (i === n - 1 ? (iron ? 0.078 : 0.172) : 0.025),
        )
      }
      const tiles = porcelain
        ? ['#507964', '#7a9658']
        : iron
          ? ['#885636', '#785139']
          : ['#4e646b', '#5c7777']
      for (let j = 0; j < 8; j++) {
        for (let k = 0; k < 6; k++) {
          const a = k / 6,
            c = (k + 1) / 6
          b.quad(edge(j, a), edge(j, c), head(j, c), head(j, a), tiles[k % 2])
          b.quad(edge(j, a), edge(j, c), edge(j, c, -0.024), edge(j, a, -0.024), iron ? '#583622' : red)
          if (largeIron) {
            const under = (t) => {
              const [u, , v] = edge(j, t)
              return [u * 0.69, y + h - 0.013, v * 0.69]
            }
            b.quad(edge(j, a, -0.024), edge(j, c, -0.024), under(c), under(a), '#583729')
          }
          b.line(edge(j, a), head(j, a), iron ? '#aa8055' : '#86a09b')
        }
        b.beam(edge(j, 0), head(j, 0), 0.011, iron ? fired : patina, 0.008, 5)
        if (!iron || i % 2 === 0) {
          const p = edge(j, 0, -0.044)
          b.line(edge(j, 0), p, beam)
          b.beam(p, [p[0], p[1] - 0.022, p[2]], 0.008, gilt, 0.018, 6)
        }
      }
      belt(r * 1.034, y + h * 0.8, r * 1.093, y + h * 0.956, iron ? '#583b30' : jade)
      if (!iron && i < n - 1) belt(wide * 0.884, y + step - 0.039, wide * 0.879, y + step, red)
      if (!iron && i < n - 1) belt(wide * 0.879, y + step, 0.004, y + step, chalk)
    })
    y += step
  }
  b.part('finish', () => {
    b.beam([0, y, 0], [0, y + 0.504, 0], 0.044, patina, 0.005, 8)
    b.ball(0, y + 0.145, 0, 0.068, 0.071, 0.068, gilt)
    for (let j = 0; j < 7; j++) {
      const a = y + 0.207 + 0.029 * j
      const hue = largeIron && j % 2 === 0 ? '#a38249' : patina
      b.beam([0, a, 0], [0, a + 0.015, 0], 0.075 - 0.006 * j, hue, 0.051 - 0.006 * j, 8)
    }
    b.ball(0, y + 0.458, 0, 0.028, 0.036, 0.028, gilt)
  })
}

function academy(b, light, roof, lantern) {
  dais(b, 0.879, 0.679, 0.075)
  b.at(0, 0.075, -0.177, 0, 1, () => timber(b, 0.711, 0.28, 0.366, 3, light, beam, true))
  b.box(0, 0.075, -0.304, 0.687, 0.315, 0.024, '#d8c09a')
  for (const side of sides) {
    b.at(side * 0.35, 0.075, 0.191, Math.PI / 2, 0.531, () => {
      timber(b, 0.513, 0.263, 0.341, 3, light, beam, true)
      roof(b, 0.342, 0.781, 0.44, 0.167, 0.62, ash)
    })
    b.part('window', () => {
      b.box(side * 0.245, 0.079, -0.262, 0.144, 0.251, 0.066, beam)
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 3; j++)
          b.box(
            side * 0.245,
            0.094 + 0.044 * i + 0.01 * j,
            -0.229,
            0.127 - 0.011 * j,
            0.01,
            0.047,
            ['#967349', '#6e8783', '#e7d7ae'][(j + i) % 3],
            false,
          )
    })
    for (let j = 0; j < 2; j++) {
      const x = side * 0.137,
        z = 0.112 + 0.144 * j
      b.box(x, 0.075, z, 0.128, 0.058, 0.052, beam)
      b.box(x, 0.132, z, 0.169, 0.015, 0.082, '#95603b')
      b.box(x, 0.148, z, 0.086, 0.006, 0.058, '#f2e4c5', false)
      b.line([x, 0.155, z - 0.026], [x, 0.155, z + 0.027], stone)
    }
    lantern(b, side * 0.311, 0.391, 0.016, 0.606)
  }
  b.box(0, 0.08, -0.107, 0.172, 0.092, 0.079, '#874524')
  b.box(0, 0.169, -0.107, 0.2, 0.015, 0.09, beam)
  b.box(0, 0.201, -0.288, 0.098, 0.163, 0.019, '#f4e2b4')
  for (let i = -1; i <= 1; i++) b.line([i * 0.024, 0.231, -0.277], [i * 0.024, 0.338, -0.277], beam)
  b.at(0, 0, -0.162, 0, 1, () => roof(b, 0.44, 0.989, 0.591, 0.241, 0.668, ash))
}
function retreat(b, royal, light, roof, lantern) {
  const wood = royal ? red : beam
  b.part('base', () => {
    b.box(0, 0, 0, 0.92, 0.046, 0.86, '#98a16c')
    // Lobed pond, stone coping and fine reflected strokes.
    const shore = (i, h, k) => {
      const a = (i * TAU) / 32,
        f = k * (0.96 + 0.09 * Math.sin(3 * a) + 0.055 * Math.cos(5 * a))
      return [0.366 * Math.sin(a) * f, h, 0.155 + 0.198 * Math.cos(a) * f]
    }
    for (let i = 0; i < 32; i++) {
      b.tri([0, 0.05, 0.14], shore(i, 0.05, 1), shore(i + 1, 0.05, 1), i % 3 ? '#679a89' : '#75a595')
      b.quad(
        shore(i, 0.051, 1),
        shore(i + 1, 0.051, 1),
        shore(i + 1, 0.071, 1.12),
        shore(i, 0.071, 1.12),
        i % 2 ? stone : chalk,
      )
      if (i % 3 === 1) b.line(shore(i, 0.052, 0.69), shore(i + 1, 0.052, 0.67), '#c4d1ae')
    }
  })
  b.at(0.037, 0.042, -0.227, 0, 1, () => {
    timber(b, 0.636, 0.229, 0.327, 3, light, wood)
    roof(b, 0.327, 0.861, 0.46, 0.234, 0.57, royal ? '#577973' : ash)
  })
  if (royal) {
    b.at(-0.314, 0.044, 0.029, Math.PI / 2, 0.628, () => {
      timber(b, 0.542, 0.223, 0.342, 3, light, red, true)
      roof(b, 0.342, 0.782, 0.398, 0.182, 0.76, ash)
    })
    b.at(-0.306, 0.08, 0.212, 0, 0.5, () => {
      timber(b, 0.354, 0.36, 0.417, 2, light, red, true)
      roof(b, 0.421, 0.67, 0.669, 0.292, 0, jade)
    })
    lantern(b, 0.244, 0.337, -0.057, 0.672)
    b.at(0.282, 0.04, 0.1, 0, 0.446, () => lakeStone(b))
  } else {
    b.at(-0.325, 0.035, -0.051, 0, 0.651, () => bamboo(b, 2))
    b.at(0.362, 0.044, 0.143, 0, 0.406, () => bamboo(b, 0))
    b.at(-0.24, 0.046, 0.237, 0, 0.312, () => lakeStone(b))
  }
  for (let j = 0; j < 12; j++) {
    const x = royal ? -0.088 + 0.015 * j : 0.115
    const z = -0.046 + j * 0.041,
      h = 0.077 + 0.051 * Math.sin((j * Math.PI) / 11)
    b.box(x, h, z, 0.121, 0.023, 0.046, royal ? chalk : '#b58858')
    if (j % 2 === 1)
      for (const s of sides) b.box(x + s * 0.049, 0.045, z, 0.014, h + 0.038, 0.014, wood, false)
  }
}
export function monument(b, key, light, roof, lantern) {
  b.look = 0
  if (b.site?.wings) {
    if (key === 'deshou') return deshouGarden(b, light, roof, lantern, timber, rail)
    if (key === 'xuande') return xuandeGate(b, light, roof, lantern, timber, rail)
  }
  switch (key) {
    case 'qinian':
      return prayerHall(b, light)
    case 'dayan':
      return wildGoose(b, light)
    case 'baoen':
      porcelainCourt(b, light, roof, lantern, rail)
      return b.at(0, 0.119, 0, 0, 1.155, () => pagoda(b, false, light, true))
    case 'taihe':
    case 'fengtian':
    case 'hanyuan':
      return imperialHall(b, key, light, roof, lantern, timber, rail)
    case 'danfeng':
    case 'wumen':
      return palaceGate(b, key, light, roof, lantern, timber, rail)
    case 'jubao':
      return gate(b, key, light, roof, lantern)
    case 'leifeng':
      return pagoda(b, false, light)
    case 'tie':
      if (b.site?.plaza) return ironCourt(b, light, roof, lantern, timber, () => pagoda(b, true, light))
      return pagoda(b, true, light)
    case 'guide':
    case 'banrui':
      return court(b, key === 'banrui', light, roof, lantern)
    case 'yingtian':
      return academy(b, light, roof, lantern)
    case 'dule':
    case 'deshou':
      return retreat(b, key === 'deshou', light, roof, lantern)
    case 'xuande':
    case 'wufeng':
    case 'shunyu':
    case 'jingfeng':
      return gate(b, key, light, roof, lantern)
    default:
      return additionalSite(b, key, light, roof, lantern, timber, rail)
  }
}
