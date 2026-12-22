import { TAU } from './ink.js'
import { seasonal } from './phenology.js'

// A cupped leaf with a low central eye, curled rim and radiating veins.
// The leaves stay on the pond. Stems and petals emerge together in season.
export function pondLotus(b, x, y, z, r, flower, white = false) {
  const angle = TAU * b.rand()
  const lifted = b.rand() < 0.23
  const h = y + (lifted ? 0.031 : 0.005) + 0.005 * b.rand()
  const base = [x, h, z]
  const color = ['#6c914f', '#568261', '#77985a', '#8c9d57'][Math.floor(b.rand() * 4)]
  const edge = (j, scale = 1) => {
    const t = (j / 16) * TAU
    const d = r * (1 + 0.064 * Math.cos(t * 5 + angle)) * scale
    return [
      x + d * Math.sin(t + angle),
      h + d * (0.141 + 0.062 * Math.cos(3 * t) + Math.sin(t) * (lifted ? 0.34 : 0.065)),
      z + 0.86 * d * Math.cos(t + angle),
    ]
  }
  if (lifted) b.beam([x - 0.015, y, z], base, 0.004, '#607347', 0.003, 4)
  for (let j = 0; j < 16; j++) {
    b.tri(base, edge(j), edge(j + 1), color, 0.98 + 0.085 * Math.sin(3 * j))
    if (j % 3 === 0) b.line(base, edge(j, 0.83), '#96a869')
    if (j % 5 === 1) b.line(edge(j), edge(j + 1), '#486b50')
  }
  if (!flower) return
  seasonal(b, 'lotus', [x, h, z], () => {
    const a = angle + Math.PI * 0.32
    const u = x + 0.027 * Math.cos(a),
      v = z + 0.027 * Math.sin(a)
    const top = h + 0.057 + r * 0.48
    b.beam(base, [u, top, v], 0.0045, '#5c7542', 0.0033, 5)
    for (let i = 0; i < 14; i++) {
      const t = a + i * 2.39996
      const d = i < 8 ? 0.052 : 0.028
      const point = (q, height, s = 0) => [
        u + d * q * Math.cos(t) - s * Math.sin(t),
        top + height,
        v + d * q * Math.sin(t) + s * Math.cos(t),
      ]
      const tip = point(1, i < 8 ? 0.035 : 0.054)
      const fold = point(0.6, 0.016)
      for (const s of [-1, 1]) {
        const side = point(0.56, i < 8 ? 0.022 : 0.033, 0.014 * s)
        b.tri(point(0.06, 0), side, fold, white ? '#e0cd9c' : '#d68087')
        b.tri(fold, side, tip, white ? '#fff5db' : i < 8 ? '#eeabb1' : '#f9d0cb', s < 0 ? 1 : 0.88)
      }
    }
    b.beam([u, top + 0.017, v], [u, top + 0.039, v], 0.009, '#dfaa44', 0.013, 7)
  })
}
