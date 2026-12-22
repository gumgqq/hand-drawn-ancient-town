import { validTown } from './archive.js'
import { isPier, canBuild, pigments } from './blocks.js'
import { cityName, configure, land } from './land.js'
import { cleanName, mapSize } from './mapIdentity.js'
import { footprint, terrainLot, book } from './world.js'
import { isLook } from './looks.js'
import { styles } from './neighbourhoods.js'
import { seasons, skies } from './climate.js'
import { festivalSetting } from './festivalCalendar.js'
import { tales } from './tales.js'

const format = 'bianhe-town'
const version = 1
export const fileLimit = 1024 * 1024
const keys = [
  'land',
  'plots',
  'savedAt',
  'mode',
  'climate',
  'auto',
  'dayPhase',
  'festival',
  'flowerDay',
  'events',
  'encounters',
]
const landKeys = [
  'kind',
  'seed',
  'size',
  'citySeed',
  'style',
  'hydro',
  'wild',
  'city',
  'name',
  'geography',
  'survey',
  'estuary',
  'terrain',
  'ridgeBase',
]
const plotKeys = ['x', 'r', 't', 'landmark', 'plaza', 'wings', 'shade', 'look', 'level']
const skyKeys = ['season', 'weather', 'mode']
const record = (value, allowed) =>
  !!value &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.keys(value).every((k) => allowed.includes(k))
const subset = (values, items) =>
  Array.isArray(values) && values.length <= items.length && values.every((k) => items.includes(k))

// Files have their own versioned contract. Local pre-versioned saves still
// use the more permissive migration path in archive.js.
function check(data) {
  if (!record(data, keys) || !record(data.land, landKeys) || !validTown(data)) return false
  const s = data.land
  if (
    s.size !== mapSize ||
    !Number.isSafeInteger(s.seed) ||
    (s.citySeed !== undefined && !Number.isSafeInteger(s.citySeed)) ||
    (s.wild !== undefined && typeof s.wild !== 'boolean') ||
    (s.name !== undefined && (typeof s.name !== 'string' || s.name !== cleanName(s.name))) ||
    ![undefined, 'river', 'inland'].includes(s.hydro) ||
    (s.style != null && (typeof s.style !== 'string' || !Object.hasOwn(styles, s.style))) ||
    !Number.isSafeInteger(data.savedAt) ||
    data.savedAt < 0 ||
    ![0, 1, 2].includes(data.mode) ||
    !record(data.auto, skyKeys) ||
    !skyKeys.every((k) => typeof data.auto[k] === 'boolean') ||
    !record(data.climate, ['season', 'weather']) ||
    !Object.keys(seasons).includes(data.climate.season) ||
    !Object.keys(skies).includes(data.climate.weather) ||
    data.festival !== festivalSetting(data.festival) ||
    !Number.isFinite(data.dayPhase) ||
    data.dayPhase < 0 ||
    data.dayPhase >= 1 ||
    !Number.isFinite(data.flowerDay) ||
    data.flowerDay < 0 ||
    data.flowerDay >= 365 ||
    !subset(
      data.events,
      book.map(([id]) => id),
    ) ||
    !subset(
      data.encounters,
      tales.map((t) => t.id),
    )
  )
    return false

  // Check against the same shoreline and foundations used by the editor.
  // Restore the current coordinate system even if an imported lot is invalid.
  const current = land
  try {
    configure(s)
    for (const key of Object.keys(s.terrain ?? {})) {
      if (!terrainLot(...key.split(',').map(Number))) return false
    }
    for (const p of data.plots) {
      if (
        !record(p, plotKeys) ||
        (p.shade !== undefined && (typeof p.shade !== 'string' || !Object.hasOwn(pigments, p.shade))) ||
        (p.look !== undefined && !isLook(p.look, p.t)) ||
        (p.level !== undefined && !Number.isInteger(p.level))
      )
        return false
      for (const [x, r] of footprint(p)) {
        if (!canBuild(x, r)) return false
        if (isPier(x, r) ? !['pier', 'fishing'].includes(p.t) : p.t === 'pier') return false
      }
    }
    return true
  } finally {
    configure(current)
  }
}

export function readTownFile(text) {
  if (typeof text !== 'string' || text.length > fileLimit) throw Error('小城文件过大')
  let file
  try {
    file = JSON.parse(text)
  } catch {}
  if (file?.format !== format || file.version !== version) throw Error('请选择「手绘古代小城」导出的文件')
  if (!check(file.town)) throw Error('城图或地块资料不完整，原城已保留')
  return file.town
}

export function writeTownFile(data) {
  const text = JSON.stringify({ format, version, town: data })
  readTownFile(text)
  return text
}

export async function exportTown(data) {
  const text = writeTownFile(data)
  const filename = '手绘古代小城-' + cityName(data.land).replace(/[\\/:*?"<>|]/g, '-') + '.json'
  const native = window.webkit?.messageHandlers?.exportTown
  if (native) return native.postMessage({ filename, text })
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
  return true
}
