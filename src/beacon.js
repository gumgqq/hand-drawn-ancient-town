import { TAU, tone } from './ink.js'

// All radii here run to the centre of an octagon face. This makes the masonry,
// window surrounds and the edge of the gallery share the same eight planes.
const turn = TAU / 8,
  half = Math.tan(turn / 2)
const graphite = '#4e5552',
  umber = '#654231',
  brass = '#bb8f51'
function faces(b, draw) {
  for (let i = 0; i < 8; i++) b.at(0, 0, 0, turn * i, 1, () => draw(i))
}
function course(b, y, r, h, c, top = r, grain = 0.032) {
  const p = (i, a, v) => [
    (Math.sin(turn * (i - 0.5)) * a) / Math.cos(turn / 2),
    v,
    (Math.cos(turn * (i - 0.5)) * a) / Math.cos(turn / 2),
  ]
  for (let i = 0; i < 8; i++) {
    const a = p(i, r, y),
      d = p(i + 1, r, y),
      u = p(i, top, y + h),
      v = p(i + 1, top, y + h)
    b.quad(a, d, v, u, c, 1 - grain * (i % 3))
    b.tri(u, v, [0, y + h, 0], c)
    b.line(a, d, graphite)
  }
}
function eaves(b, y, r, inner, h, tile) {
  b.part('roof', () =>
    b.finish(3, () =>
      faces(b, () => {
        // Gently scooped slopes with a raised seam over each join.
        const at = (u, t, d = 0) => {
          const z = r + (inner - r) * t
          return [u * z * half, y + h * t * (0.54 + 0.46 * t) + 0.077 * r * u * u * (1 - t) + d, z]
        }
        for (let i = -3; i < 3; i++) {
          const a = i / 3,
            d = (i + 1) / 3
          for (let j = 0; j < 3; j++) {
            const t = j / 3,
              v = (j + 1) / 3
            b.quad(at(a, t), at(d, t), at(d, v), at(a, v), b.snow && j ? '#e7ebdf' : tile, i % 2 ? 1 : 0.925)
            if (i === -3)
              b.quad(
                at(a, t, 0.003),
                at(a + 0.084, t, 0.01),
                at(a + 0.084, v, 0.01),
                at(a, v, 0.003),
                '#929283',
              )
            else if (h > 0.12) b.line(at(a, t, 0.002), at(a, v, 0.002), '#475554')
          }
          b.quad(at(a, 0), at(a, 0, -0.024), at(d, 0, -0.024), at(d, 0), graphite)
          for (let j = 0; j < 3; j++)
            b.quad(
              at(a, j / 3, -0.024),
              at(a, (j + 1) / 3, -0.024),
              at(d, (j + 1) / 3, -0.024),
              at(d, j / 3, -0.024),
              '#685344',
            )
          b.line(at(a, 0), at(d, 0), '#b7ab89')
        }
      }),
    ),
  )
}

function niche(b, r, h, main, lit, stone) {
  const w = main ? 0.078 : 0.048,
    z = r + 0.003
  const foot = main ? 0.008 : 0.048,
    spring = h - 0.049 - w
  // The keystones follow the arch instead of covering it with a square frame.
  const arc = (i, d) => [d * Math.cos((Math.PI * i) / 8), spring + d * Math.sin((Math.PI * i) / 8), z]
  b.quad([-w, foot, z], [w, foot, z], [w, spring, z], [-w, spring, z], lit)
  for (let i = 0; i < 8; i++) {
    b.tri([0, spring, z], arc(i, w), arc(i + 1, w), lit)
    b.quad(arc(i, w), arc(i, w + 0.019), arc(i + 1, w + 0.019), arc(i + 1, w), stone, i % 2 ? 1.12 : 0.9)
    b.line(arc(i, w), arc(i + 1, w), graphite)
  }
  for (const s of [-1, 1]) b.box(s * (w + 0.009), foot, z, 0.018, spring - foot, 0.014, stone, false)
  for (const x of [-0.48, 0, 0.48])
    b.line([x * w, foot, z + 0.003], [x * w, spring + w * Math.sqrt(1 - x * x), z + 0.003], umber)
  b.line([-w, spring, z + 0.003], [w, spring, z + 0.003], umber)
  b.box(0, foot, z, 2 * w + 0.053, 0.014, 0.029, graphite, false)
}

