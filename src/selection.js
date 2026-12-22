import * as T from 'three'
import { centerZ, fill, isPier, pierDepth } from './blocks.js'
import { grade, peak, peakHeight, plots, raised } from './land.js'
import { buildingGrade, edit, footprint, id, occupant, plant, rowAt, terrainLot, valid, zAt } from './world.js'
import { marks, strokeKind } from './brushwork.js'

// The automatic tool can resolve to a shop, water house or different
// plant. Use its actual result for both the ghost and the final stroke.
export function plotMark(tool, result) {
  if (result?.error || tool === 'erase') return 'remove'
  if (result?.restyled != null) return 'change'
  const type = result?.t ?? tool
  return strokeKind(type, plant(type))
}

// Draw the corners just above an ordinary stone sill. Both the visible
// grid and the ray intersections must use this offset.
const markerLift = 0.084

export function groundLot({ x, z }, sculpt = false) {
  const col = Math.round(x)
  const row = rowAt(x, z)
  const r = Math.round(row)
  if (sculpt) return terrainLot(col, r) ? { x: col, r } : null
  const bank = Math.sign(row)
  if (isPier(col, bank) && Math.abs(z - centerZ(x, bank)) <= pierDepth / 2) return { x: col, r: bank }
  return valid(col, r) ? { x: col, r } : null
}

// An oblique river makes the nearest *world* centre ambiguous. Resolve
// clicks inside a row of joined houses in the same coordinates as the lots.
// Eaves can extend outside the footprint, so always return one of its cells.
export function hitLot({ plot, lots }, { x, z }, sculpt = false) {
  if (!lots && !sculpt) return plot
  const row = rowAt(x, z)
  let nearest,
    best = Infinity
  const cells = lots ?? footprint(plot).map(([x, r]) => ({ x, r }))
  for (const cell of cells) {
    const d = (cell.x - x) ** 2 + (cell.r - row) ** 2
    if (d < best) {
      nearest = cell
      best = d
    }
  }
  return sculpt && !terrainLot(nearest.x, nearest.r) ? null : nearest
}

// A swept rectangle can contain more than one palace, or touch a single
// monument through several wings. Display just the sites that would change.
export function sitePreview(map, cells, tool, look) {
  if (tool === 'erase') {
    const sites = new Set()
    for (const { x, r } of cells) {
      const p = occupant(map, x, r)
      if (p) sites.add(p)
    }
    return [...sites]
  }
  const { next } = fill(map, cells, tool, edit, look)
  if (!next) return []
  const sites = []
  for (const { x, r } of cells) {
    const k = id(x, r)
    if (next[k] && next[k] !== map[k]) sites.push(next[k])
  }
  return sites
}

function lotZ(p, x, r) {
  return isPier(p.x, p.r) ? centerZ(x, p.r) + (r - p.r) * pierDepth : zAt(x, r)
}

export function markerHeight(p, sculpt = false) {
  return buildingGrade(p) + markerLift + (sculpt ? peakHeight(p.x, p.r) * 0.66 : 0)
}

// The camera can look almost horizontally across a plot. Even a small
// difference between the grid and the picked plane then shifts the cursor
// into another row. Keep one plane per distinct terrace, not per cell.
// A multi-lot floor uses the highest of its cells, already in this set.
let source, levels
function gridLevels() {
  if (source !== plots) {
    const heights = new Set([markerLift])
    if (raised()) for (const { x, r } of plots) heights.add(grade(x, r) + markerLift)
    levels = [...heights].sort((a, b) => b - a)
    source = plots
  }
  return levels
}

export function pickGrid(ray, surface, town, sculpt = false) {
  const { origin, direction } = ray
  const point = { x: 0, z: 0 }
  // Reeds, railings and the bridges are part of the terrain mesh too.
  // Only an elevated parcel can mask a grid plane behind it.
  const front = surface?.y > markerLift && groundLot(surface, true)
  const slope = front && (grade(front.x, front.r) > 0 || peak(front.x, front.r))
  for (const y of gridLevels()) {
    // A ridge or the face of a terrace hides the lower planes behind it.
    if (slope && surface.y > y) return front
    const t = (y - origin.y) / direction.y
    if (t < 0) continue
    point.x = origin.x + t * direction.x
    point.z = origin.z + t * direction.z
    const p = groundLot(point, sculpt)
    if (p && markerHeight(occupant(town, p.x, p.r) ?? p) === y) return p
  }
  return null
}

export function gridPath(p) {
  // Mountain cells only appear in the terrain brush. Keep their outlines
  // at the same height as the brush, while picking the actual exposed rock.
  const y = markerHeight(p, true)
  const path = []
  for (const sign of [-1, 1]) {
    const r = p.r + sign / 2
    for (let i = 0; i <= 4; i++) {
      const x = p.x + sign * (0.5 - i / 4)
      path.push([x, y, lotZ(p, x, r)])
    }
  }
  path.push(path[0])
  return path
}

// Four corner marks, each made up of two quads. Keep their pen width
// constant on broad courtyards. Reuse one buffer for the whole stroke.
const vertices = 4 * 2 * 6
export class PlotMarkers extends T.Mesh {
  constructor() {
    super(
      new T.BufferGeometry(),
      new T.MeshBasicMaterial({
        depthTest: false,
        depthWrite: false,
        transparent: true,
        opacity: 0.94,
        side: T.DoubleSide,
      }),
    )
    this.renderOrder = 15
    this.frustumCulled = false
    this.visible = false
  }

  show(plots, color = marks.timber.color, sculpt = false) {
    this.visible = !!plots.length
    if (!this.visible) return
    this.material.color.set(color)
    const count = plots.length * vertices
    let pos = this.geometry.attributes.position
    if (!pos || pos.count < count) {
      const capacity = Math.max(count, (pos?.count ?? 0) * 2)
      this.geometry.dispose()
      pos = new T.BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(T.DynamicDrawUsage)
      this.geometry.setAttribute('position', pos)
    }
    let index = 0
    for (const p of plots) {
      const [[left, back]] = footprint(p)
      const w = p.x - left + 0.49,
        d = p.r - back + 0.49
      const y = markerHeight(p, sculpt)
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          const point = (u, v) => {
            const x = p.x + a * (w - u)
            const r = p.r + b * (d - v)
            pos.setXYZ(index++, x, y, lotZ(p, x, r))
          }
          const arm = (u, v) => {
            point(0, 0)
            point(u, 0)
            point(0, v)
            point(u, 0)
            point(u, v)
            point(0, v)
          }
          arm(w > 1 ? 0.46 : 0.278, 0.052)
          arm(0.052, d > 1 ? 0.46 : 0.257)
        }
    }
    pos.needsUpdate = true
    this.geometry.setDrawRange(0, count)
  }
}
