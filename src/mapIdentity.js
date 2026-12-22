// Indices 0–2 decode 17, 25 and 33 tile saves. Keep every existing
// coordinate (including the river at row zero) when opening an old town.
export const mapSize = 3
export const originLand = () => ({ kind: 0, seed: 0, size: mapSize })

export function cleanName(value) {
  if (typeof value !== 'string') return ''
  return Array.from(value.replace(/[\u0000-\u001f\u007f-\u009f\u200b\u202a-\u202e\u2066-\u2069]/g, '').trim())
    .slice(0, 32)
    .join('')
    .trim()
}
export function liveMap(spec, name = spec.name) {
  const current = { ...spec, size: mapSize }
  const label = cleanName(name)
  if (label) current.name = label
  else delete current.name
  return current
}
