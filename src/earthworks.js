import { land, grade, peak, peakHeight, ridgeStep, isPool, terrainMark, naturalMark } from './land.js'
import { onShoal, openEstuary } from './qiantang.js'
import { terrainLot, occupant, id, footprint, town } from './world.js'

export const brushes = {
  raise: '抬高',
  lower: '降低',
  level: '平整',
  ridge: '叠山',
  lake: '挖湖',
  restore: '还原',
}
export const terrainSteps = 2 // two eighths per stroke
// A dismantled monument still has a reserved site for its reconstruction.
export function foundations() {
  const reserved = new Set()
  if (land.city)
    for (const p of Object.values(town())) {
      if (p.landmark) for (const [x, r] of footprint(p)) reserved.add(id(x, r))
    }
  return reserved
}
export function surfaceText(x, r) {
  if (land.city === 'linan' && isPool(x, r) && naturalMark(x,r) === -1)
    return openEstuary(land) && onShoal(x,r) ? '钱塘江岸' : '钱塘江'
  if (isPool(x, r)) return '水面'
  if (peak(x, r)) return '山峰'
  return grade(x, r) ? '台地 · 高 ' + Number(grade(x, r).toFixed(2)) : '平地'
}
function mark(x, r, brush) {
  if (brush === 'restore') return undefined
  if (brush === 'lake') return -1
  if (brush === 'level') return 0
  const n = terrainMark(x, r)
  if (peak(x, r)) {
    const up = brush !== 'lower'
    const height = peakHeight(x, r) / ridgeStep(x, r)
    const current = n <= -2 ? -n - 1 : up ? Math.floor(height) : Math.ceil(height)
    // Keep high natural peaks intact when they exceed the brush range.
    if (up && current >= 5) return n
    if (!up && current <= 1) return Math.round(grade(x, r) * 8)
    return -1 - Math.min(5, current + (up ? 1 : -1))
  }
  if (brush === 'ridge') return -3
  if (isPool(x, r)) return brush === 'raise' ? 0 : -1
  return Math.max(
    0,
    Math.min(48, Math.round(grade(x, r) * 8) + (brush === 'raise' ? terrainSteps : -terrainSteps)),
  )
}
// Interpolate between pointer samples and visit each lot at most once.
// A preview never changes the live terrain or touches a saved plot.
export function terrainStroke(m, reserved, brush, width = 1) {
  const cells = new Map()
  let last = null,
    blocked = 0
  function add(p) {
    if (!p) {
      last = null
      return
    }
    const from = last ?? p
    const steps = Math.max(1, Math.abs(from.x - p.x), Math.abs(from.r - p.r))
    const radius = (width - 1) / 2
    for (let i = 1; i <= steps; i++) {
      const a = Math.round(from.x + ((p.x - from.x) * i) / steps)
      const b = Math.round(from.r + ((p.r - from.r) * i) / steps)
      for (let x = a - radius; x <= a + radius; x++)
        for (let r = b - radius; r <= b + radius; r++) {
          if (!terrainLot(x, r)) continue
          const k = id(x, r)
          if (cells.has(k)) continue
          if (occupant(m, x, r) || reserved.has(k)) {
            blocked++
            continue
          }
          const value = mark(x, r, brush)
          if (value === land.terrain?.[k] || (brush !== 'restore' && value === terrainMark(x, r))) continue
          if (value === 0 && !grade(x, r) && !peak(x, r) && !isPool(x, r)) continue
          cells.set(k, { x, r, value })
        }
    }
    last = p
  }
  function finish() {
    if (!cells.size)
      return {
        error: blocked
          ? '避开房屋、道路、花木和古迹原址'
          : brush === 'restore'
            ? '此处已是原貌'
            : '请在可修改的地块落笔',
      }
    const terrain = { ...land.terrain }
    const ridgeBase = { ...land.ridgeBase }
    for (const [key, { x, r, value }] of cells) {
      // A peak is built on the current terrace. Remember its footing
      // until it is flattened, excavated, or restored.
      const floor = value <= -2 ? Math.round(grade(x, r) * 8) : 0
      if (floor) ridgeBase[key] = floor
      else delete ridgeBase[key]
      if (value == null) delete terrain[key]
      else terrain[key] = value
    }
    const spec = { ...land, terrain, ridgeBase }
    if (!Object.keys(ridgeBase).length) delete spec.ridgeBase
    if (!Object.keys(terrain).length) delete spec.terrain
    return { spec, count: cells.size }
  }
  return { add, cells, finish }
}
