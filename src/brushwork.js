// One clock for laying the sill, lifting the posts and the short response
// to the player's stroke. Durations here are in construction seconds.
export const buildSeconds = (seconds) => seconds * 1.3
export const skySeconds = (automatic = false, reduced = false) => reduced ? 0.32 : automatic ? 6 : 1.65
export const marks = {
  timber: { color: 0xffedbe, degree: 0, length: 0.39, strength: 0.041, overtones: 0.34 },
  plant:  { color: 0xcce6b5, degree: 4, length: 0.33, strength: 0.029, overtones: 0.16 },
  stone:  { color: 0xe2ddc7, degree: 2, length: 0.22, strength: 0.035, overtones: 0.42 },
  water:  { color: 0xbce3dd, degree: 3, length: 0.47, strength: 0.032, overtones: 0.13 },
  earth:  { color: 0xf1d59c, degree: 0, length: 0.28, strength: 0.038, overtones: 0.18 },
  change: { color: 0xf8e5ba, degree: 1, length: 0.24, strength: 0.026, overtones: 0.22 },
  remove: { color: 0xe99375, degree: 3, length: 0.25, strength: 0.029, overtones: 0.12 },
}
export function strokeKind(tool, botanical = false) {
  if (tool === 'erase') return 'remove'
  if (tool === 'restyle') return 'change'
  if (['raise', 'lower', 'level', 'ridge', 'restore'].includes(tool)) return 'earth'
  if (tool === 'lake' || tool === 'pier' || tool === 'fishing') return 'water'
  if (tool === 'lane' || tool === 'wall' || tool === 'rock') return 'stone'
  if (botanical || tool === 'trees') return 'plant'
  return 'timber'
}

// The 11 local recordings fall into four pentatonic palettes. Use the
// recording actually playing, even while a new season is queued.
export const roots = {
  bridge: 50, city: 50, lights: 50, snow: 50, // D
  moon: 55, morning: 55, peaks: 55, rice: 55, // G
  palace: 58, rain: 58, // B flat
  river: 51, // E flat
}
const intervals = [0, 2, 4, 7, 9]
export function strokeCue(kind, track, sky = {}) {
  const mark = marks[kind]
  const quiet = 1 - 0.23 * (sky.night || 0) - 0.12 * (sky.dusk || 0)
    - 0.16 * (sky.rain || 0) - 0.24 * (sky.snow || 0)
  const register = kind === 'remove' || kind === 'earth' ? -12 : 0
  const pitch = (roots[track] ?? 50) + intervals[mark.degree] + register
  return {
    frequency: 440 * 2 ** ((pitch - 69) / 12),
    seconds: buildSeconds(mark.length),
    gain: mark.strength * quiet,
    overtones: mark.overtones * quiet,
    color: mark.color,
  }
}
