import { TAU, tone } from './ink.js'
import { bracketCourse } from './sanctuaries.js'
import { palaceCourt } from './palaceCourt.js'

const gold = '#e6ad41',
  white = '#efe6d0',
  red = '#ac3727',
  jade = '#317877'
const radial = (angle, r, h) => [Math.sin(angle) * r, h, Math.cos(angle) * r]

// Brick courses step back below each cornice. The recesses on all four
// faces are arched, with brick voussoirs and narrow rows of engaged piers.
export function wildGoose(b, light) {
  const sand = '#b98555',
    clay = '#cfa775'
  b.part('base', () => {
    b.box(0, 0, 0, 2.294, 0.132, 2.294, '#b6a58a')
    b.box(0, 0.129, 0, 2.34, 0.043, 2.34, '#ded1b1')
    for (const s of [-1, 1])
      for (let j = 0; j < 4; j++) b.box(0, 0.043 * j, s * (1.294 - j * 0.05), 0.68, 0.043, 0.069, white)
  })
  let y = 0.172
  for (let tier = 0; tier < 7; tier++) {
    const w = 1.59 - tier * 0.142,
      h = tier === 0 ? 0.67 : 0.458 - tier * 0.024
    b.part('wall', () => {
      b.box(0, y, 0, w, h, w, clay)
      for (let face = 0; face < 4; face++)
        b.at(0, y, 0, (face * TAU) / 4, 1, () => {
          const z = w / 2,
            gap = w * 0.081
          for (let j = -3; j <= 3; j++) if (j) b.box(j * w * 0.152, 0, z, gap * 0.62, h, 0.061, sand, false)
          for (let k = 1; k < 7; k++)
            b.line([-z, (h * k) / 7, z + 0.003], [z, (h * k) / 7, z + 0.003], '#b0885f')
          const p = (k, r) => [
            Math.cos((k * Math.PI) / 12) * gap * r,
            h * 0.49 + Math.sin((k * Math.PI) / 12) * gap * r,
            z + 0.012,
          ]
          const dark = tone(light, '#553729', '#f3b659')
          b.box(0, h * 0.062, z, gap * 2, h * 0.43, 0.026, dark)
          for (let k = 0; k < 12; k++) {
            b.tri([0, h * 0.489, z + 0.014], p(k, 1), p(k + 1, 1), dark)
            b.quad(p(k, 1), p(k + 1, 1), p(k + 1, 1.27), p(k, 1.27), k % 2 ? '#976e4b' : '#ad7950')
          }
          for (const s of [-1, 1]) b.box(s * gap * 1.13, 0, z, 0.25 * gap, h * 0.5, 0.034, sand, false)
        })
    })
    b.part('roof', () => {
      for (let k = 0; k < 4; k++)
        b.box(
          0,
          y + h + 0.023 * k,
          0,
          w + 0.062 * (k + 1),
          0.031,
          w + 0.062 * (k + 1),
          [sand, '#995d3d', clay, '#785338'][k],
        )
      b.box(0, y + h + 0.092, 0, w + 0.11, 0.022, w + 0.11, clay)
    })
    y += h + 0.114
  }
  b.part('finish', () => {
    b.beam([0, y, 0], [0, y + 0.199, 0], 0.388, sand, 0.137, 4)
    b.ball(0, y + 0.233, 0, 0.114, 0.123, 0.114, '#635944')
    b.beam([0, y + 0.3, 0], [0, y + 0.535, 0], 0.076, '#766144', 0.011, 8)
    b.ball(0, y + 0.515, 0, 0.045, 0.065, 0.045, gold)
  })
}

