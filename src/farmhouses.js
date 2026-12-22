// Open work yards leave the tools visible from the street. Cylindrical
// fittings share one lathed skin with no solid caps through the openings.
import { TAU } from './ink.js'
import { land } from './land.js'
import { floor, lantern, roof, rail } from './craft.js'
import { pavilion } from './gardenPavilions.js'

const timber = '#8e5231',
  dark = '#5c3827',
  cane = '#c48d50',
  grain = '#dfb56d'
const stone = '#bbaf95',
  pale = '#d3c6a7',
  grey = '#857d6b',
  iron = '#564d40'
const sides = [-1, 1]

// Keep the waterside houses on their own piles and the winter houses on
// their snow roofs. The other villages use yards even on a town plan.
export const countryYard = (region) =>
  region === 'farm' || (!land.city && land.style === 'hamlet' && !['pier', 'snow', 'port'].includes(region))

// Bundled reed thatch, with the ends of each course visible at the eave.
// The verge folds down over the earthen gable instead of a tiled hip.
function reedRoof(b) {
  b.part('roof', () => {
    for (const s of sides) {
      const p = (i, t, lift = 0) => [
        i * (0.426 + 0.029 * t),
        0.615 - 0.202 * t - 0.029 * Math.sin(Math.PI * t) + lift,
        0.33 * s * t,
      ]
      const corner = (z, h) => [0.356 * s, h, z]
      b.quad(corner(-0.216, 0.378), corner(0.216, 0.378), corner(0.216, 0.44), corner(-0.216, 0.44), '#c8a071')
      b.tri(corner(-0.216, 0.44), corner(0.216, 0.44), corner(0, 0.608), '#c8a071')
      b.beam(corner(0, 0.37), corner(0, 0.616), 0.018, timber, 0.016, 4)
      for (let i = 0; i < 26; i++) {
        const u = i / 13 - 1,
          v = u + 1 / 13
        const end = 1 + 0.023 * Math.cos(i * 5 + s)
        const hue = ['#b58142', '#bf914e', '#ac783a', '#c69d60'][i % 4]
        for (let k = 0; k < 3; k++) {
          const a = k / 3,
            c = k === 2 ? end : a + 1 / 3
          b.quad(p(u, a), p(v, a), p(v, c, 0.009), p(u, c, 0.009), hue, 1 - k * 0.038)
          b.quad(p(u, c, 0.009), p(v, c, 0.009), p(v, c, -0.002), p(u, c, -0.002), '#876035')
          b.line(p(u + 0.023, a + 0.03, 0.003), p(u + 0.016, c, 0.011), '#dbb470')
        }
        b.quad(p(u, end), p(v, end), p(v, 1, -0.04), p(u, 1, -0.04), '#926332')
        b.line(p(u, end), p(u, 1, -0.039), '#c79c57')
      }
      for (let j = 0; j < 3; j++) {
        const a = j / 3,
          c = (j + 1) / 3
        b.quad(p(-1, a, -0.04), p(-1, c, -0.04), p(1, c, -0.04), p(1, a, -0.04), '#795337')
        for (const edge of sides) {
          b.quad(p(edge, a), p(edge, c, 0.009), p(edge, c, -0.04), p(edge, a, -0.04), '#896334')
          b.beam(p(edge * 0.9, a, 0.013), p(edge * 0.9, c, 0.013), 0.011, timber, 0.011, 4)
        }
      }
    }
    b.beam([-0.446, 0.614, 0], [0.446, 0.614, 0], 0.035, '#985c29', 0.035, 8)
    for (let i = -3; i <= 3; i++) {
      const x = 0.127 * i
      b.beam([x, 0.614, 0], [x + 0.018, 0.614, 0], 0.038, grain, 0.038, 6)
    }
  })
}

