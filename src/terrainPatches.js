import { terrainBase, terrainPools, terrainRelief, crops, refreshCrops } from './terrain.js'
import { bounds, land, plots, isPool, naturalMark } from './land.js'
import { occupant, id } from './world.js'
import { openEstuary } from './qiantang.js'
import { shoreline } from './landwash.js'
import { forget } from './ink.js'

// Derive the edit from the two revisions, so the brush, undo and redo all
// have exactly the same dependencies. A rerouted estuary changes the actual
// cutout in the river bank and needs a new base and sailing channel.
export function terrainChanges(before) {
  if (!before || before === land || openEstuary(before) !== openEstuary(land)) return null
  for (const k of ['kind', 'seed', 'size', 'city', 'hydro', 'wild', 'geography', 'survey', 'estuary'])
    if (before[k] !== land[k]) return null
  const keys = new Set([...Object.keys(before.terrain ?? {}), ...Object.keys(land.terrain ?? {})])
  const cells = []
  let water = false
  for (const k of keys) {
    const old = before.terrain?.[k]
    if (old === land.terrain?.[k] && before.ridgeBase?.[k] === land.ridgeBase?.[k]) continue
    const [x, r] = k.split(',').map(Number)
    cells.push({ x, r })
    if (((old ?? naturalMark(x, r)) === -1) !== isPool(x, r)) water = true
  }
  return { cells, water }
}

// An earthwork can change support under a neighbouring building's corner.
// Tag the renderer of the whole court or connected row, even if the edited
// corner is several lots away from its anchor.
function adjacentBuildings(m, layout, cells, radius) {
  const affected = new Set()
  for (const { x, r } of cells)
    for (let u = x - radius; u <= x + radius; u++)
      for (let v = r - radius; v <= r + radius; v++) {
        const p = occupant(m, u, v)
        if (!p) continue
        const k = id(p.x, p.r)
        affected.add(layout.get(k)?.key ?? k)
      }
  return affected
}

// Plot records are immutable. Include both sides of a demolition or a
// replacement. Two lots cover the warehouse across its towpath, the gate
// in front of a nine-lot court, and the neighbour of a removed wing.
export function changedBuildings(previous, m, layout, edits) {
  if (edits) return adjacentBuildings(m, layout, edits.cells, 1)
  if (previous === m) return new Set()
  const cells = []
  for (const k in previous) if (!m[k]) cells.push(previous[k])
  for (const k in m) if (m[k] !== previous[k]) cells.push(m[k])
  // For large fills a single pass is cheaper than visiting each neighbour.
  return cells.length > 48 ? null : adjacentBuildings(m, layout, cells, 2)
}

// At most four regions per axis on a 50 x 50 map. The crop index buffers
// are independent of the hills, so building or clearing an ordinary lot
// never regenerates slopes, boulders or plants.
export class TerrainPatches {
  constructor(m, wash, island) {
    this.coast = []
    this.ground = terrainBase(this.coast)
    this.parts = []
    const width = 13
    for (let left = bounds.min; left <= bounds.max; left += width)
      for (let top = bounds.min; top <= bounds.max; top += width) {
        const inside = (x, r, extra = 0) =>
          x >= left - extra && x < left + width + extra && r >= top - extra && r < top + width + extra
        this.parts.push({ inside })
      }
    this.update(m, wash, island)
  }

  update(m, wash, island, edits) {
    if (!edits || edits.water) {
      if (this.pools) forget(this.pools)
      const contours = this.coast.slice()
      this.pools = terrainPools(contours, island)
      this.ground.add(this.pools)
      shoreline(wash, contours)
    }
    this.meshes = this.ground.children.filter((o) => o.isMesh)
    if (this.pools.children.length) this.meshes.push(this.pools.children[0])
    for (const part of this.parts) {
      // Slopes depend on the eight adjacent cells. Their normals also use
      // triangles from the next ring. Paddy margins need only the first.
      const { inside } = part
      if (!edits || edits.cells.some(({ x, r }) => inside(x, r, 2))) {
        const nearby = plots.filter(({ x, r }) => inside(x, r, 1))
        if (part.relief) forget(part.relief)
        part.relief = terrainRelief(nearby, inside)
        this.ground.add(part.relief)
        if (!edits || edits.cells.some(({ x, r }) => inside(x, r, 1))) {
          if (part.crops) forget(part.crops)
          part.crops = crops(m, nearby.filter(({ x, r }) => inside(x, r)))
          this.ground.add(part.crops)
        }
      }
      if (part.relief.children.length) this.meshes.push(part.relief.children[0])
    }
  }

  refreshCrops(m) {
    for (const part of this.parts) refreshCrops(part.crops, m)
  }
}
