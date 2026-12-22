import { enlargement, sites } from './capitals.js'
import { grade, land, peak } from './land.js'
import { footprint, id, occupant, valid } from './world.js'

function larger(p) {
  const option = enlargement(p.landmark)
  if (option && !p[option] && land.size >= 2) return { ...p, [option]: true }
}

function levelSite(cells) {
  if (!cells.every(([x, r]) => valid(x, r) && !peak(x, r))) return false
  const levels = cells.map(([x, r]) => grade(x, r))
  return Math.max(...levels) - Math.min(...levels) <= 0.5
}

// Reserve the corners before generating neighbourhoods. The old front
// remains buildable on small maps and on previously sculpted hillsides.
export function reserveSite(m, locked, put, x, r, key, plaza = false) {
  const t = sites[key][1]
  const compact = { x, r, t, landmark: key, look: 0, ...(plaza ? { plaza: true } : {}) }
  const candidate = larger(compact)
  const available = (cells) => cells.every(([i, j]) => !locked.has(id(i, j)) && !m[id(i, j)])
  const room = candidate && footprint(candidate)
  const p = room && available(room) && levelSite(room) ? candidate : compact
  const cells = footprint(p)
  if (!available(cells)) return
  put(x, r, t, p)
  if (m[id(x, r)]?.landmark === key) for (const [i, j] of cells) locked.add(id(i, j))
}

// Only the former approaches and ancillary structures can be folded
// into a new court, and only after the player accepts the displayed list.
function ancillary(p, other) {
  if (other.landmark) return false
  const dx = other.x - p.x,
    dr = other.r - p.r
  if (p.landmark === 'deshou') return other.t === (dx === -1 ? 'lotus' : 'gallery')
  if (p.landmark === 'xuande') return other.t === 'wall'
  if (p.landmark === 'tie' && dr === 0) return other.t === (dx === -1 ? 'temple' : 'pine')
  return dx === 0 && dr === 1 && other.t === 'lane'
}

export function expansionPlan(m, p) {
  const site = larger(p)
  if (!site || m[id(p.x, p.r)] !== p) return
  const cells = footprint(site)
  if (!levelSite(cells)) return { site, error: '请先平整院址，避开水面和山峰。' }
  const next = { ...m },
    joined = [],
    blocked = new Set()
  for (const [x, r] of cells) {
    const old = occupant(m, x, r)
    if (!old || old === p) continue
    if (!ancillary(p, old)) {
      blocked.add(old)
      continue
    }
    joined.push(old)
    delete next[id(x, r)]
  }
  next[id(p.x, p.r)] = site
  return blocked.size ? { site, blocked: [...blocked] } : { site, next, joined }
}