function splitFence(b, side) {
  // Leave a full gate opening either side of the stone path.
  for (let i = 0; i <= 5; i++) {
    const x = (0.14 + i * 0.057) * side
    b.box(x, 0, 0.411, 0.018, 0.114 + Math.sin(i * 4) * 0.011, 0.018, cane, false)
    b.line([x, 0.078, 0.422], [x, 0.09, 0.422], dark)
  }
  for (const y of [0.03, 0.083]) {
    b.box(side * 0.283, y, 0.42, 0.31, 0.013, 0.012, timber, false)
    b.box(side * 0.423, y, 0.262, 0.015, 0.014, 0.302, timber, false)
  }
  for (const z of [0.124, 0.267]) b.box(side * 0.423, 0, z, 0.019, 0.121, 0.017, cane, false)
}

// Split bamboo winnowing tray with a shallow mound of grain.
function winnow(b) {
  vessel(b, [
    [0, 0.095],
    [0.038, 0.128, cane, dark],
    [0.039, 0.114, grain],
    [0.032, 0.099, timber],
    [0.056, 0, '#deaa42'],
  ])
  for (let i = 0; i < 20; i++) {
    const x = 0.02 * Math.cos(i * 2.4) * Math.sqrt(i),
      z = 0.02 * Math.sin(i * 2.4) * Math.sqrt(i)
    const y = 0.058 - Math.hypot(x, z) * 0.246
    b.line([x, y, z], [x + 0.011, y + 0.002, z + 0.006], i % 2 ? '#f9da7d' : '#a97027')
  }
}

function woodpile(b) {
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 5 - j; k++) {
      const x = (k - 2 + 0.5 * j) * 0.045,
        y = 0.024 + j * 0.039,
        z = 0.076 + 0.024 * b.rand()
      b.beam([x, y, -0.086], [x, y, z], 0.023, dark, 0.022, 5)
      b.beam([x, y, z], [x, y, z + 0.003], 0.017, cane, 0.017, 4)
    }
}

// Yard coordinates start at the front door. The market-facing house
// keeps its grain counter on the raised apron, behind the lane edge.
export function yardGoods(b, v, shop) {
  b.part('finish', () => {
    if (v === 0 || (shop && v === 2)) {
      for (const x of [-0.363, -0.16])
        for (const z of [0.11, 0.236]) b.box(x, 0, z, 0.019, 0.103, 0.022, dark, false)
      b.box(-0.262, 0.099, 0.172, 0.282, 0.024, 0.186, timber)
      b.at(-0.262, 0.123, 0.172, 0, 0.91, () => winnow(b))
    } else b.at(-0.254, 0, 0.169, 0.11, 1, () => woodpile(b))
    if (v === 0) {
      b.at(0.26, 0, 0.201, 0.32, 0.93, () => bucket(b))
      // Three-pronged wooden rake against the porch.
      b.beam([0.369, 0.018, 0.198], [0.323, 0.35, 0.026], 0.008, cane)
      b.box(0.369, 0.018, 0.198, 0.088, 0.019, 0.027, timber, false)
      for (let i = -1; i <= 1; i++) b.box(0.369 + i * 0.033, 0, 0.21, 0.009, 0.026, 0.01, timber, false)
    } else if (v === 1) {
      b.at(0.215, 0, 0.19, 0, 1.03, () => jar(b, false))
      b.at(0.334, 0, 0.228, 0, 0.67, () => jar(b, true))
    } else {
      for (const x of [0.146, 0.377]) b.box(x, 0, 0.17, 0.019, 0.26, 0.023, timber, false)
      b.beam([0.121, 0.234, 0.17], [0.403, 0.234, 0.17], 0.012, dark, 0.012, 5)
      for (let j = 0; j < 5; j++) {
        const x = 0.183 + j * 0.039
        const y = 0.075 + 0.019 * Math.cos(j * 5)
        b.beam([x, y, 0.177], [x, 0.239, 0.17], 0.027, j % 2 ? '#ba8742' : '#d6a954', 0.01, 5)
        b.beam([x, 0.19, 0.17], [x, 0.203, 0.17], 0.018, dark, 0.017, 6)
        b.line([x, y, 0.205], [x, 0.188, 0.191], '#e6c279')
      }
    }
  })
}