// Three concentric stone terraces and swept conical roofs. Tile seams
// radiate from the ridge, sharing the exact profile of the roof surface.
export function prayerHall(b, light) {
  const ring = (r, y, R, Y, c, n = 64) => {
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n,
        d = ((i + 1) * TAU) / n
      b.quad(radial(a, r, y), radial(d, r, y), radial(d, R, Y), radial(a, R, Y), c)
    }
  }
  for (let j = 0; j < 3; j++) {
    const r = 1.39 - j * 0.16,
      y = 0.136 * (j + 1)
    b.part('base', () => {
      ring(r, y - 0.136, r, y, '#cbc5b7')
      ring(r + 0.012, y, 0.01, y, white)
      for (let i = 0; i < 48; i++) {
        if (!(i % 12)) continue
        const a = (i * TAU) / 48
        b.beam(radial(a, r - 0.028, y), radial(a, r - 0.028, y + 0.098), 0.014, white)
        if (i % 12 !== 11)
          b.beam(radial(a, r - 0.028, y + 0.076), radial(a + TAU / 48, r - 0.028, y + 0.076), 0.014, white)
      }
      for (let side = 0; side < 4; side++)
        b.at(0, 0, 0, (side * TAU) / 4, 1, () => {
          for (let k = 0; k < 4; k++)
            b.box(0, y - 0.136 + k * 0.034, r + 0.108 - k * 0.036, 0.322, 0.034, 0.049, white)
        })
    })
  }
  for (let j = 0; j < 3; j++) {
    const r = 0.755 - 0.129 * j,
      base = [0.41, 1.32, 1.938][j],
      h = [0.747, 0.387, 0.389][j],
      y = base + h
    b.part('wall', () => {
      ring(r, base, r, y, red, 24)
      for (let i = 0; i < 24; i++) {
        const a = (i * TAU) / 24,
          k = a + TAU / 24
        b.beam(radial(a, r + 0.021, base), radial(a, r + 0.021, y), 0.026, red, 0.022, 7)
        // Paint the bearing blocks as separate blue-green facets,
        // alternating with the red columns under each circular eave.
        b.beam(radial(a, r + 0.04, y - 0.161), radial(a, r + 0.065, y - 0.094), 0.031, '#27605e', 0.055, 4)
        for (const side of [-1, 1])
          b.beam(
            radial(a, r + 0.076, y - 0.127),
            radial(a + side * 0.088, r + 0.16, y - 0.06),
            0.013,
            '#bc9253',
            0.019,
            4,
          )
        if (!j) {
          b.beam(radial(a, r + 0.021, base), radial(a, r + 0.021, base + 0.065), 0.046, white, 0.035, 8)
          for (const h of [0.186, 0.47, 0.566])
            b.quad(
              radial(a + 0.014, r + 0.02, base + h),
              radial(k - 0.014, r + 0.02, base + h),
              radial(k - 0.014, r + 0.02, base + h + 0.017),
              radial(a + 0.014, r + 0.02, base + h + 0.017),
              '#80372a',
            )
        }
        b.quad(
          radial(a + 0.033, r + 0.009, base + 0.152),
          radial(k - 0.033, r + 0.009, base + 0.152),
          radial(k - 0.033, r + 0.009, y - 0.135),
          radial(a + 0.033, r + 0.009, y - 0.135),
          tone(light, '#e3bb72', '#ffdb84'),
        )
        for (let o = 1; o <= 3; o++)
          b.line(
            radial(a + (o * TAU) / 96, r + 0.015, base + 0.112),
            radial(a + (o * TAU) / 96, r + 0.015, y - 0.108),
            '#6e3924',
          )
      }
      ring(r + 0.056, y - 0.119, r + 0.13, y - 0.04, jade)
      ring(r + 0.061, y - 0.115, r + 0.073, y - 0.105, '#d3ac60')
      ring(r + 0.133, y - 0.04, r + 0.149, y - 0.021, gold)
    })
    const wide = r + 0.268,
      top = j === 2 ? 0.031 : r - 0.164,
      dy = j === 2 ? 0.48 : 0.253
    const slope = (k) => y + dy * (0.55 * k + 0.45 * k * k)
    b.part('roof', () => {
      ring(r + 0.025, y - 0.106, wide, y - 0.043, '#214562')
      ring(wide, y - 0.043, wide, y, '#17365d')
      for (let k = 0; k < 6; k++) {
        const p = wide + ((top - wide) * k) / 6,
          q = wide + ((top - wide) * (k + 1)) / 6
        const a = slope(k / 6),
          d = slope((k + 1) / 6)
        ring(p, a, q, d, ['#285789', '#235788', '#214e80'][j])
        for (let i = 0; i < 64; i++) {
          const angle = (i * TAU) / 64
          b.line(radial(angle, p, a + 0.006), radial(angle, q, d + 0.006), '#648bb4')
          if (k === 0) b.ball(...radial(angle, p, y), 0.014, 0.019, 0.014, '#3e72a3')
        }
      }
    })
  }
  b.part('finish', () => {
    b.beam([0, 2.729, 0], [0, 2.881, 0], 0.168, gold, 0.052, 16)
    b.ball(0, 2.931, 0, 0.092, 0.123, 0.092, gold)
    b.beam([0, 3.021, 0], [0, 3.158, 0], 0.047, gold, 0.006, 12)
  })
}

