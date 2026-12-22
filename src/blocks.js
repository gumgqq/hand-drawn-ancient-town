import { roadLink } from './roads.js'
import { isBotanical, isLook, form } from './looks.js'
import { id, valid, occupant, zAt, types } from './world.js'
import { peak, vernacular, grade, isPier, hasRiver } from './land.js'
// Roof pigments only affect dwellings and water lots. Bare lots use local materials.
export const pigments = {
  vermilion: ['朱砂', '#cf5944'],
  jade: ['青瓷', '#459d89'],
  ochre: ['秋黄', '#e1a24a'],
  ink: ['黛蓝', '#526b93'],
}
export { isPier }
export const pierDepth = 0.625
export const canBuild = (x, r) => (valid(x, r) && !peak(x, r)) || isPier(x, r)
export const modular = (t) => ['home', 'silk', 'tea', 'court', 'wine', 'dock', 'pier'].includes(t)
export const height = (p) => p.level ?? (p.t === 'pier' ? 0 : p.t === 'wine' ? 2 : 1)
export const centerZ = (x, r) => zAt(x, hasRiver() && Math.abs(r) === 1 ? r * 1.204 : r)

// Partition an arbitrary connected footprint into rectangular roof bays.
// All sides are cardinal. A hole stays open and a corner never joins two lots.
function rectangles(plots) {
  const left = new Map(plots.map((p) => [id(p.x, p.r), p])),
    bays = []
  for (const p of plots) {
    if (!left.has(id(p.x, p.r))) continue
    const match = (x, r) => {
      const q = left.get(id(x, r))
      return q && height(q) === height(p)
    }
    let w = 1,
      d = 1
    while (w < 5 && match(p.x + w, p.r)) w++
    while (d < 4 && Array.from({ length: w }, (_, i) => match(p.x + i, p.r + d)).every(Boolean)) d++
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) left.delete(id(p.x + i, p.r + j))
    bays.push({ x: p.x + (w - 1) / 2, r: p.r + (d - 1) / 2, w, d, n: height(p) })
  }
  return bays
}
// Pick the longest paved frontage of each bay. The rendered door faces that street.
function shopFront(m, { x, r, w, d }) {
  const scores = [0, 0, 0, 0]
  const paved = (u, v) =>
    m[id(u, v)]?.t === 'lane' && roadLink(x - (w - 1) / 2, r - (d - 1) / 2, u, v) ? 1 : 0
  for (let i = 0; i < w; i++) {
    const u = x - (w - 1) / 2 + i
    scores[0] += paved(u, r + (d + 1) / 2)
    scores[2] += paved(u, r - (d + 1) / 2)
  }
  for (let i = 0; i < d; i++) {
    const v = r - (d - 1) / 2 + i
    scores[1] += paved(x + (w + 1) / 2, v)
    scores[3] += paved(x - (w + 1) / 2, v)
  }
  const max = Math.max(...scores)
  return max ? scores.indexOf(max) : undefined
}
export function plan(m) {
  const lookup = new Map()
  for (let p of Object.values(m)) {
    const k = id(p.x, p.r)
    if (lookup.has(k) || !modular(p.t)) continue
    // A shared sill cannot span a change of grade. Neighbours on the next terrace form their own row.
    const group = { cells: [], base: grade(p.x, p.r), key: k, t: p.t, shade: p.shade },
      queue = [p]
    while (queue.length) {
      const q = queue.pop()
      if (!q || q.t !== p.t || q.shade !== p.shade || grade(q.x, q.r) !== group.base) continue
      const key = id(q.x, q.r)
      if (lookup.has(key)) continue
      group.cells.push(q)
      lookup.set(key, group)
      for (let [dx, dr] of [
        [0, -1],
        [-1, 0],
        [1, 0],
        [0, 1],
      ])
        queue.push(m[id(q.x + dx, q.r + dr)])
    }
    const cells = group.cells.sort((a, b) => a.r - b.r || a.x - b.x)
    group.key = id(cells[0].x, cells[0].r)
    group.count = cells.reduce((n, q) => n + height(q), 0)
    group.row = cells.some((q) => Math.abs(q.r) === 3)
    group.high = Math.max(...cells.map(height))
    group.bays = rectangles(cells)
    if (p.t === 'home')
      for (const bay of group.bays) {
        bay.front = shopFront(m, bay)
      }
    group.shop = group.bays.some((bay) => bay.front != null)
    group.active = group.shop || cells.length > 1 || p.t === 'pier' || cells.some((q) => q.level != null)
    group.style = vernacular(cells[0])
    group.look = form(cells.find((p) => isLook(p.look)) ?? cells[0])
    group.name = nameOf(group)
    // A built pier supplies its own deck. Leave the bridge approaches clear
    // and invalidate the whole warehouse row when any of its berths changes.
    if (p.t === 'dock')
      group.landings = cells.filter(({ x, r }) => {
        const bank = Math.sign(r)
        return Math.abs(r) === 3 && isPier(x, bank) && !m[id(x, bank)]
      })
    group.stamp =
      group.look +
      '/' +
      (group.shade || '') +
      (group.shop ? group.bays.map((bay) => bay.front ?? '-').join('') : '') +
      cells.map((q) => [q.x, q.r, height(q)].join('/')).join(':')
    if (group.landings) group.stamp += '|quay:' + group.landings.map(({ x, r }) => id(x, r)).join(';')
  }
  return lookup
}
function nameOf(g) {
  const n = g.cells.length,
    h = g.high
  if (g.t === 'pier') return ['木埠', '水上人家', '水驿', '望江楼', '引航灯塔'][h]
  if (g.t === 'dock') return n > 1 ? '漕运大仓' : '货栈'
  if (g.t !== 'home') return (n > 1 ? '连排' : '') + types[g.t][0]
  if (hasRiver() && g.row && h === 4) return '引航灯塔'
  if (n === 1 && h >= 3) return '望楼'
  if (g.count >= 16 || (n >= 10 && h >= 2)) return '大宅第'
  if (g.count >= 6 && h >= 2 && g.row) return hasRiver() ? '临河客栈' : '街市客栈'
  if (g.shop) return h > 1 ? '临街酒肆' : n > 1 ? '连排商铺' : '街铺'
  if (g.style === 'farm' && n >= 3) return '田庄'
  if (n >= 4) return '合院'
  if (n > 1) return '连屋'
  return h > 1 ? '重楼' : '民居'
}