// Also used as the lantern room on a four-storey riverside house.
export function lanternRoom(b, night, tile = '#445e5d', timber = umber) {
  b.part('beam', () => {
    course(b, 0, 0.246, 0.034, '#968673', 0.277)
    course(b, 0.034, 0.28, 0.027, '#ccbda1')
    faces(b, () => {
      b.box(0.248 * half, 0.056, 0.248, 0.021, 0.095, 0.022, timber, false)
      b.box(0, 0.121, 0.248, 0.215, 0.016, 0.016, timber, false)
      b.box(0, 0.078, 0.248, 0.212, 0.012, 0.014, timber, false)
      b.box(0.192 * half, 0.054, 0.192, 0.026, 0.262, 0.026, timber, false)
      b.box(0, 0.295, 0.202, 0.179, 0.035, 0.042, timber, false)
      b.box(0.192 * half, 0.286, 0.222, 0.04, 0.028, 0.069, '#a66a43', false)
    })
  })
  b.part('window', () => {
    b.finish(2, () => course(b, 0.058, 0.16, 0.24, tone(night, '#ebbe72', '#ffdf8e'), 0.16, 0))
    faces(b, () => {
      for (const x of [-0.061, 0, 0.061]) b.line([x, 0.073, 0.162], [x, 0.292, 0.162], umber)
      for (const h of [0.092, 0.251, 0.271]) b.line([-0.067, h, 0.162], [0.067, h, 0.162], umber)
    })
    b.lamp(0, 0.181, 0, 1.08 * b.scale)
  })
  eaves(b, 0.307, 0.326, 0.032, 0.216, tile)
  b.part('finish', () => {
    b.beam([0, 0.5, 0], [0, 0.652, 0], 0.044, brass, 0.006, 8)
    b.ball(0, 0.553, 0, 0.051, 0.04, 0.051, brass)
    b.ball(0, 0.606, 0, 0.029, 0.028, 0.029, '#dbb665')
  })
}
export function beacon(b, v, night) {
  const stone = ['#b8af96', '#bba48b', '#a9aea1'][v],
    edge = ['#d4c8ad', '#d9c2a0', '#cbcabc'][v]
  const tile = ['#596765', '#39736a', '#515c67'][v]
  const count = [4, 2, 3][v],
    height = [0.345, 0.446, 0.392][v]
  b.part('base', () => {
    course(b, 0, 0.402, 0.06, '#837b6d')
    course(b, 0.06, 0.4, 0.079, stone, 0.348)
    course(b, 0.139, 0.365, 0.037, edge)
    for (let i = 0; i < 4; i++)
      b.box(0, 0.044 * i, 0.452 - i * 0.034, 0.251 - i * 0.008, 0.044, 0.058, stone, '#897b68')
  })
  for (let j = 0; j < count; j++) {
    const y = 0.176 + height * j,
      r = 0.31 - (0.103 * j) / count,
      h = height - 0.087
    b.at(0, y, 0, 0, 1, () => {
      b.part('wall', () => {
        course(b, 0, r, h, stone)
        faces(b, (i) => {
          const a = r * half
          for (let k = 1; k <= 3; k++) {
            const x = k % 2 ? a * 0.42 : -a * 0.42
            b.line([-a, (k * h) / 4, r], [a, (k * h) / 4, r], '#958b78')
            b.line([x, (k * h) / 4, r], [x, ((k - 1) * h) / 4, r], '#998d77')
          }
          b.box(a, 0, r, 0.022, h, 0.021, edge, false)
          if (i % 2 === j % 2) niche(b, r, h, !j && !i, j ? tone(night, '#645545', '#f5b35f') : '#483b32', edge)
          else b.box(0, h * 0.27, r, 0.027, h * 0.39, 0.009, graphite, false)
        })
        course(b, h - 0.024, r + 0.012, 0.026, edge)
        course(b, h, r + 0.018, 0.034, '#918775', r + 0.053)
      })
      eaves(b, h + 0.033, r + (v === 1 ? 0.112 : 0.076), r - 0.03, 0.054, v === 0 ? '#827e70' : tile)
    })
  }
  b.at(0, 0.176 + height * count, 0, 0, v === 1 ? 1.11 : 1, () =>
    lanternRoom(b, night, tile, v === 2 ? '#ae4931' : umber),
  )
}
