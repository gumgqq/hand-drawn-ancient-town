import { validRelief, capitalRelief } from './geography.js'
import { capitals, slot, validCapital, validSitePlan } from './capitals.js'
import { biomes, sizes, dimensions, inBounds } from './land.js'
import { id, types, footprint } from './world.js'
import { cleanName } from './mapIdentity.js'

export const saveKey = 'bianhe.town.1'
const liveSlots = [...biomes.keys(), ...Object.keys(capitals).map((city) => slot({ city }))]
const archiveKey = saveKey + '.history'
export const historyLimit = 24

// Keep one live slot per landscape, including files written before the archive.
// Dates, auto weather and discoveries are not edits to the town's layout.
export function validTown(data) {
  const spec = data?.land
  if (!Number.isInteger(spec?.kind) || !biomes[spec.kind] || !Number.isInteger(spec.seed)) return false
  if (spec.size !== undefined && (!Number.isInteger(spec.size) || !sizes[spec.size])) return false
  if (!validCapital(spec)) return false
  const found = new Set()
  const grid = dimensions(spec.size)
  if (!validRelief(spec, grid) || !Array.isArray(data.plots)) return false
  const keys = new Set()
  for (const p of data.plots) {
    if (!Number.isInteger(p?.x) || !Number.isInteger(p.r) || !inBounds(p.x, p.r, grid)) return false
    if (typeof p.t !== 'string' || p.t === 'auto' || !Object.hasOwn(types, p.t)) return false
    if (p.level != null && (!Number.isInteger(p.level) || p.level < (p.t === 'pier' ? 0 : 1) || p.level > 4))
      return false
    if (p.landmark !== undefined) {
      const allowed = capitals[spec.city]?.sites
      if (
        !allowed ||
        typeof p.landmark !== 'string' ||
        !Object.hasOwn(allowed, p.landmark) ||
        allowed[p.landmark][1] !== p.t ||
        found.has(p.landmark)
      )
        return false
      found.add(p.landmark)
    }
    if (!validSitePlan(p)) return false
    for (const [i, j] of p.landmark || p.t === 'palace' ? footprint(p) : [[p.x, p.r]]) {
      const cell = id(i, j)
      const mark =
        spec.terrain?.[cell] ?? (spec.geography && capitalRelief(spec.city, i, j, spec.estuary, spec.survey))
      if (mark < 0) return false
      if (keys.has(cell) || !inBounds(i, j, grid)) return false
      keys.add(cell)
    }
  }
  return true
}
function parseSlot(raw, kind) {
  try {
    const data = JSON.parse(raw)
    return validTown(data) && slot(data.land) === kind ? data : null
  } catch {
    return null
  }
}
export function readSlot(storage, kind) {
  try {
    return parseSlot(storage.getItem(saveKey + '.' + kind), kind)
  } catch {
    return null
  }
}
function readArchive(storage) {
  try {
    const saved = JSON.parse(storage.getItem(archiveKey))
    if (Array.isArray(saved)) return saved.filter(validTown)
  } catch {}
  return []
}

// Keep the original bytes before a recovered layout can be auto-saved.
// If the backup cannot be made, live slots and history remain readable.
export function readCurrent(storage) {
  const raw = storage.getItem(saveKey)
  let main
  try {
    main = JSON.parse(raw)
    // Saves from before landscape selection have no land field.
    if (Array.isArray(main?.plots) && main.land === undefined) main.land = { kind: 0, seed: 0 }
    if (validTown(main)) return { data: main, writable: true }
  } catch {}
  const slots = liveSlots.map((kind) => readSlot(storage, kind)).filter(Boolean)
  const newest = (list) => list.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))[0]
  const data =
    slots.find((s) => slot(s.land) === slot(main?.land)) ?? newest(slots) ?? newest(readArchive(storage))
  let writable = true
  if (raw !== null) {
    try {
      storage.setItem(saveKey + '.damaged.' + Date.now(), raw)
    } catch {
      writable = false
    }
  }
  return { data, writable, recovered: !!data, damaged: raw !== null }
}

