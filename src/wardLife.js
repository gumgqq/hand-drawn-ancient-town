import { bounds, grade, hash, land, mountainous, CAPITAL, PORT, MARSH, SNOW } from './land.js'
import { directions, reachableLanes, roadLot } from './roads.js'
import { streetside } from './shops.js'
import { footprint, id, neighbors, occupant } from './world.js'

// The old wards keep their shops and houses. Give new families a trade
// suited to the street, with local variations beyond the centre.
const trades = {
  linan: ['silk', 'parasol', 'tea', 'dye', 'florist', 'herbs', 'qinHouse'],
  changan: ['inn', 'incense', 'post', 'wine', 'smith', 'silk', 'joiner'],
  nanjing: ['bookshop', 'paperMill', 'dye', 'silk', 'parasol', 'tea', 'herbs'],
  kaifeng: ['noodles', 'wine', 'fruit', 'inn', 'bun', 'herbs', 'chess'],
  shuntian: ['herbs', 'chess', 'post', 'inn', 'tea', 'joiner', 'bookshop'],
  garden: ['bookshop', 'tea', 'florist', 'qinHouse', 'incense', 'chess'],
  market: ['noodles', 'tea', 'wine', 'silk', 'fruit', 'bun', 'herbs'],
  wharf: ['joiner', 'dye', 'inn', 'paperMill', 'smith', 'post', 'silk'],
  capital: ['inn', 'tea', 'silk', 'bookshop', 'post', 'chess', 'incense'],
  hills: ['post', 'herbs', 'joiner', 'inn', 'tea', 'smith'],
}
const companion = {
  academy: 'library',
  library: 'bookshop',
  stage: 'bun',
  fruit: 'bun',
  bun: 'fruit',
  post: 'inn',
  inn: 'noodles',
  tea: 'chess',
  dock: 'joiner',
  silk: 'dye',
  dye: 'silk',
  willow: 'tea',
}
// Offer one matching neighbour on a free street frontage. A row of
// extendible buildings takes precedence, as does an existing partner.
export function streetPartner(m, x, r, near) {
  for (const p of near) {
    const t = companion[p.t]
    if (!t || p.landmark || grade(p.x, p.r) !== grade(x, r)) continue
    if (!near.some((q) => q.t === t) && !neighbors(m, p.x, p.r).some((q) => q.t === t)) return t
  }
}
// Standalone shops open toward the lane. Merged houses already choose
// their longest frontage in the building planner.
export const shopFronts = new Set([
  ...Object.keys(streetside),
  ...Object.values(trades).flat(),
  ...Object.values(companion),
])
function shop(m, x, r, palette, offset) {
  const near = neighbors(m, x, r).map((p) => p.t)
  const occupied = near.some((t) => Object.hasOwn(streetside, t))
  const fits = (t) => t && !near.includes(t) && !(occupied && Object.hasOwn(streetside, t))
  for (const t of near) if (fits(companion[t])) return companion[t]
  for (let i = 0; i < palette.length; i++) {
    const t = palette[(offset + i) % palette.length]
    if (fits(t)) return t
  }
  return 'herbs'
}

// A short row shares a continuous stretch of accessible pavement. Guard
// approaches and the foreground of multi-lot monuments stay open.
function frontages(m, seed) {
  const clear = new Set()
  for (const p of Object.values(m)) {
    if (!p.landmark && p.t !== 'palace' && p.t !== 'gate') continue
    for (const [x, r] of footprint(p))
      for (let dx = -1; dx <= 1; dx++) for (let dr = -1; dr <= 1; dr++) clear.add(id(x + dx, r + dr))
  }
  const lots = new Map()
  function survey(a, b, dx, dr) {
    const x = a + dx,
      r = b + dr,
      k = id(x, r)
    if (Math.abs(r) < 3 || Math.abs(x) <= 1 || clear.has(k) || lots.has(k)) return
    // Keep the banks by Leifeng, the river bend and the central avenue
    // of Chang'an clear. Their open vistas are part of each city plan.
    if (land.city === 'linan' && ((r > 8 && x >= -12) || (x <= -6 && Math.abs(r) <= 5))) return
    if (land.city === 'changan' && Math.abs(x) <= 2) return
    if (m[k] || !roadLot(x, r) || occupant(m, x, r)) return
    if (Math.abs(grade(x, r) - grade(a, b)) > 0.25) return
    const inner = Math.max(Math.abs(x), Math.abs(r)) <= 16
    // Prefer corners and established streets to scattered outlying plots.
    const score = hash(x + seed, r - 51) + 0.23 * neighbors(m, x, r).length + (inner ? 0.45 : 0)
    lots.set(k, { x, r, dx, dr, score, inner })
  }
  for (let x = bounds.min + 1; x < bounds.max; x++) for (const s of [-1, 1]) survey(x, 2 * s, 0, s)
  for (const { x, r } of reachableLanes(m)) {
    if (m[id(x, r)].t !== 'lane') continue
    for (const [dx, dr] of directions) survey(x, r, dx, dr)
  }
  return lots
}

// Only run on a freshly generated 50×50 plan. Do not spend the layout
// generator's random sequence or touch any player-built plot on restore.
export function wardLife(m, seed, style) {
  const lots = frontages(m, seed)
  const local = land.kind === CAPITAL ? 'capital' : [2, PORT, MARSH].includes(land.kind) ? 'wharf' : 'market'
  const palette = trades[land.city] ?? trades[style] ?? trades[local]
  const quiet = !land.city && (style === 'garden' || (mountainous() && (!style || style === 'native')))
  const limit = Math.min(quiet ? 52 : 80, Math.round(lots.size * (quiet ? 0.38 : 0.53)))
  const priority = [...lots.values()].sort((a, b) => b.score - a.score)
  // Even well-connected inner streets need vacant frontages for players.
  let innerLeft = Math.floor(priority.filter((p) => p.inner).length * 0.68)
  let built = 0
  for (const p of priority) {
    if (built >= limit) break
    const { x, r, dx, dr } = p
    if (!lots.has(id(x, r))) continue
    const row = [p]
    for (const s of [-1, 1]) {
      const q = lots.get(id(x + s * dr, r + s * dx))
      if (q && q.dx === dx && q.dr === dr) row.push(q)
    }
    // Let two homes share their roof where a shop can take the end bay.
    const trade = row.length === 3 ? row[1] : row.length === 2 || hash(x + 93, r + seed) < 0.43 ? p : null
    const shops = mountainous() && grade(x, r) > 1 ? trades.hills : palette
    const twoFloors = !quiet && hash(x - 41, r + seed) < 0.22
    for (const q of row) {
      if (built >= limit) break
      if (q.inner && !innerLeft) continue
      const { x, r } = q
      const roll = hash(x - seed, r + 17)
      let t = roll < 0.18 ? 'court' : 'home'
      if (q === trade) t = shop(m, x, r, shops, Math.floor(roll * shops.length))
      else if (mountainous() && land.kind !== SNOW && grade(x, r) > 1 && roll < 0.36) t = 'lodge'
      m[id(x, r)] = { x, r, t }
      if (t === 'home' && twoFloors) m[id(x, r)].level = 2
      if (q.inner) innerLeft--
      // Leave a free frontage between groups for gardens and later building.
      lots.delete(id(x, r))
      for (const s of [-1, 1]) lots.delete(id(x + s * dr, r + s * dx))
      built++
    }
  }
}