export function imperialHall(b, key, light, roof, lantern, timber, rail) {
  if (b.site?.plaza) return palaceCourt(b, key, light, roof, lantern, timber, rail)
  const tang = key === 'hanyuan',
    qing = key === 'taihe',
    width = tang ? 1.45 : 2.39
  const steps = qing ? 3 : tang ? 1 : 2
  const h = tang ? 0.27 : steps * 0.11
  b.part('base', () => {
    for (let j = 0; j < steps; j++) {
      const w = 2.897 - j * 0.148,
        dy = h / steps
      b.box(0, j * dy, 0, w, dy, 0.891 - 0.06 * j, tang ? '#ae8d70' : '#d5c9ad', true, 12)
      b.box(0, (j + 1) * dy - 0.032, 0, w + 0.034, 0.032, 0.899 - 0.06 * j, white, true, 12)
      for (const s of [-1, 1])
        b.at(s * 0.781, (j + 1) * dy, 0, 0, 0.722, () => rail(b, 1.3, 0, 0.601 - 0.04 * j, 9))
    }
    for (let i = 0; i < 6; i++) b.box(0, (i * h) / 6, 0.542 - 0.031 * i, 0.466, h / 6, 0.044, white)
  })
  b.at(0, h, 0, 0, 1, () => {
    const bays = tang ? 5 : qing ? 11 : 9
    timber(b, width, 0.58, 0.655, bays, light)
    bracketCourse(b, width, 0.58, 0.655, bays, tang ? '#7a4932' : qing ? '#245679' : jade)
    for (const s of [-1, 1]) {
      b.part('window', () => {
        // Split the centre door into inset lacquer panels and pick out
        // the bronze bosses without a bright line across the facade.
        const w = width / bays
        b.box(s * 0.189 * w, 0.047, 0.227, 0.351 * w, 0.421, 0.019, tang ? '#87341e' : '#9c2c20', false)
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 5; j++) {
            b.ball(s * w * (0.065 + i * 0.123), 0.101 + j * 0.073, 0.24, 0.0068, 0.0068, 0.005, '#cb9a51')
          }
        for (let k = 1; k <= Math.floor(bays / 2); k++) {
          const x = s * k * w
          b.box(x, 0.041, 0.217, w * 0.711, 0.067, 0.015, '#7a3526', false)
          b.box(x, 0.052, 0.227, w * 0.627, 0.046, 0.009, '#af5031', false)
          b.line([x - 0.36 * w, 0.341, 0.226], [x + 0.36 * w, 0.341, 0.226], '#8b623d')
        }
      })
      if (tang)
        b.at(s * 0.861, 0, 0.013, 0, 1, () => {
          b.box(0, 0, 0, 0.336, 0.061, 0.294, '#ad7754')
          for (const j of [-1, 1]) b.beam([0, 0, j * 0.114], [0, 0.304, j * 0.114], 0.02, red)
          roof(b, 0.305, 0.496, 0.405, 0.144, 0.716, '#566970')
        })
    }
  })
  const tile = tang ? '#53686d' : qing ? '#e7a32d' : '#cd8136'
  roof(b, h + 0.655, width + 0.314, 1.015, tang ? 0.422 : 0.322, tang ? 0.547 : 0.68, tile)
  if (tang) {
    for (const s of [-1, 1])
      b.at(1.13 * s, 0.262, 0.102, 0, 0.624, () => {
        timber(b, 0.658, 0.601, 0.543, 3, light)
        roof(b, 0.548, 0.98, 0.879, 0.329, 0.43, tile)
        b.at(0, 0.683, 0, 0, 1, () => timber(b, 0.439, 0.413, 0.144, 3, light))
        roof(b, 0.831, 0.784, 0.73, 0.363, 0.418, tile)
      })
  } else {
    b.at(0, h + 0.855, 0, 0, 1, () => timber(b, width * 0.838, 0.44, qing ? 0.337 : 0.241, 9, light))
    if (qing) bracketCourse(b, width * 0.838, 0.44, h + 1.19, 9, '#286477')
    roof(b, h + (qing ? 1.19 : 1.09), width + 0.035, 0.836, qing ? 0.413 : 0.315, 0.635, tile)
    if (qing)
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const t = i / 10
          b.ball(
            s * (1.176 - 0.427 * t),
            h + 1.357 - 0.154 * t + 0.414 * t * t,
            0.421 * (1 - t),
            0.023,
            0.043,
            0.022,
            gold,
          )
        }
  }
  for (const s of [-1, 1]) lantern(b, s * 0.548, h + 0.495, 0.34, 0.895)
}