export function villageHouse(b, v, night, tile, shop) {
  b.part('base', () => {
    b.box(0, 0, 0, 0.92, 0.046, 0.902, '#b9976b', '#8c7456', 5)
    b.box(0, 0, 0.464, 0.219, 0.024, 0.046, grey)
    for (let j = 0; j < 4; j++)
      b.box(0, 0.046, 0.142 + j * 0.084, 0.189 + j * 0.01, 0.009, 0.081, stone, '#9d8565')
  })
  b.at(0, 0.046, -0.116, 0, 1, () => {
    floor(b, 0.707, 0.432, 0.393, false, v === 1 ? '#ead6ab' : '#d2b283', 'home', night)
    if (!v && !b.fixedTile) reedRoof(b)
    else roof(b, 0.393, 0.892, 0.634, 0.193, 0.546, tile)
    for (const s of sides) {
      b.box(s * 0.41, 0, 0.263, 0.026, 0.396, 0.033, timber)
      b.box(s * 0.41, 0, 0.263, 0.05, 0.049, 0.05, stone)
      b.beam([s * 0.41, 0.299, 0.263], [s * 0.296, 0.368, 0.263], 0.013, timber, 0.013, 4)
    }
    b.box(0, 0.362, 0.263, 0.867, 0.034, 0.038, dark)
    if (shop) lantern(b, -0.283, 0.356, 0.276, 0.562)
  })
  b.at(0, 0.046, 0, 0, 1, () => {
    b.part('finish', () => {
      splitFence(b, 1)
      if (!shop) splitFence(b, -1)
    })
    b.at(0, 0, 0.1, 0, 1, () => yardGoods(b, v, shop))
  })
}

function vessel(b, rows, count = 14) {
  const p = (i, k) => [
    rows[k][1] * Math.cos((TAU * i) / count),
    rows[k][0],
    rows[k][1] * Math.sin((TAU * i) / count),
  ]
  for (let k = 1; k < rows.length; k++)
    for (let i = 0; i < count; i++) {
      const c = rows[k][2]
      if (!rows[k][1]) b.tri(p(i, k - 1), p(i + 1, k - 1), p(i, k), c)
      else b.quad(p(i, k - 1), p(i + 1, k - 1), p(i + 1, k), p(i, k), c, i % 3 ? 1 : 0.91)
      if (rows[k][3]) b.line(p(i, k), p(i + 1, k), rows[k][3])
    }
}
function jar(b, covered) {
  const body = covered ? '#74462d' : '#6e8373'
  vessel(b, [
    [0, 0.046],
    [0.018, 0.05, body],
    [0.09, 0.075, body],
    [0.131, 0.066, body],
    [0.153, 0.036, body],
    [0.167, 0.037, body],
    [0.171, 0.044, '#c19f71'],
    [0.18, 0.044, body],
    [0.18, 0.031, '#b8aa89'],
    [0.154, 0.029, dark],
    [0.154, 0, iron],
  ])
  if (covered) {
    vessel(
      b,
      [
        [0.156, 0.052],
        [0.187, 0.045, '#a73f2b'],
        [0.193, 0, '#bb5339'],
      ],
      10,
    )
    b.beam([0, 0.168, 0], [0, 0.174, 0], 0.051, grain, 0.05, 10)
  }
}
function bucket(b) {
  vessel(
    b,
    [
      [0, 0.046],
      [0.019, 0.049, timber],
      [0.027, 0.05, iron],
      [0.089, 0.057, timber],
      [0.097, 0.058, iron],
      [0.107, 0.058, timber, '#533626'],
      [0.108, 0.049, grain],
      [0.082, 0.043, dark],
      [0.081, 0, '#5b9291'],
    ],
    12,
  )
  for (const s of sides) {
    b.beam([s * 0.055, 0.084, 0], [s * 0.031, 0.162, 0], 0.005, '#463934')
    b.beam([s * 0.031, 0.162, 0], [0, 0.17, 0], 0.006, cane)
  }
}

