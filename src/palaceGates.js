// The three-cell palace gates share closed side passages and an open
// processional route. Dimensions are in the frame of the guard posts.
import { TAU, tone } from './ink.js'
import { bracketCourse } from './sanctuaries.js'

const sides = [-1, 1],
  cinnabar = '#a94029',
  timberBrown = '#633528',
  stone = '#c2af91',
  marble = '#e2d3b5',
  bronze = '#c79a53',
  earth = '#ba855b',
  vermilion = '#b54b34',
  coping = 0.743,
  platform = 0.842

// The guard stands 0.464 from the centre. Only the walk between the
// guards is at road height. The side aprons stop below their boots.
function pavement(b, tang) {
  for (let i = 0; i < 8; i++) {
    const z = 0.023 + (i - 3.5) * 0.126
    b.box(0, 0, z, 0.513, 0.018, 0.126, i % 2 ? '#c5b69d' : '#d5c4a7', false)
    const x = i % 2 ? 0.071 : -0.071
    b.line([x, 0.019, z - 0.062], [x, 0.019, z + 0.062], '#a1937a')
  }
  for (const side of sides) {
    const width = tang ? 1.236 : 0.663
    b.box(side * (0.256 + width / 2), -0.015, 0.023, width, 0.015, 1.007, '#b9a88f', false)
    for (const f of sides) {
      const z = f > 0 ? 0.517 : -0.473
      const edge = f * (tang ? 0.35 : f > 0 ? 0.07 : 0.452)
      for (let x = 0.51; x < width + 0.25; x += 0.214)
        b.line([side * x, 0.003, edge], [side * x, 0.003, z], '#98866b')
      if (!tang && f > 0)
        for (const v of [0.21, 0.34, 0.47])
          b.line([0.256 * side, 0.003, v], [0.912 * side, 0.003, v], '#998a73')
    }
  }
}

function pier(b, x0, x1, depth, tang) {
  const w = Math.abs(x1 - x0),
    x = (x0 + x1) / 2
  b.box(x, 0.103, 0, w, coping - 0.103, depth, tang ? earth : vermilion, false)
  b.box(x, 0, 0, w, 0.082, depth + 0.021, '#9d907d', false)
  b.box(x, 0.082, 0, w, 0.021, depth + 0.028, stone, false)
  for (const f of sides) {
    const z = f * (depth * 0.5 + 0.001)
    for (let i = 0; i < 6; i++) {
      const y = 0.131 + i * 0.103,
        u = i % 2 ? x0 : x1
      b.tri([u, y, z], [x + 0.017, y, z], [u, y + 0.006, z], tang ? '#a67553' : '#a6402a')
    }
  }
}

// A pair of red plank doors recessed into each side passage. Low relief
// caps instead of full spheres keep all the visible studs in one batch.
function leaves(b, radius, h, face, tang) {
  const w = radius - 0.012,
    z = face - 0.113
  b.part('wall', () => {
    b.box(0, 0.003, z - 0.015, radius * 2, h, 0.026, '#421f1a', false)
    for (const side of sides) {
      const x = side * w * 0.505
      b.box(x, 0.014, z - 0.015, w * 0.971, h - 0.034, 0.039, side > 0 ? '#a43a27' : '#963421', false)
      for (const k of [-1, 1]) {
        const u = x + k * w * 0.181
        b.line([u, 0.021, z + 0.006], [u, h - 0.02, z + 0.006], '#7b301f')
      }
      for (let i = -1; i <= 1; i++)
        for (let j = 0; j < 6; j++) {
          const u = x + i * w * 0.312,
            y = 0.053 + ((h - 0.111) * j) / 5
          const stud = (k) => [
            u + 0.008 * Math.cos((k * TAU) / 6),
            y + 0.008 * Math.sin((k * TAU) / 6),
            z + 0.005,
          ]
          for (let k = 0; k < 6; k++)
            b.tri(stud(k), stud(k + 1), [u, y, z + 0.011], tang ? '#bd955b' : bronze)
        }
      const u = side * w * 0.361,
        y = h * 0.474
      b.ball(u, y + 0.012, z + 0.008, 0.019, 0.021, 0.008, bronze)
      b.path(
        Array.from({ length: 11 }, (_, j) => [
          u + 0.012 * Math.sin((j * TAU) / 10),
          y - 0.003 + 0.016 * Math.cos((j * TAU) / 10),
          z + 0.018,
        ]),
        '#f1c775',
      )
      b.box(side * (w + 0.005), 0, z, 0.014, h, 0.049, timberBrown, false)
    }
    b.box(0, 0, face - 0.055, 2 * radius, 0.019, 0.132, stone, false)
  })
}

