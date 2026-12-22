import { appearance, clothes, coiffure, sleeve, stature } from './attire.js'
import { oval } from './ornament.js'

// Stationary people use the same proportions, clothes and hair as street walkers.
export function resident(b, index, job, color, hold = false, turn = 0) {
  const a = appearance(index, job)
  if (color) a.color = color
  b.at(0, 0, 0, 0, stature(job), () => {
    clothes(b, a)
    b.at(0, 0, 0, turn, 1, () => coiffure(b, a))
    for (const s of [-1, 1]) {
      const x = s * 0.009
      b.beam([0, 0.077, s * 0.018], [x, 0.011, s * 0.019], 0.016, '#54483d', 0.011, 8)
      b.beam([x, 0.01, s * 0.019], [x, 0.019, s * 0.019], 0.012, '#e3d5bd', 0.012, 8)
      oval(b, x + 0.007, 0.008, s * 0.019, 0.023, 0.009, 0.012, '#372827', 8)
      b.at(0, 0.157, s * 0.032, 0, 1, () => sleeve(b, a, s, hold || job === 'musician'))
    }
  })
}
// The willow-side shop has an open gallery instead of the goods counter.
// Keep the soles, table feet and awning posts on the same deck on raised banks.
export function teaGuests(b) {
  const timber = '#72422f',
    rim = '#cb965b',
    porcelain = '#c6daca'
  b.part('base', () => {
    b.box(0, 0.006, 0.405, 0.816, 0.043, 0.136, timber)
    for (let j = 0; j < 3; j++)
      b.box(0, 0.049, 0.363 + j * 0.048, 0.839, 0.015, 0.047, j === 1 ? '#b78250' : '#bc8c5c')
    b.box(0, 0.02, 0.475, 0.82, 0.007, 0.006, rim, false)
  })
  b.at(0, 0.064, 0.387, 0, 1, () => {
    for (const s of [-1, 1]) {
      const x = 0.372 * s
      b.beam([x, 0, 0.055], [x, 0.343, 0.055], 0.013, timber, 0.011, 8)
      b.beam([x, 0.261, 0.055], [x, 0.353, -0.056], 0.009, rim, 0.009)
      for (const d of [-1, 1]) b.box(0.084 * s, 0, 0.051 * d, 0.015, 0.103, 0.015, timber, false)
      b.box(0, 0.076, s * 0.052, 0.167, 0.023, 0.012, timber, false)
    }
    b.box(0, 0.099, 0, 0.218, 0.012, 0.141, '#a8693e')
    b.box(0, 0.104, 0.071, 0.209, 0.003, 0.003, rim, false)
    b.part('finish', () => {
      for (const s of [-1, 1]) {
        const x = 0.067 * s,
          z = s * 0.017
        b.beam([x, 0.111, z], [x, 0.116, z], 0.025, '#59736a', 0.028, 10)
        b.beam([x, 0.116, z], [x, 0.142, z], 0.011, porcelain, 0.021, 12)
        b.beam([x, 0.142, z], [x, 0.143, z], 0.018, '#926336', 0.017, 12)
      }
      oval(b, 0, 0.133, -0.022, 0.023, 0.024, 0.021, '#56887b', 10)
      b.beam([0, 0.143, -0.022], [0, 0.166, -0.022], 0.012, porcelain, 0.009, 10)
      b.beam([0, 0.131, -0.011], [0, 0.155, 0.021], 0.009, '#56887b', 0.005)
    })
    b.part('roof', () => {
      for (let j = -3; j <= 3; j++) {
        const x = j * 0.115,
          cloth = j % 2 ? '#55847a' : '#709a87'
        b.quad(
          [x - 0.058, 0.395, -0.11],
          [x + 0.058, 0.395, -0.11],
          [x + 0.058, 0.346, 0.099],
          [x - 0.058, 0.346, 0.099],
          cloth,
        )
        b.box(x, 0.32, 0.099, 0.112, 0.027, 0.008, cloth, false)
        b.line([x - 0.051, 0.326, 0.104], [x + 0.051, 0.326, 0.104], '#f3d693')
      }
    })
    for (const s of [-1, 1])
      b.occupants(() =>
        b.at(0.18 * s, 0.001, 0.006, s === 1 ? Math.PI : 0, 1, () =>
          resident(b, 4 + s, s === 1 ? 'woman' : 'elder', null, true, 0.14 * s),
        ),
      )
  })
}