function wellhead(b) {
  vessel(
    b,
    [
      [0, 0.208],
      [0.032, 0.208, grey],
      [0.05, 0.178, stone],
      [0.151, 0.178, '#9a9684'],
      [0.153, 0.196, grey],
      [0.185, 0.198, stone],
      [0.196, 0.183, pale],
      [0.196, 0.123, pale, '#85755f'],
      [0.185, 0.115, stone],
      [0.086, 0.115, '#4d5245'],
    ],
    16,
  )
  b.finish(4, () => b.beam([0, 0.078, 0], [0, 0.088, 0], 0.117, '#467674', 0.117, 16))
  for (let i = 0; i < 8; i++)
    b.at(0, 0, 0, (TAU * i) / 8, 1, () => {
      b.path(
        [
          [0, 0.154, 0.195],
          [0, 0.186, 0.198],
          [0, 0.197, 0.183],
          [0, 0.197, 0.124],
        ],
        '#897b67',
      )
      b.line([0.067, 0.053, 0.164], [0.067, 0.151, 0.164], grey)
      b.line([0, 0.102, 0.174], [0.124, 0.102, 0.124], grey)
    })
  for (const s of sides) b.line([s * 0.04, 0.09, 0.036], [s * 0.072, 0.09, 0.025], '#8eb6a4')
}

function villageWell(b, v) {
  b.part('base', () => {
    b.beam([0, 0, 0], [0, 0.041, 0], 0.448, stone, 0.421, 12)
    for (let i = 0; i < 12; i++)
      b.at(0, 0, 0, (TAU * i) / 12, 1, () => b.line([0, 0.042, 0.193], [0, 0.042, 0.418], '#96846a'))
  })
  b.at(0, 0.041, 0, 0, 1, () => {
    if (v === 2) {
      // Leave space for the stone collar inside the timber columns.
      b.at(0, 0, -0.042, 0, 0.832, () => pavilion(b, { n: 6, tile: '#526c70', border: '#3f5453' }))
      b.at(0, 0.073, -0.042, 0, 0.81, () => b.part('wall', () => wellhead(b)))
      for (let j = 0; j < 2; j++)
        b.box(0, 0, 0.247 + j * 0.044, 0.221, 0.051 - 0.024 * j, 0.044, stone, '#827660')
    } else {
      b.part('wall', () => wellhead(b))
      if (v === 1) {
        b.part('post', () => {
          for (const s of sides) {
            b.box(0.238 * s, 0, 0, 0.05, 0.479, 0.06, timber)
            b.box(0.238 * s, 0, 0, 0.084, 0.078, 0.092, grey)
            b.box(0.238 * s, 0.461, 0, 0.068, 0.036, 0.084, dark, false)
            for (const u of sides)
              b.beam([s * 0.24, 0.037, u * 0.17], [s * 0.24, 0.26, 0], 0.017, timber, 0.016, 4)
          }
        })
        b.part('beam', () => {
          b.beam([-0.297, 0.395, 0], [0.309, 0.395, 0], 0.022, dark, 0.023, 8)
          b.beam([-0.139, 0.395, 0], [0.139, 0.395, 0], 0.051, timber, 0.051, 12)
          for (let i = -5; i <= 5; i++) {
            const x = i * 0.013
            b.beam([x, 0.395, 0], [x + 0.013, 0.395, 0], 0.06, i % 2 ? '#b99764' : grain, 0.059, 10)
          }
          b.beam([0.303, 0.395, 0], [0.303, 0.273, 0.049], 0.012, iron)
          b.beam([0.303, 0.273, 0.049], [0.406, 0.273, 0.049], 0.016, cane)
          b.beam([0.008, 0.394, 0.059], [0.008, 0.097, 0.059], 0.005, grain)
        })
      } else {
        // A long carrying pole resting across the matching water buckets.
        for (const s of sides) b.at(s * 0.246, 0, 0.239, 0, 1, () => bucket(b))
        b.beam([-0.296, 0.172, 0.239], [0.296, 0.172, 0.239], 0.01, cane)
      }
    }
    b.part('finish', () => {
      if (v !== 0) b.at(-0.205, 0, 0.267, 0.2, 0.91, () => bucket(b))
      b.at(0.305, 0, v === 0 ? -0.096 : 0.174, 0, 0.946, () => jar(b, false))
      for (let j = 0; j < 6; j++) {
        const x = (j - 3) * 0.053
        b.ball(x, 0.022, -0.335 + 0.016 * Math.sin(j), 0.058, 0.029, 0.049, '#879057', 0.23)
      }
    })
  })
}