// Timber lintels sit on pairs of uprights. The open central bay has a
// clear width of 0.436, including the stone feet of the interior posts.
function tangPassage(b, r, h, depth, open) {
  const face = depth / 2
  b.part('base', () => {
    b.box(0, h, 0, 2 * r, coping - h, depth, earth, false)
    b.box(0, h - 0.021, 0, 2 * r, 0.021, depth, '#45281e', false)
    for (const s of sides) {
      b.box(s * (r - 0.003), 0, 0, 0.009, h, depth, '#78432c', false)
      for (const z of [-0.292, -0.132, 0.132, 0.292]) {
        const x = s * (r - 0.014)
        b.box(x, 0, z, 0.044, 0.057, 0.058, stone, false)
        b.box(x, 0.056, z, 0.033, h - 0.061, 0.041, timberBrown, false)
      }
      const x = (r + 0.003) * s
      b.box(x, 0, 0, 0.047, h, depth + 0.032, '#743321', false)
      b.box(x, 0, 0, 0.059, 0.078, depth + 0.037, stone, false)
    }
  })
  for (const f of sides)
    b.at(0, 0, 0, f < 0 ? Math.PI : 0, 1, () => {
      b.part('beam', () => {
        b.box(0, h - 0.01, face, r * 2 + 0.087, 0.048, 0.055, timberBrown)
        b.box(0, h + 0.036, face, r * 2 + 0.121, 0.014, 0.071, '#bf8854', false)
        for (const s of sides) {
          const x = (r - 0.005) * s
          b.box(x, h - 0.054, face, 0.05, 0.045, 0.046, '#863b25', false)
          b.box(x, h - 0.025, face, 0.088, 0.022, 0.054, '#9e502e', false)
          b.box(x, h - 0.061, face, 0.058, 0.014, 0.049, bronze, false)
        }
      })
      if (!open) leaves(b, r, h - 0.02, face, true)
    })
}

// The arch is a real opening. The same points describe its soffit,
// spandrels, and the cut-stone facing on both sides of the wall.
function vault(b, r, spring, rise, depth, open = false, blind = 0) {
  const face = depth / 2,
    n = 15,
    border = open ? 0.041 : 0.031
  function arch(i, z, d = 0) {
    const a = (Math.PI * i) / n
    return [(r + d) * Math.cos(a), spring + (rise + d) * Math.sin(a), z]
  }
  b.part('base', () => {
    for (let i = 0; i < n; i++)
      b.quad(arch(i, face), arch(i + 1, face), arch(i + 1, -face), arch(i, -face), '#825246')
    for (const s of sides) b.box(s * (r + 0.002), 0, 0, 0.01, spring, depth, '#8d5141', false)
  })
  for (const f of sides)
    b.at(0, 0, 0, f < 0 ? Math.PI : 0, 1, () => {
      b.part('base', () => {
        for (let i = 0; i < n; i++) {
          const p = arch(i, face),
            q = arch(i + 1, face)
          b.quad(p, q, [q[0], coping, face], [p[0], coping, face], vermilion)
          if (f === blind) continue
          const z = face + 0.015,
            a = arch(i, z),
            c = arch(i + 1, z),
            u = arch(i, z, border),
            v = arch(i + 1, z, border)
          b.quad(a, c, v, u, i % 3 ? marble : '#d0bea0')
          b.quad(p, q, c, a, stone)
          b.quad(u, v, arch(i + 1, face, border), arch(i, face, border), '#c6b698')
          b.line(a, u, '#aa977a')
        }
        if (f === blind) return
        for (const side of sides) {
          const x = side * (r + border / 2)
          b.box(x, 0, face, border, spring, 0.031, marble, false)
          b.box(x, 0, face, border + 0.016, 0.089, 0.049, stone, false)
          b.box(x, spring - 0.016, face, border + 0.014, 0.018, 0.042, '#d0ba97', false)
          for (let j = 1; j <= 3; j++)
            b.line(
              [side * r, (spring * j) / 4, face + 0.016],
              [side * (r + border), (spring * j) / 4, face + 0.016],
              '#a3947b',
            )
        }
      })
      if (!open && f !== blind) leaves(b, r, spring + rise - 0.001, face, false)
    })
}

