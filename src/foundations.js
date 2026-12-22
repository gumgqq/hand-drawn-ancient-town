import { lotSections } from './plotGeometry.js'
import { modular } from './blocks.js'
import { terraceFoot } from './terraces.js'
import { footprint, plant, wideFront, zAt } from './world.js'
import { gardens } from './districts.js'

// Only the rim of an elevated lot slopes away. A level building or path
// needs a bearing surface across that rim. Re-evaluate on nearby edits,
// including cuts one plot diagonally away from a corner.
export function footings(p, cluster, h) {
  if (!h || (plant(p.t) && !gardens.includes(p.t))) return []
  const pads = []
  function add(x, r) {
    const drop = h - terraceFoot(x, r)
    if (drop > 0) pads.push({ x, r, drop })
  }
  if (cluster) for (const cell of cluster.cells) add(cell.x, cell.r)
  else for (const [x, r] of footprint(p)) add(x, r)
  return pads
}

// A wash of slightly different stone colours is enough to suggest
// courses at game scale. Keep the joints staggered, without ink stripes.
function masonry(b, top, bottom, side, seed) {
  const next = (side + 1) % 4
  const mix = (a, c, t) => a.map((v, i) => v + (c[i] - v) * t)
  const edge = (p, t) => mix(p[side], p[next], t)
  const point = (u, v) => mix(edge(top, u), edge(bottom, u), v)
  const rows = Math.min(12, Math.ceil((top[0][1] - bottom[0][1]) / 0.16))
  for (let i = 0; i < rows; i++) {
    const v = i / rows,
      w = (i + 1) / rows
    const shift = (i + side) % 2 ? 0.15 : 0
    for (let u = 0; u < 1; ) {
      const end = Math.min(1, u + (u === 0 ? 0.34 - shift : 0.34))
      const shade = 1.12 - 0.24 * v + 0.084 * Math.cos(seed + side * 7 + i * 3.7 + u * 10)
      b.quad(point(u, w), point(u, v), point(end, v), point(end, w), '#8b8b79', shade)
      u = end
    }
  }
}

export function layFootings(b, p, pads) {
  if (!pads.length || p.t === 'wall') return // Joined walls carry their own narrower footing.
  const z = zAt(p.x, p.r)
  const field = gardens.includes(p.t)
  const road = ['gate', 'arch', 'lane'].includes(p.t)
  // Adjacent sill sections meet on the plot line, without daylight
  // between the three parts of a hall or under a shared house wall.
  const hall = wideFront(p) && !p.plaza
  const extent = field || road || p.plaza || hall || modular(p.t) ? 0.5 : 0.487
  const coping = field ? '#a9a575' : road ? '#b4ad98' : '#c1b89f'
  for (const { x, r, drop } of pads)
    b.part('base', () => {
      // Use the same bank coordinates as the terrain. The darker masonry
      // descends below the lowest corner. The crest sits inside the sill.
      const count = lotSections(x, r)
      for (let k = 0; k < count; k++) {
        const left = (2 * k) / count - 1,
          right = (2 * (k + 1)) / count - 1
        const ring = (y, size) =>
          [
            [left, -1],
            [right, -1],
            [right, 1],
            [left, 1],
          ].map(([a, c]) => {
            const u = x + a * size
            // Leave a narrow reveal along the exposed front and rear
            // of a long hall, without opening seams under its wings.
            return [u - p.x, y, zAt(u, r + c * (hall ? 0.49 : size)) - z]
          })
        const cap = ring(0.011, extent),
          lip = ring(-0.043, extent)
        const toe = ring(-drop - 0.012, 0.5)
        b.quad(...cap.slice().reverse(), coping)
        for (let i = 0; i < 4; i++) {
          if ((i === 3 && k > 0) || (i === 1 && k < count - 1)) continue
          const j = (i + 1) % 4
          b.quad(lip[i], cap[i], cap[j], lip[j], coping)
          if (drop >= 0.36 && !field) masonry(b, lip, toe, i, 17 * x + 23 * r + k)
          else b.quad(toe[i], lip[i], lip[j], toe[j], field ? '#807957' : '#89897b')
        }
      }
    })
}