function frame(b, w, d, h, tile) {
  b.part('post', () => {
    for (const s of sides)
      for (const u of sides) {
        const x = s * (w / 2 - 0.085),
          z = u * (d / 2 - 0.083)
        b.box(x, 0, z, 0.033, h, 0.037, timber, false)
        b.box(x, 0, z, 0.047, 0.043, 0.047, stone, false)
        b.beam([x, h - 0.14, z], [x - 0.108 * s, h - 0.023, z], 0.013, timber, 0.013, 4)
      }
  })
  b.part('beam', () => {
    for (const s of sides) {
      b.box(0, h - 0.046, s * (d / 2 - 0.083), w - 0.073, 0.041, 0.04, dark)
      b.box(s * (w / 2 - 0.085), h - 0.023, 0, 0.04, 0.03, d - 0.043, cane, false)
    }
    for (let i = -4; i <= 4; i++) b.box(i * w * 0.099, h - 0.009, 0, 0.026, 0.015, d - 0.051, timber, false)
  })
  roof(b, h, w, d, 0.152, 0.614, tile)
  lantern(b, w * 0.29, h - 0.026, d / 2 - 0.054, 0.585)
}

// Horizontal bed, upright runner, iron axle and timber sweep.
function runner(b) {
  vessel(
    b,
    [
      [0, 0.155],
      [0.093, 0.162, grey],
      [0.109, 0.191, stone],
      [0.15, 0.19, stone],
      [0.15, 0.151, pale],
      [0.124, 0.143, grey],
      [0.124, 0, '#c7984f'],
    ],
    20,
  )
  b.beam([-0.059, 0.234, 0.043], [0.059, 0.234, 0.043], 0.111, grey, 0.111, 18)
  for (const s of sides) {
    b.beam([s * 0.058, 0.234, 0.043], [s * 0.068, 0.234, 0.043], 0.103, stone, 0.091, 18)
    b.beam([s * 0.067, 0.234, 0.043], [s * 0.079, 0.234, 0.043], 0.039, iron, 0.035, 8)
    b.beam([s * 0.087, 0.234, 0.056], [s * 0.087, 0.234, -0.147], 0.014, timber, 0.011, 6)
  }
  b.beam([-0.211, 0.234, 0.043], [0.211, 0.234, 0.043], 0.017, dark)
  b.beam([0, 0.123, -0.146], [0, 0.288, -0.146], 0.018, timber)
  b.beam([-0.136, 0.234, -0.146], [0.136, 0.234, -0.146], 0.013, cane)
}
function press(b) {
  for (const side of sides) {
    b.box(0.258 * side, 0, 0, 0.053, 0.348, 0.161, timber)
    b.box(0.258 * side, 0.062, 0, 0.057, 0.033, 0.165, iron, false)
    b.box(0.258 * side, 0.276, 0, 0.057, 0.027, 0.165, iron, false)
  }
  b.box(0, 0.115, 0, 0.639, 0.048, 0.154, dark)
  b.box(0, 0.31, 0, 0.644, 0.048, 0.161, timber)
  for (let j = 0; j < 10; j++) {
    const x = -0.204 + j * 0.032
    b.beam([x, 0.233, 0], [x + 0.031, 0.233, 0], 0.069, j % 2 ? grain : '#ae7342', 0.069, 10)
  }
  for (let i = 0; i < 3; i++) {
    const x = 0.118 + 0.042 * i
    b.beam([x, 0.235, -0.157], [x, 0.235, 0.168 - 0.031 * i], 0.037, cane, 0.019, 4)
  }
  b.box(-0.098, 0.084, 0.078, 0.204, 0.016, 0.129, iron)
  b.beam([-0.098, 0, 0.139], [-0.098, 0.069, 0.139], 0.052, grey, 0.074, 10)
  b.beam([-0.098, 0.067, 0.139], [-0.098, 0.071, 0.139], 0.061, '#c6842e', 0.061, 10)
}