function drumWall(b, tang, depth) {
  const face = depth / 2
  if (tang) tangPassage(b, 0.254, 0.588, depth, true)
  else vault(b, 0.246, 0.46, 0.205, depth, true)
  for (const s of sides) {
    if (tang) {
      for (const [a, c] of [
        [0.254, 0.39],
        [0.75, 0.91],
        [1.27, 1.5],
      ])
        b.part('base', () => pier(b, s * a, s * c, depth, true))
      for (const x of [0.57, 1.09])
        b.at(s * x, 0, 0, 0, 1, () => tangPassage(b, 0.18, x < 1 ? 0.523 : 0.492, depth, false))
    } else {
      // The two side gates of Wumen appear on the rear wall and open
      // towards the courtyard, on the inner faces of the projecting wings.
      for (const [a, c] of [
        [0.246, 0.41],
        [0.75, 1.077],
        [1.353, 1.5],
      ])
        b.part('base', () => pier(b, s * a, s * c, depth, false))
      b.at(s * 0.58, 0, 0, 0, 1, () => vault(b, 0.17, 0.358, 0.154, depth))
      b.at(s * 1.215, 0, 0, 0, 1, () => vault(b, 0.138, 0.296, 0.124, depth, false, 1))
      b.at(s * 1.21, 0, face + 0.223, (-s * Math.PI) / 2, 1, () => {
        b.part('base', () => {
          for (const v of sides) pier(b, v * 0.138, v * 0.223, 0.58, false)
          b.box(0, 0.082, -0.278, 0.438, coping - 0.083, 0.027, vermilion, false)
          b.box(0, 0, -0.291, 0.441, 0.082, 0.027, '#9d907d', false)
          b.box(0, 0.082, -0.291, 0.441, 0.021, 0.031, stone, false)
          // Meet the three courses on the central platform edge to edge.
          b.box(s * 0.009, coping, 0, 0.44, 0.036, 0.607, stone, false)
          b.box(s * 0.016, coping + 0.036, 0, 0.433, 0.022, 0.61, '#958268', false)
          b.box(s * 0.022, platform - 0.041, 0, 0.427, 0.041, 0.614, marble, false)
        })
        vault(b, 0.138, 0.296, 0.124, 0.58, false, -1)
      })
    }
  }
  b.part('base', () => {
    b.box(0, coping, 0, 3.005, 0.036, depth + 0.024, stone, false)
    b.box(0, coping + 0.036, 0, 3.012, 0.022, depth + 0.045, '#958268', false)
    b.box(0, platform - 0.041, 0, 3.024, 0.041, depth + 0.063, marble, '#968465')
  })
}

// A broad ceramic tail with a curled tip. The end grain of the ridge
// remains visible below it. Ribs follow the changing section of the clay.
function ridgeTail(b, x, y, side) {
  const profile = [
    [-0.065, 0.081, -0.019, 0.049],
    [-0.041, 0.102, 0.048, 0.04],
    [0.014, 0.108, 0.112, 0.034],
    [0.033, 0.096, 0.174, 0.026],
    [0.025, 0.071, 0.218, 0.015],
    [0.003, 0.016, 0.242, 0.005],
  ]
  const p = (i, edge, face) => [x + side * profile[i][edge], y + profile[i][2], face * profile[i][3]]
  b.part('finish', () =>
    b.finish(3, () => {
      for (let i = 1; i < profile.length; i++) {
        for (const f of sides) {
          b.quad(p(i - 1, 0, f), p(i - 1, 1, f), p(i, 1, f), p(i, 0, f), '#415960')
          b.line(p(i, 0, f), p(i, 1, f), '#7c958e')
        }
        for (const e of [0, 1])
          b.quad(p(i - 1, e, -1), p(i - 1, e, 1), p(i, e, 1), p(i, e, -1), e ? '#324953' : '#6d8685')
      }
      b.quad(p(5, 0, -1), p(5, 0, 1), p(5, 1, 1), p(5, 1, -1), '#83958a')
      b.box(x - 0.006 * side, y + 0.015, 0, 0.153, 0.013, 0.106, '#ac8851', false)
    }),
  )
}

