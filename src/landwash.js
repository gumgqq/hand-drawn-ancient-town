import * as T from 'three'
import { bounds, grade, peakHeight, plots } from './land.js'
import { buildingGrade, footprint, plant, zAt } from './world.js'
import { centerZ } from './blocks.js'
import { inTaiye } from './jadeIsland.js'

// One reusable map records shoreline proximity, silhouette height, foliage
// and ground contact. It is updated on edits, never per animation frame.
export function landWash() {
  // Keep at least eight texels per plot for contact shadows and the
  // shallow-water fringe on both the legacy maps and the wider board.
  const resolution = Math.max(320, 32 * Math.ceil(bounds.width / 4))
  const data = new Uint8Array(resolution * resolution * 4)
  const texture = new T.DataTexture(data, resolution, resolution)
  texture.minFilter = texture.magFilter = T.LinearFilter
  return texture
}
export function shoreline(texture, contours) {
  const bytes = texture.image.data,
    n = texture.image.width,
    k = n / bounds.width
  bytes.fill(0)
  // Paint the actual sampled shore, including all branches and islands.
  // Keep squared distances here and shape the falloff in the water shader.
  const r = k * 1.49
  for (const points of contours)
    for (const [x, , z] of points) {
      const cx = n * 0.5 + k * x - 0.5,
        cz = n * 0.5 + k * z - 0.5
      for (let j = Math.max(0, Math.floor(cz - r)); j <= Math.min(n - 1, cz + r); j++) {
        const y = (j - cz) ** 2
        for (let i = Math.max(0, Math.floor(cx - r)); i <= Math.min(n - 1, cx + r); i++) {
          const a = 4 * (n * j + i),
            amount = 255 * (1 - (y + (i - cx) ** 2) / (r * r))
          if (amount > bytes[a]) bytes[a] = amount
        }
      }
    }
  texture.needsUpdate = true
}

export function silhouettes(texture, m) {
  const bytes = texture.image.data,
    n = texture.image.width,
    scale = n / bounds.width
  for (let i = 0; i < bytes.length; i += 4) bytes[i + 1] = bytes[i + 2] = bytes[i + 3] = 0
  function paint(x, z, w, d, h, tree) {
    const cx = n * 0.5 + scale * x - 0.5,
      cz = n * 0.5 + scale * z - 0.5
    const sx = scale * w,
      sz = scale * d
    const left = Math.max(0, Math.floor(cx - sx)),
      right = Math.min(n - 1, cx + sx)
    for (let j = Math.max(0, Math.floor(cz - sz)); j <= Math.min(n - 1, cz + sz); j++) {
      const v = ((j - cz) / sz) ** 2
      for (let i = left; i <= right; i++) {
        const q = 1 - v - ((i - cx) / sx) ** 2
        if (q <= 0) continue
        const idx = 4 * (j * n + i)
        const height = Math.min(255, Math.round(h * 55 * Math.min(1, q * 2.5)))
        if (height > bytes[idx + 1]) {
          bytes[idx + 1] = height
          bytes[idx + 2] = tree ? 255 : 0
        }
        bytes[idx + 3] = Math.max(bytes[idx + 3], Math.min(255, Math.round(318 * q)))
      }
    }
  }
  for (const { x, r } of plots) {
    const height = peakHeight(x, r)
    if (height) paint(x, zAt(x, r), 0.89, 0.82, height + grade(x, r), true)
  }
  for (const p of Object.values(m)) {
    const { t } = p
    if (t === 'lane' || t === 'lotus' || t === 'rice' || t === 'hedge') continue
    const tree = plant(t)
    const h =
      t === 'palace' || t === 'tower' ? 2 : t === 'pier' ? 0.16 : t === 'dock' ? 0.63 : tree ? 1.14 : 0.97
    const top = buildingGrade(p) + h + 0.45 * ((p.level ?? 1) - 1)
    if (inTaiye(p)) {
      // Only the central dagoba and cypresses rise above this island.
      // The nine reserved lots include open water under the approach.
      paint(p.x, p.r - 0.15, 0.44, 0.45, top, false)
      for (const dx of [-0.71, 0.7]) paint(p.x + dx, p.r - 0.24, 0.36, 0.48, 0.98, true)
      continue
    }
    // A long horizontal ellipse misses both wings of a riverside court.
    for (const [x, r] of footprint(p))
      paint(x, centerZ(x, r), tree ? 0.56 : 0.762, tree ? 0.51 : 0.72, top, tree)
  }
  texture.needsUpdate = true
}