function oilWorkshop(b, v, night) {
  if (!v) {
    b.at(-0.078, 0, -0.077, 0, 1, () => frame(b, 0.724, 0.682, 0.501, '#927052'))
    b.part('finish', () => b.at(-0.078, 0, 0.039, -0.33, 1.136, () => runner(b)))
    for (const s of sides) b.box(-0.078, 0.255 + s * 0.114, -0.335, 0.612, 0.031, 0.037, timber, false)
  } else {
    if (v === 1) {
      b.at(-0.034, 0, -0.123, 0, 1, () => {
        frame(b, 0.842, 0.614, 0.472, '#586663')
        b.part('wall', () => {
          b.box(0, 0.008, -0.229, 0.68, 0.418, 0.021, '#bb9166')
          for (let j = -5; j <= 5; j++) b.box(j * 0.057, 0, -0.214, 0.015, 0.44, 0.018, timber, false)
        })
      })
      b.at(-0.045, 0, 0.108, 0, 1, () => b.part('finish', () => press(b)))
    } else {
      b.at(0, 0, -0.206, 0, 1, () => {
        floor(b, 0.73, 0.291, 0.432, true, '#dfc391', '', night)
        roof(b, 0.427, 0.89, 0.488, 0.222, 0.648, '#667372')
      })
      b.at(-0.24, 0, 0.196, Math.PI * 0.38, 0.773, () => b.part('finish', () => runner(b)))
      b.at(0.163, 0, 0.19, 0, 0.791, () => b.part('finish', () => press(b)))
    }
  }
  b.part('finish', () => {
    for (let j = 0; j < 4; j++) {
      const x = v === 2 ? -0.3 + j * 0.153 : 0.337 - (v === 1 ? j * 0.127 : 0)
      const z = v === 0 ? -0.189 + j * 0.15 : 0.371
      b.at(x, 0, z, 0, 0.944 - j * 0.037, () => jar(b, true))
    }
  })
}

// Shallow split-bamboo trays carry cocoons on a dark bed of leaves.
function trays(b, tiers) {
  for (const s of sides)
    for (const t of sides) b.box(0.126 * s, 0, 0.091 * t, 0.012, 0.015 + 0.096 * tiers, 0.015, timber, false)
  for (let i = 0; i < tiers; i++) {
    const y = 0.065 + i * 0.096
    for (const s of sides) b.box(0, y, 0.087 * s, 0.281, 0.012, 0.016, dark, false)
    b.at(0, y + 0.012, 0, i, 1, () => {
      vessel(b, [
        [0, 0.107],
        [0.028, 0.127, cane, '#8b5932'],
        [0.028, 0.115, grain],
        [0.014, 0.108, cane],
        [0.014, 0, '#728056'],
      ])
      for (let j = 0; j < 13; j++) {
        const r = 0.026 * Math.sqrt(j)
        b.ball(
          Math.sin(j * 2.4) * r,
          0.027,
          Math.cos(j * 2.4) * r,
          0.013,
          0.011,
          0.019,
          j % 3 ? '#efe1be' : '#efe7d2',
        )
      }
    })
  }
}

