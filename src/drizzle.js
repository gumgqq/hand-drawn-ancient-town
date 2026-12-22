import { BufferAttribute } from 'three'
import { bounds } from './land.js'
import { random } from './world.js'

export function rainField(geometry) {
  const points = geometry.attributes.position
  const rand = random(37159)
  // Fade each stroke towards the tail without a second draw or per-frame colour uploads.
  const color = new BufferAttribute(new Uint8Array(points.count * 4), 4, true)
  geometry.setAttribute('color', color)
  const drops = Array.from({ length: points.count / 2 }, (_, i) => {
    const strength = 0.8 + 0.2 * rand()
    color.setXYZW(2 * i, 1, 1, 1, strength)
    color.setXYZW(2 * i + 1, 1, 1, 1, strength * 0.42)
    return {
      u: rand(),
      v: rand(),
      phase: rand(),
      speed: 3.45 + 1.45 * rand(),
      length: 0.084 + 0.09 * rand(),
      slant: 0.135 + 0.06 * rand(),
    }
  })
  return function drizzle(time) {
    const width = bounds.width - 1,
      depth = bounds.depth - 1
    const n = Math.min(drops.length, Math.round(1.5 * width * depth))
    geometry.setDrawRange(0, 2 * n)
    for (let i = 0; i < n; i++) {
      const d = drops[i]
      // A fresh path each descent, reproducible when paused or changing the camera.
      const cycle = d.phase + (time * d.speed) / 6.8
      const turn = Math.floor(cycle)
      const y = 6.5 - 6.8 * (cycle - turn)
      const x = (((d.u + 0.618034 * turn) % 1) - 0.5) * width + (3 - y) * d.slant
      const z = (((d.v + 0.414214 * turn) % 1) - 0.5) * depth
      points.setXYZ(2 * i, x, y, z)
      points.setXYZ(2 * i + 1, x - d.slant * d.length, y + d.length, z)
    }
    points.needsUpdate = true
  }
}
