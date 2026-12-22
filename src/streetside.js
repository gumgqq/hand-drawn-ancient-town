import { bounds, grade, hash, land, SNOW, CAPITAL, MARSH } from './land.js'
import { directions, roadLink } from './roads.js'
import { streetside } from './shops.js'

const key = (x, r) => x + ',' + r
// Roads on row ±2 are public streets without saved lane plots. On a
// crossroads, prefer a frontage towards the centre of the settlement.
export function streetAngle(m, x, r) {
  const side = r > 0 ? -1 : 1
  if (Math.abs(r) === 3 || Math.abs(r) === 1)
    return Math.abs(r) === 3 ? (r > 0 ? Math.PI : 0) : r > 0 ? 0 : Math.PI
  const lane = (u, v) => m[key(u, v)]?.t === 'lane' && roadLink(x, r, u, v)
  if (lane(x, r + side)) return side > 0 ? 0 : Math.PI
  const toward = x > 0 ? -1 : 1
  for (const dx of [toward, -toward]) if (lane(x + dx, r)) return (dx * Math.PI) / 2
  if (lane(x, r - side)) return side > 0 ? Math.PI : 0
}

const neighbours = {
  noodles: ['fruit', 'bun', 'tea', 'inn', 'wine', 'stage'],
  parasol: ['silk', 'dye', 'florist', 'tea', 'garden'],
  incense: ['temple', 'shrine', 'tower', 'garden', 'court'],
  bookshop: ['academy', 'library', 'courtHall', 'paperMill'],
  qinHouse: ['garden', 'pavilion', 'academy', 'library', 'gallery'],
  chess: ['tea', 'pavilion', 'garden', 'library', 'academy'],
  smith: ['dock', 'post', 'shipyard', 'kiln', 'gate'],
  joiner: ['dock', 'shipyard', 'post', 'mill', 'granary'],
  paperMill: ['bamboo', 'dye', 'academy', 'library'],
  well: ['home', 'court', 'inn', 'lodge'],
  oilPress: ['windmill', 'granary', 'rice', 'hedge', 'mill'],
  silkworm: ['silk', 'dye', 'rice', 'home'],
}
const groups = {
  garden: ['bookshop', 'qinHouse', 'chess', 'incense'],
  market: ['noodles', 'parasol', 'incense', 'bookshop'],
  wharf: ['joiner', 'paperMill', 'smith', 'noodles'],
  hamlet: ['well', 'oilPress', 'silkworm', 'joiner'],
  capital: ['chess', 'qinHouse', 'incense', 'parasol'],
}
const specialities = {
  linan: ['parasol', 'silkworm', 'qinHouse', 'incense'],
  changan: ['incense', 'chess', 'smith', 'joiner'],
  nanjing: ['bookshop', 'paperMill', 'silkworm', 'parasol'],
  kaifeng: ['noodles', 'bookshop', 'chess', 'oilPress'],
  shuntian: ['qinHouse', 'chess', 'joiner', 'noodles'],
}

// Populate only newly generated maps. Reuse single, unassigned frontages
// instead of eating into empty gardens, reserved sites or continuous houses.
export function furnishStreets(m, seed, style) {
  if (bounds.r <= 16) return m
  const preferred =
    specialities[land.city] ??
    groups[style] ??
    (land.kind === CAPITAL
      ? groups.capital
      : land.kind === 3
        ? groups.hamlet
        : land.kind === MARSH
          ? groups.wharf
          : groups.market)
  const candidates = []
  for (const p of Object.values(m)) {
    const { x, r, t } = p
    if (
      p.landmark ||
      p.level ||
      p.shade ||
      p.look != null ||
      !['home', 'tea', 'wine', 'silk', 'court'].includes(t)
    )
      continue
    if (Math.max(Math.abs(x), Math.abs(r)) < 6 || streetAngle(m, x, r) == null) continue
    const near = new Set()
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        if (Math.abs(i) + Math.abs(j) > 2 || (!i && !j)) continue
        const other = m[key(x + i, r + j)]
        if (other) near.add(other.t)
      }
    if (near.has('palace') || directions.some(([a, d]) => m[key(x + a, r + d)]?.t === t)) continue
    candidates.push({ x, r, near, edge: Math.max(Math.abs(x), Math.abs(r)) > 14 })
  }
  const keys = Object.keys(streetside)
  const sorted = keys
    .filter((t) => !preferred.includes(t))
    .sort((a, b) => hash(seed + keys.indexOf(a), 57) - hash(seed + keys.indexOf(b), 57))
  const limit = Math.min(land.city ? 26 : 18, Math.ceil(candidates.length * 0.4))
  let built = 0
  for (const t of [...preferred, ...sorted, ...preferred, ...sorted, ...preferred]) {
    if (built >= limit) break
    if (t === 'silkworm' && land.kind === SNOW) continue
    let best = -1,
      high = -Infinity
    for (const [i, p] of candidates.entries()) {
      const { x, r, near, edge } = p
      if (t === 'silkworm' && grade(x, r) > 0.7) continue
      const country = groups.hamlet.includes(t)
      const score =
        hash(x + seed + keys.indexOf(t) * 23, r + 73 * built) +
        (edge === country ? 0.66 : 0) +
        neighbours[t].filter((u) => near.has(u)).length * 1.45
      if (score > high) {
        high = score
        best = i
      }
    }
    if (best === -1) continue
    const { x, r } = candidates[best]
    m[key(x, r)] = { x, r, t }
    built++
    for (let i = candidates.length - 1; i >= 0; i--) {
      const q = candidates[i]
      if (Math.abs(q.x - x) + Math.abs(q.r - r) <= 1) candidates.splice(i, 1)
    }
  }
  return m
}