function layoutKey({ land, plots }) {
  return JSON.stringify([land, plots])
}
// Different tabs can branch from an identical map. A branch gets its own
// card even when its layout also appears in a landscape's live slot.
function cardKey(data) {
  return data.branch == null ? layoutKey(data) : 'branch:' + data.branch
}
export function worthKeeping(data) {
  return !!(data?.plots.length || cleanName(data?.land.name) || Object.keys(data?.land.terrain ?? {}).length)
}
export function archiveNote(data) {
  return worthKeeping(data)
    ? '旧城可在「设置」的「营造历史」中查看。'
    : '未题名且未改地形的空图不会收入旧册。'
}
export function remember(storage, prior, next, branch) {
  if (!validTown(prior) || (!branch && !worthKeeping(prior))) return
  const id = layoutKey(prior)
  if (!branch && id === layoutKey(next)) return
  // One entry per diverging editor. Later strokes update its own copy only.
  const history = readArchive(storage).filter((data) =>
    branch ? data.branch !== branch : data.branch || layoutKey(data) !== id,
  )
  history.unshift(branch ? { ...prior, branch } : prior)
  storage.setItem(archiveKey, JSON.stringify(history.slice(0, historyLimit)))
}

export function savedTowns(storage, current, activeBranch, liveCards) {
  const list = [current]
  const seen = new Set([layoutKey(current)])
  if (activeBranch) seen.add('branch:' + activeBranch)
  if (!storage) return list
  const saved = liveSlots
    .map((kind) => (kind === slot(current.land) ? null : readSlot(storage, kind)))
    .filter(Boolean)
  // A newer archive copy can represent the same layout as a live slot.
  const live = new Set(saved.map(cardKey))
  saved.push(...readArchive(storage))
  saved.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))
  for (const entry of saved) {
    const key = cardKey(entry)
    if (!seen.has(key)) {
      seen.add(key)
      if (live.has(key)) liveCards?.add(entry)
      list.push(entry)
    }
  }
  return list
}

export function deleteTowns(storage, current, selected) {
  const wanted = new Map(selected.map((entry) => [cardKey(entry), entry]))
  wanted.delete(layoutKey(current))
  if (!wanted.size) return 0
  const changed = Error('营造历史已更新，请重新打开旧册再选择。')
  const slots = new Map()
  const removed = []
  try {
    // Retain the original bytes until the final write succeeds. Read only
    // the known landscape keys, never migration, recovery or import backups.
    const main = storage.getItem(saveKey)
    if (main != null && layoutKey(JSON.parse(main)) !== layoutKey(current)) throw changed
    const original = storage.getItem(archiveKey)
    const history = original == null ? [] : JSON.parse(original)
    if (!Array.isArray(history)) throw changed

    // Match the same newest representative as savedTowns (live slots win
    // ties). Remove its older duplicates too, or the card would resurface.
    const latest = new Map()
    function matches(data) {
      const key = cardKey(data)
      if (!wanted.has(key)) return false
      const previous = latest.get(key)
      if (!previous || (data.savedAt || 0) > (previous.savedAt || 0)) latest.set(key, data)
      return true
    }
    for (const kind of new Set([...wanted.values()].map((entry) => slot(entry.land)))) {
      if (kind === slot(current.land)) continue
      const key = saveKey + '.' + kind
      const raw = storage.getItem(key)
      const data = parseSlot(raw, kind)
      if (data && matches(data)) slots.set(key, raw)
    }
    const kept = history.filter((entry) => !validTown(entry) || !matches(entry))
    for (const [key, entry] of wanted) {
      if (JSON.stringify(latest.get(key)) !== JSON.stringify(entry)) throw changed
    }

    if (storage.getItem(saveKey) !== main) throw changed
    for (const [key, raw] of slots) {
      if (storage.getItem(key) !== raw) throw changed
      storage.removeItem(key)
      removed.push(key)
    }
    if (kept.length !== history.length) {
      if (storage.getItem(archiveKey) !== original) throw changed
      storage.setItem(archiveKey, JSON.stringify(kept))
    }
    return wanted.size
  } catch (error) {
    // Storage writes are atomic per key only. The archive is written last
    // so rollback only ever needs to put back a removed live slot.
    let failed = false
    for (const key of removed) {
      try {
        if (storage.getItem(key) === null) storage.setItem(key, slots.get(key))
      } catch {
        failed = true
      }
    }
    if (failed) throw Error('部分进度未能恢复，请重新打开营造历史核对。')
    if (error === changed) throw changed
    throw Error('未能删除，请检查本机存储权限和可用空间。')
  }
}
