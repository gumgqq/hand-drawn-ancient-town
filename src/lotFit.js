import { Group } from 'three'
import { plinthAngle, axisOffset } from './plotGeometry.js'
import { centerZ, isPier } from './blocks.js'
import { followBank } from './fishing.js'
import { hasRiver, shore } from './land.js'
import { bankDepth, river, zAt } from './world.js'

// A building can contain tens of thousands of vertices at repeated x
// positions. Reuse exact bank samples, never interpolate between columns.
// Reset for every drawing, including previews after a terrain change.
const columns = new Float64Array(256)
const offsets = new Float64Array(256)
const banks = new Float64Array(256)
function localDepth(x, r, z) {
  const sign = Math.sign(r)
  if (!hasRiver()) return (u, v) => zAt(x + u, r + v) - z
  columns.fill(NaN)
  return (u, v) => {
    const a = x + u,
      row = r + v
    const k = Math.round(u * 251) & 255
    if (columns[k] !== a) {
      columns[k] = a
      banks[k] = shore(a, sign)
      offsets[k] = NaN
    }
    if (Math.abs(row) < 6 && Number.isNaN(offsets[k])) offsets[k] = river(a)
    return bankDepth(row, banks[k], offsets[k], a) - z
  }
}

// A paved court is cut to the bank. The roof ridge and its supporting
// frame above it are straight, even on an oblique parcel. Record just
// the boundary, leaving one mesh and the construction batches intact.
export function standOnPlinth(b) {
  b.plinth = {
    v: b.v.length,
    l: b.l.length,
    wicks: b.wicks.length,
    curves: b.curves.length,
    blooms: b.blooms?.length ?? 0,
  }
}

// Place the centre of each paving course on the perpendicular through
// the portal. z is a depth in the local frame, before bank projection.
export function masonryAxis(b, z) {
  if (!Number.isFinite(b.site?.x)) return 0
  const dir = b.cos * b.scale
  return axisOffset(b.site, z * dir) / dir
}

// Project in plot coordinates while the ink is still local to the anchor.
// The solid, its outlines, smooth shading, lamps and seasonal parts must
// use exactly the same projection. Construction spans retain their indices.
function project(b, depth, angle = 0) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const turn = (p, i) => {
    const u = p[i],
      v = p[i + 2]
    p[i] = c * u - s * v
    p[i + 2] = s * u + c * v
  }
  for (const key of ['v', 'l', 'wicks']) {
    const coords = b[key],
      end = b.plinth?.[key] ?? coords.length
    for (let i = 0; i < end; i += 3) coords[i + 2] = depth(coords[i], coords[i + 2])
    if (angle) for (let i = end; i < coords.length; i += 3) turn(coords, i)
  }
  for (let i = 0; i < b.curves.length; i++) {
    const part = b.curves[i]
    if (!b.plinth || i < b.plinth.curves) part[4] = depth(part[2], part[4])
    else if (angle) {
      turn(part, 2)
      // Ink.at uses the opposite sign for a rotation about Y.
      const cos = part[8],
        sin = part[9]
      part[8] = c * cos + s * sin
      part[9] = c * sin - s * cos
    }
  }
  b.blooms?.forEach(({ anchor }, i) => {
    if (!b.plinth || i < b.plinth.blooms) anchor[2] = depth(anchor[0], anchor[2])
    else if (angle) turn(anchor, 0)
  })
}

// Use one local plane for a mill, including the spinning wheel and axle.
// Applying the slope outside the rotation keeps both bearings stationary.
function millPlane(x, r) {
  const across = zAt(x + 0.5, r) - zAt(x - 0.5, r)
  let along = zAt(x, r + 0.5) - zAt(x, r - 0.5)
  // A straight mill race needs to clear the *inside* of a bend, including
  // row three where the river offset starts to taper off. Fit the whole
  // section at once so that the moving axle still meets both bearings.
  const z = zAt(x, r)
  for (let i = -4; i <= 4; i++) {
    const u = i / 8,
      mid = z + across * u
    along = Math.min(along, 2 * (zAt(x + u, r + 0.5) - mid), 2 * (mid - zAt(x + u, r - 0.5)))
  }
  return { across, along: Math.max(0.25, along) }
}
export function fitRotor(hit, p) {
  const { across, along } = millPlane(p.x, p.r)
  if (!across && along === 1) return
  const rotor = hit.parent
  const frame = new Group()
  frame.matrixAutoUpdate = false
  frame.matrix.elements[2] = across
  frame.matrix.elements[10] = along
  rotor.parent.add(frame)
  frame.add(rotor)
}

export function fitBuilding(b, { x, r, t }) {
  // Wall spans already use the endpoints of the adjoining walls.
  if (t === 'wall') return
  const z = centerZ(x, r)
  if (t === 'fishing' && isPier(x, r)) {
    // The main-channel angler keeps a rigid pose on a narrow, straight jetty.
    return followBank(b, (centerZ(x + 0.36, r) - centerZ(x - 0.36, r)) / 0.72)
  }
  if (t === 'pier') return project(b, (u, v) => centerZ(x + u, r) - z + v)
  if (t === 'windmill' || t === 'mill') {
    const { across, along } = millPlane(x, r)
    return project(b, (u, v) => across * u + along * v)
  }
  const depth = localDepth(x, r, z)
  if (b.plinth) return project(b, depth, plinthAngle({ x, r, t }))
  // The palace model includes the stair run and the sentries' plinths.
  // Recenter its asymmetric ground span [-.44, .61] within a single row.
  if (t === 'palace') {
    const setback = (Math.sign(r) || -1) * 0.079
    return project(b, (u, v) => depth(u, 0.9 * v + setback))
  }
  project(b, depth)
}
