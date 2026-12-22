import * as T from 'three'
import { TAU } from './ink.js'

const knot = [-0.036, 0.222, 0.013]
// A wrapped kerchief is lofted over the swept hair. The lower bands dip
// behind the ears, then overlap diagonally above the brow.
export function wrap(b) {
  const ring = (i, row) => {
    const a = (TAU * i) / 24,
      c = Math.cos(a),
      s = Math.sin(a),
      p = Math.sin(2 * a + 0.24)
    const [r, h, dx, dy] = [
      [0.038, 0.21, -0.0001, 0.01 * c + 0.0021 * p],
      [0.0396, 0.214, 0, 0.01 * c + 0.002 * p],
      [0.039, 0.221, -0.0005, 0.009 * c - 0.006 * s],
      [0.0398, 0.223, -0.0008, 0.009 * c - 0.006 * s],
      [0.038, 0.231, -0.001, 0.003 * c + 0.002 * s + 0.0015 * p],
      [0.034, 0.238, -0.003, 0.001 * c + 0.001 * s + 0.001 * p],
      [0.026, 0.246, -0.006, 0.001 * p],
      [0.016, 0.249, -0.009, 0.001 * p],
      [0, 0.251, -0.014, 0],
    ][row]
    const f = 1 + (row > 4 ? 0.047 : 0.009) * Math.cos(6 * a)
    return [dx + c * r * f, h + dy, s * r * f]
  }
  const shades = ['#892925', '#bd3828', '#e2573b', '#a32f27', '#cd4932', '#cb4834', '#bd3d2d', '#a83028']
  for (let i = 0; i < 24; i++) {
    for (const [j, tint] of shades.entries()) {
      const start = ring(i, j),
        end = ring(i + 1, j),
        up = ring(i, j + 1)
      b.quad(start, up, ring(i + 1, j + 1), end, tint, 1 + 0.058 * Math.cos(i * 1.87))
      if (j === 0 || j === 4) b.line(start, end, j ? '#ed8a5a' : '#76201d')
      if (j === 3 && i % 2 === 0)
        b.line(
          start,
          start.map((v, k) => 0.26 * v + 0.74 * end[k]),
          '#f2a364',
        )
      if (j === 5 && i % 4 === 1) b.line(start, up, '#ac392d')
    }
  }
  b.at(...knot, 0, 1, () => {
    for (const s of [-1, 1]) {
      b.beam([-0.002, 0, 0], [-0.012, s * 0.008, 0.009 * s], 0.008, '#a73022', 0.011, 8)
      b.ball(-0.013, s * 0.009, 0.009 * s, 0.01, 0.008, 0.011, '#d34b30')
    }
    b.beam([-0.012, -0.009, 0.002], [-0.006, 0.01, 0.003], 0.009, '#d44930', 0.008, 9)
    b.line([-0.018, -0.006, 0.006], [-0.013, 0.008, 0.008], '#f2ac73')
  })
}

// Two pleated strips share a pinned root. The travelling wave increases
// toward the free ends, which drop closer to the shoulders at rest.
export function ribbons(body) {
  const n = 10,
    positions = [],
    colors = [],
    index = []
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i <= n; i++) {
      const start = positions.length / 3
      for (const c of j ? ['#8f2822', '#c94832', '#e26345'] : ['#b93527', '#ea5c3e', '#c53d2b']) {
        positions.push(0, 0, 0)
        colors.push(...new T.Color(c).toArray())
      }
      if (i < n) for (const a of [start, start + 1]) index.push(a, a + 3, a + 1, a + 1, a + 3, a + 4)
    }
  }
  const g = new T.BufferGeometry(),
    v = new T.Float32BufferAttribute(positions, 3)
  v.setUsage(T.DynamicDrawUsage)
  g.setAttribute('position', v)
  g.setAttribute('surface', new T.Uint8BufferAttribute(new Uint8Array(v.count), 1))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(index)
  const strip = new T.Mesh(g, body.children[0].material)
  strip.name = '巾尾'
  strip.position.set(...knot)
  strip.frustumCulled = false
  body.add(strip)
  function wave(beat, pace) {
    for (let j = 0; j < 2; j++) {
      const side = j ? -0.008 : 0.024
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          phase = beat * 6.7 - t * 5.41 + j * 2
        const fold = t * 0.64 * Math.sin(t * 3.8 + phase * 0.36)
        const width = 0.006 + Math.sin(t * 2.5) * 0.0033
        const x = -(j ? 0.083 : 0.062) * t
        const y = t * ((j ? 0.015 : -0.009) - 0.025 * (1 - pace) * t - 0.021 * t + 0.009 * Math.sin(phase))
        const z = t * (side + 0.007 * Math.cos(phase))
        for (let k = -1; k <= 1; k++) {
          v.setXYZ(
            (j * (n + 1) + i) * 3 + k + 1,
            x + k * 0.004 * t * t,
            y + width * k,
            z + k * fold * width + (k ? 0 : 0.003 * t),
          )
        }
      }
    }
    v.needsUpdate = true
    g.computeVertexNormals()
  }
  wave(0, 1)
  return wave
}