export function range(start, end) {
  if (!start || !end) return []
  const result = []
  for (let r = Math.min(start.r, end.r); r <= Math.max(start.r, end.r); r++)
    for (let x = Math.min(start.x, end.x); x <= Math.max(start.x, end.x); x++)
      if (canBuild(x, r)) result.push({ x, r })
  return result
}
export function fill(m, list, tool, edit, look = null) {
  if (list.length === 1) return edit(m, list[0], tool, look)
  const empty = list.some((p) => !occupant(m, p.x, p.r))
  // Share one private working copy for the stroke. The original map stays
  // unchanged for occupancy checks, undo and a stroke that changes nothing.
  let next = { ...m },
    lastError,
    changed = 0
  for (let { x, r } of list) {
    const old = occupant(m, x, r)
    if (tool === 'lane' && old && old.t !== 'lane') continue
    if (tool !== 'erase' && tool !== 'lane' && old) {
      if (empty || !(tool === 'trees' ? isBotanical(old.t) : modular(old.t))) continue
    }
    if (tool === 'erase' && old && !occupant(next, x, r)) continue
    const result = edit(next, { x, r }, tool, look, next)
    if (result.next) {
      next = result.next
      changed++
    } else lastError = result.error
  }
  return !changed ? { error: lastError || '请选可营建的地块' } : { next, changed }
}

// A breadth-first walk gives the shortest connected line of buildable plots.
// Continuing straight first keeps open stretches free of unnecessary bends.
export function traceRoad(m, start, end) {
  if (!start || !end || (hasRiver() && Math.sign(start.r) !== Math.sign(end.r))) return []
  const legal = (x, r) => valid(x, r) && !peak(x, r) && (!occupant(m, x, r) || m[id(x, r)]?.t === 'lane')
  if (!legal(start.x, start.r) || !legal(end.x, end.r)) return []
  const queue = [{ x: start.x, r: start.r }],
    seen = new Set([id(start.x, start.r)])
  const horizontal = Math.abs(end.x - start.x) >= Math.abs(end.r - start.r)
  const dx = Math.sign(end.x - start.x) || 1,
    dr = Math.sign(end.r - start.r) || 1
  const dirs = horizontal
    ? [
        [dx, 0],
        [0, dr],
        [-dx, 0],
        [0, -dr],
      ]
    : [
        [0, dr],
        [dx, 0],
        [0, -dr],
        [-dx, 0],
      ]
  for (const p of queue) {
    if (p.x === end.x && p.r === end.r) {
      const result = []
      for (let q = p; q; q = q.prev) result.push({ x: q.x, r: q.r })
      return result.reverse()
    }
    for (const dir of p.dir ? [p.dir, ...dirs] : dirs) {
      const x = p.x + dir[0],
        r = p.r + dir[1],
        k = id(x, r)
      if (seen.has(k) || !legal(x, r) || !roadLink(p.x, p.r, x, r)) continue
      seen.add(k)
      queue.push({ x, r, prev: p, dir })
    }
  }
  return []
}
