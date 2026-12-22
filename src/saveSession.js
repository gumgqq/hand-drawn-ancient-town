import { remember, saveKey, validTown } from './archive.js'
import { slot } from './capitals.js'

// A moving clock, an encounter or a background save shouldn't turn an idle
// tab into an editor. Explicit time and weather choices do belong to a save.
function intent(data) {
  if (!data) return null
  const { land, plots, mode, climate, auto, festival, dayPhase, flowerDay } = data
  return JSON.stringify([
    land,
    plots,
    festival,
    auto,
    auto?.mode === false && [mode, Math.round(dayPhase * 1e8)],
    auto?.season === false && [climate?.season, Math.round(flowerDay * 1e8)],
    auto?.weather === false && climate?.weather,
  ])
}
function parse(raw) {
  try {
    const data = JSON.parse(raw)
    if (validTown(data)) return data
  } catch {}
  return null
}

export const backupKey = saveKey + '.beforeImport'

// Capture the exact bytes read on entry. Storage events are useful for UI,
// but can arrive *after* pagehide or be skipped by a suspended page.
export class SaveSession {
  constructor(storage) {
    this.storage = storage
    this.base = storage.getItem(saveKey)
    this.stale = false
    this.branch = null
  }
  changed(raw = this.storage.getItem(saveKey)) {
    if (raw === this.base) return false
    const other = parse(raw)
    if (other && intent(other) === intent(parse(this.base))) return false
    return true
  }
  write(data) {
    const { storage } = this
    const raw = storage.getItem(saveKey)
    const local = intent(data)
    if (raw !== this.base || this.stale) {
      if (this.stale || this.changed(raw)) {
        this.stale = true
        this.last ??= local
        if (local === this.last) return 'stale'
        // Switching landscapes must not replace the preceding city's copy.
        if (this.branchSlot !== slot(data.land)) {
          this.branchSlot = slot(data.land)
          this.branch = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)
        }
        remember(storage, data, null, this.branch)
        this.last = local
        return 'branch'
      }
      // Another tab only advanced the clock. Don't rewind that progress on
      // unload. If this tab really changed the town, retain both collections.
      if (local === this.last) return 'idle'
      const other = parse(raw)
      for (const key of ['events', 'encounters']) {
        if (Array.isArray(other?.[key])) data[key] = [...new Set([...(data[key] ?? []), ...other[key]])]
      }
    }
    const bytes = JSON.stringify(data)
    const key = saveKey + '.' + slot(data.land)
    const prior = storage.getItem(key)
    storage.setItem(key, bytes)
    try {
      storage.setItem(saveKey, bytes)
    } catch (error) {
      // A full disk must not leave the per-landscape and main slots split.
      if (prior == null) storage.removeItem(key)
      else storage.setItem(key, prior)
      throw error
    }
    this.last = local
    this.base = bytes
    return 'saved'
  }
  backup(data) {
    if (this.stale || this.changed()) throw Error('请先载入最新进度')
    if (!validTown(data)) throw Error('无法备份原城')
    this.storage.setItem(backupKey, JSON.stringify(data))
  }
  readBackup() {
    return parse(this.storage.getItem(backupKey))
  }
}