function reel(b) {
  b.box(0, 0, 0, 0.323, 0.028, 0.131, timber)
  for (const s of sides) {
    for (const t of sides)
      b.beam([0.133 * s, 0.023, t * 0.077], [0.133 * s, 0.207, 0], 0.012, timber, 0.011, 4)
  }
  b.beam([-0.176, 0.195, 0], [0.19, 0.195, 0], 0.014, dark)
  b.beam([0.184, 0.195, 0], [0.184, 0.111, 0.018], 0.008, iron)
  b.beam([0.184, 0.111, 0.018], [0.224, 0.111, 0.018], 0.009, cane)
  const point = (i, x, r) => [x, 0.195 + Math.cos((TAU * i) / 8) * r, Math.sin((TAU * i) / 8) * r]
  for (let i = 0; i < 8; i++) {
    for (const s of sides) b.beam([0.096 * s, 0.195, 0], point(i, 0.096 * s, 0.116), 0.007, cane, 0.007, 4)
    b.beam(point(i, -0.113, 0.112), point(i, 0.113, 0.112), 0.009, timber, 0.009, 4)
    for (const x of [-0.053, 0.01, 0.049]) {
      b.quad(
        point(i, x - 0.015, 0.118),
        point(i + 1, x - 0.015, 0.118),
        point(i + 1, x + 0.015, 0.118),
        point(i, x + 0.015, 0.118),
        '#f2da9d',
      )
      b.line(point(i, x, 0.119), point(i + 1, x, 0.119), '#fff9dd')
    }
  }
}
function silkYard(b, v, night) {
  if (v === 0) {
    b.at(0, 0, -0.061, 0, 1, () => frame(b, 0.868, 0.629, 0.514, '#7e7261'))
    for (let i = -1; i <= 1; i++)
      b.at(0.262 * i, 0, -0.114, 0, 0.902, () => b.part('finish', () => trays(b, 4)))
    for (const s of sides) b.at(s * 0.219, 0, 0.292, 0.26 * s, 1, () => b.part('finish', () => trays(b, 1)))
  } else {
    b.at(0, 0, -0.173, 0, 1, () => {
      const h = 0.416
      floor(b, 0.737, 0.329, h, true, '#e7d4ac', '', night)
      if (v === 2) {
        b.box(0, h, 0.031, 0.82, 0.034, 0.476, dark)
        b.at(0, h + 0.034, 0, 0, 1, () => {
          floor(b, 0.711, 0.296, 0.363, false, '#daba87', '', night)
          rail(b, 0.768, 0.258, 0)
          for (const s of sides) b.box(s * 0.368, 0, 0.232, 0.028, 0.364, 0.033, timber)
        })
        roof(b, 0.811, 0.906, 0.56, 0.221, 0.65, '#536e74')
      } else roof(b, h, 0.862, 0.511, 0.204, 0.75, '#506f71')
    })
    b.at(0.199, 0, 0.246, -0.167, 0.983, () => b.part('finish', () => reel(b)))
    b.at(-0.252, 0, 0.234, 0.12, 1, () => b.part('finish', () => trays(b, v === 2 ? 3 : 1)))
    b.part('finish', () => {
      const y = v === 2 ? 0.766 : 0.369
      const z = v === 2 ? 0.052 : 0.072
      b.beam([-0.256, y, z], [0.256, y, z], 0.009, dark)
      for (let i = -2; i <= 2; i++) {
        const x = i * 0.092
        const color = ['#e6c68a', '#eadbc0', '#eda284', '#bfccaf', '#ddb264'][i + 2]
        const end = y - 0.119 - 0.017 * (i % 2)
        b.quad(
          [x - 0.028, y, z],
          [x + 0.028, y, z],
          [x + 0.036, end, z + 0.031],
          [x - 0.026, end, z + 0.029],
          color,
        )
        for (const s of sides)
          b.line([x + s * 0.019, y, z + 0.001], [x + s * 0.018, end, z + 0.034], '#fff1c8')
      }
    })
  }
}

export function farmhouse(b, t, v, night) {
  if (t === 'well') {
    villageWell(b, v)
    return true
  }
  if (t !== 'oilPress' && t !== 'silkworm') return false
  b.part('base', () => {
    b.box(0, 0.001, 0, 0.927, 0.041, 0.906, t === 'silkworm' ? '#c9b591' : '#ae9472', '#887358', 5)
    b.box(0, 0.002, 0.463, 0.219, 0.019, 0.043, stone)
    for (let i = -2; i <= 2; i++) b.line([i * 0.16, 0.043, 0.384], [i * 0.16, 0.043, 0.449], '#99876d')
  })
  b.at(0, 0.042, 0, 0, 1, () => (t === 'oilPress' ? oilWorkshop(b, v, night) : silkYard(b, v, night)))
  return true
}