// The projecting watch pavilions use two square, pointed roofs. Their
// small screen walls need fewer details than the nine-bay main hall.
function lookout(b, light, roof) {
  for (const [base, width, h, span, rise] of [
    [0, 0.282, 0.365, 0.498, 0.122],
    [0.39, 0.205, 0.148, 0.391, 0.146],
  ]) {
    b.part('wall', () => {
      b.box(0, base, 0, width, h, width, '#932e21', false)
      for (let j = 0; j < 4; j++)
        b.at(0, base, 0, (j * Math.PI) / 2, 1, () => {
          b.box(width * 0.58, 0, width * 0.58, 0.026, h, 0.026, cinnabar, false)
          b.box(0, h - 0.058, width * 0.58, width * 1.33, 0.031, 0.035, '#395754', false)
          if (base) return
          for (let i = -1; i <= 1; i++) {
            const x = i * 0.088,
              z = width / 2
            b.box(x, 0.094, z, 0.069, 0.174, 0.012, tone(light, '#cca76f', '#f6bb62'), false)
            b.line([x, 0.097, z + 0.007], [x, 0.264, z + 0.007], timberBrown)
            b.line([x - 0.035, 0.229, z + 0.007], [x + 0.035, 0.229, z + 0.007], timberBrown)
          }
          b.box(0, 0.073, width / 2, width, 0.021, 0.021, '#76422d', false)
        })
    })
    roof(b, base + h, span, span, rise, 0, '#dfa13e')
  }
  b.part('finish', () => {
    b.beam([0, 0.679, 0], [0, 0.762, 0], 0.027, '#bb7934', 0.007)
    b.ball(0, 0.729, 0, 0.024, 0.027, 0.024, '#e7b55f')
  })
}

// The red balustrade returns around both ends of the Tang gallery.
function galleryRail(b, width, n, returnSide = false) {
  b.box(0, 0.018, 0, width, 0.023, 0.02, timberBrown, false)
  b.box(0, 0.108, 0, width, 0.023, 0.023, '#923924', false)
  b.box(0, 0.127, 0, width, 0.006, 0.024, '#be7c45', false)
  const gap = width / n
  for (let i = 0; i <= n; i++) {
    const x = i * gap - width / 2
    if (!returnSide || (i > 0 && i < n)) {
      b.box(x, 0, 0, 0.026, 0.151, 0.026, cinnabar, false)
      b.box(x, 0.148, 0, 0.031, 0.017, 0.031, bronze, false)
    }
    if (i !== n) {
      for (const side of sides)
        b.quad(
          [x, 0.074, 0],
          [x + gap / 2, 0.074 + side * 0.047, 0],
          [x + gap, 0.074, 0],
          [x + gap / 2, 0.074 + side * 0.029, 0],
          '#a4462c',
        )
    }
  }
}

function tangMedallion(b, z) {
  b.box(0, 0.628, z + 0.02, 0.346, 0.112, 0.033, '#bf8d4c', false)
  b.box(0, 0.639, z + 0.041, 0.322, 0.091, 0.015, '#2d4b47', false)
  for (const s of sides) {
    b.path(
      [
        [s * 0.055, 0.681, z + 0.05],
        [s * 0.098, 0.668, z + 0.05],
        [s * 0.128, 0.695, z + 0.05],
        [s * 0.093, 0.695, z + 0.05],
      ],
      '#c29356',
    )
  }
  for (let i = 0; i < 8; i++) {
    const p = (offset, r) => [
      r * Math.cos(((i + offset) * TAU) / 8),
      0.684 + r * Math.sin(((i + offset) * TAU) / 8),
      z + 0.051,
    ]
    b.quad(p(0, 0.004), p(-0.45, 0.024), p(0, 0.039), p(0.45, 0.024), bronze)
  }
}

