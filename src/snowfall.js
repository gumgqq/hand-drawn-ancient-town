import { BufferAttribute } from 'three'
import { bounds } from './land.js'
import { random } from './world.js'

// Smooth, absolute-time trajectories. No frame integration, so pausing,
// changing climate and following a walker don't move or reseed the field.
export function snowField(geometry) {
  const v = geometry.attributes.position
  const rand = random(70391)
  const shapes = new BufferAttribute(new Float32Array(v.count * 3), 3)
  geometry.setAttribute('flake', shapes)
  const seeds = Array.from({ length: v.count }, (_, i) => {
    const size = rand() ** 1.65
    shapes.setXYZ(i, size, rand(), rand())
    return {
      u: rand(),
      v: rand(),
      start: rand(),
      speed: 0.265 + 0.156 * size + 0.147 * rand(),
      phase: rand() * Math.PI * 2,
      flutter: 0.72 + 0.94 * rand(),
      glide: 0.046 + 0.092 * rand(),
    }
  })
  return function settle(time) {
    const n = Math.min(v.count, Math.round(1300 * bounds.scale ** 1.6))
    geometry.setDrawRange(0, n)
    for (let i = 0; i < n; i++) {
      const f = seeds[i]
      const cycle = f.start + (time * f.speed) / 7
      const turn = Math.floor(cycle)
      const descent = 7 * (cycle - turn)
      // Re-enter on a new line only while invisible, above the cloud veil.
      const x = (((f.u + 0.618034 * turn) % 1) - 0.5) * (bounds.width + 1)
      const z = (((f.v + 0.414214 * turn) % 1) - 0.5) * (bounds.depth + 1)
      // Broad gusts travel through the neighbourhood, with slower air
      // near the ground and a smaller independent flutter in each flake.
      const a = time * 0.43 - 0.19 * x + 0.08 * z
      const b = time * 0.71 + 0.14 * x - 0.31 * z
      const lift = 0.44 + 0.56 * Math.min(1, (7 - descent) * 0.41)
      const flutter = f.phase + time * f.flutter + 0.35 * Math.sin(b)
      const drift = (descent - 3.5) * (0.12 + 0.08 * f.flutter)
      v.setXYZ(
        i,
        x + drift + lift * (0.44 * Math.sin(a) + 0.123 * Math.cos(b) + f.glide * Math.sin(flutter)),
        6.81 - descent + 0.049 * Math.sin(flutter) + 0.041 * Math.cos(b),
        z + lift * (0.32 * Math.cos(0.69 * a + 0.47 * b) + f.glide * Math.cos(1.19 * flutter)),
      )
    }
    v.needsUpdate = true
  }
}
