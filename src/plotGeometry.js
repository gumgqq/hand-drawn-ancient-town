import { zAt } from './world.js'

// Survey the frontage across the bearing surface, inside the edge of
// the plinth, so the whole frame shares one direction on a curved bank.
export function plinthAngle({ x, r, t }) {
  const w = t === 'tower' ? 0.46 : 1.32
  return Math.atan((zAt(x + w, r) - zAt(x - w, r)) / (2 * w))
}

// Intersect the axis through the centre of the door with a row of
// paving. For a straight bank the first correction is already exact.
export function axisOffset(site, depth) {
  const { x, r } = site
  const slope = Math.tan(plinthAngle(site))
  if (!slope) return 0
  const base = zAt(x, r)
  let u = 0
  for (let i = 0; i < 3; i++) u -= (u + slope * (zAt(x + u, r + depth) - base)) / (1 + slope * slope)
  return u
}

// Straight parcels need one face. On tight bends use tenths of a lot
// so the deck can meet even the short transition into a wetland inlet.
export function lotSections(x, r) {
  if (!Number.isFinite(x)) return 1
  let error = 0
  for (const v of [-0.5, 0.5]) {
    const start = zAt(x - 0.5, r + v),
      delta = zAt(x + 0.5, r + v) - start
    for (let i = 1; i < 4; i++) {
      const t = i / 4
      error = Math.max(error, Math.abs(zAt(x - 0.5 + t, r + v) - start - t * delta))
    }
  }
  return error > 0.021 ? 10 : error > 0.001 ? 4 : 1
}