export function palaceGate(b, key, light, roof, lantern, timber, rail) {
  const tang = key === 'danfeng',
    z = tang ? 0 : -0.196,
    depth = tang ? 0.676 : 0.496,
    tile = tang ? '#4c636e' : '#e9a43e'
  b.part('base', () => pavement(b, tang))
  b.at(0, 0, z, 0, 1, () => {
    drumWall(b, tang, depth)
    for (const f of sides)
      b.at(0, 0, 0, f > 0 ? 0 : Math.PI, 1, () => {
        const face = depth / 2
        b.part('finish', () => {
          if (tang) {
            b.at(0, platform, face + 0.006, 0, 1, () => galleryRail(b, 2.94, 18))
            b.at(1.47, platform, 0, Math.PI / 2, 1, () => galleryRail(b, 2 * face + 0.012, 4, true))
            tangMedallion(b, face)
          } else rail(b, f < 0 ? 2.94 : 1.823, platform, face + 0.006, f < 0 ? 18 : 11)
        })
        for (const s of sides) {
          const x = s * 0.316
          b.part('beam', () => {
            b.box(x, 0.642, face + 0.054, 0.019, 0.021, 0.13, timberBrown, false)
            b.beam([x, 0.584, face], [x, 0.644, face + 0.073], 0.009, timberBrown, 0.009, 4)
          })
          lantern(b, x, 0.63, face + 0.1, 0.721, 0.568)
        }
      })
    b.at(0, platform, 0, 0, 1, () => {
      const w = tang ? 2.455 : 1.596,
        d = tang ? 0.47 : 0.344,
        h = tang ? 0.558 : 0.468
      timber(b, w, d, h, 9, light)
      // Alternating crossbars and inset upper transoms are visible under
      // the eaves from a street-level camera as well as in the tower view.
      b.part('window', () => {
        for (const f of sides)
          b.at(0, 0, f * (d * 0.36 + 0.013), f < 0 ? Math.PI : 0, 1, () => {
            for (let j = -4; j <= 4; j++) {
              const x = (j * w) / 9,
                half = w / 22
              if (!j) {
                for (const s of sides) {
                  const u = half * s * 0.51
                  b.box(u, h * 0.452, 0, half * 0.865, h * 0.234, 0.012, '#783120', false)
                  b.box(u, h * 0.159, 0, half * 0.865, h * 0.13, 0.012, '#803321', false)
                  for (let k = -1; k <= 1; k++)
                    b.line(
                      [u + half * k * 0.22, h * 0.461, 0.007],
                      [u + half * k * 0.22, h * 0.676, 0.007],
                      '#bc8552',
                    )
                }
              } else {
                b.box(x, h * 0.176, 0, 2 * half, h * 0.028, 0.021, '#763921', false)
                b.box(x, h * 0.303, 0, 2 * half, h * 0.015, 0.007, '#6d3927', false)
                for (let k = -3; k <= 3; k++) {
                  const u = x + k * half * 0.233
                  b.line([u, h * 0.649, 0.005], [u, h * 0.764, 0.005], timberBrown)
                }
              }
            }
          })
      })
      if (tang) bracketCourse(b, w, d, h, 9, '#435e59')
      roof(b, h, tang ? 2.93 : 1.946, tang ? 0.98 : 0.68, tang ? 0.354 : 0.218, 0.68, tile)
      if (tang) {
        for (const side of sides) ridgeTail(b, 0.9962 * side, h + 0.354, side)
        for (const side of sides)
          for (const f of sides) lantern(b, side * 0.542, h - 0.115, f * 0.321, 0.864, 0.577)
      } else {
        b.at(0, 0.606, 0, 0, 1, () => timber(b, 1.316, 0.32, 0.213, 7, light))
        roof(b, 0.819, 1.72, 0.614, 0.301, 0.635, tile)
      }
    })
  })
  if (!tang)
    for (const s of sides) {
      b.at(s * 1.21, platform, 0.027, Math.PI / 2, 1, () => {
        timber(b, 0.554, 0.232, 0.231, 5, light)
        roof(b, 0.234, 0.598, 0.348, 0.122, 0.75, tile)
      })
      for (const f of sides) b.at(s * 1.21, platform, 0.027 + f * 0.287, 0, 1, () => lookout(b, light, roof))
    }
}
