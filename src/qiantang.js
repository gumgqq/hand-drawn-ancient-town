// A common world-space survey for the editable cells, the brushed banks
// and the sailing channel. Positive z is south, rows start at West Lake.
export function lakeMargin(x, count) {
  const radius = Math.min(16, Math.floor(count / 2))
  const u = Math.max(0, Math.min(1, (-x - 1.8) / (radius - 1.8)))
  const v = count > 33 ? Math.max(0, Math.min(1, (-x - 16) / 8)) : 0
  return radius * 0.31 * u * u * (3 - 2 * u) * (1 - v * v * (3 - 2 * v))
}

export function banks(x) {
  const u = Math.max(0, Math.min(1, (x + 6) / 31))
  const north =
    13.6 -
    3.32 * Math.tanh((x - 9) / 5.9) +
    0.051 * Math.min(0, x + 0.7) ** 2 +
    0.011 * Math.max(0, x - 18) ** 2 +
    0.16 * Math.sin(0.74 * x)
  return [north, north + 4.55 + 5.85 * u * u * (3 - 2 * u) + 0.52 * Math.cos(x * 0.63)]
}

export const rippleAt = (x) => 0.045 * Math.sin(x * 3.1) + 0.027 * Math.sin(x * 7.31)

export function onShoal(x, r) {
  const [a, c] = banks(x),
    z = r + lakeMargin(x, 50),
    ripple = rippleAt(x)
  return z < a + ripple || z > c - ripple
}

// Reserve every cell touched by the water or the raised stone lip.
// A centre-only test lets the outer corners of roads and houses overhang
// the bend, particularly where the lake margin shifts the plot grid.
const spans = new Map()
export function inEstuary(x, r) {
  if (x < -16 || x > 25 || r < 9) return false
  if (!spans.has(x)) {
    let lo = Infinity,
      hi = -Infinity
    for (let j = -4; j <= 4; j++) {
      const u = x + j / 8,
        z = lakeMargin(u, 50),
        [a, b] = banks(u)
      lo = Math.min(lo, a - z)
      hi = Math.max(hi, b - z)
    }
    spans.set(x, [Math.ceil(lo - 0.71), Math.floor(hi + 0.71)])
  }
  const [north, south] = spans.get(x)
  return r >= north && r <= south
}

// Use the grid contour for a reshaped bank or a new island. Hand-dug
// ponds elsewhere in town don't affect the tidal reach or the fleet.
export function openEstuary(spec) {
  if (!spec.estuary || !spec.geography || spec.size !== 3) return false
  for (const [key, mark] of Object.entries(spec.terrain ?? {})) {
    const [x, r] = key.split(',').map(Number)
    if (inEstuary(x, r)) {
      if (mark !== -1) return false
    } else if (mark === -1) {
      for (let i = x - 1; i <= x + 1; i++)
        for (let j = r - 1; j <= r + 1; j++) if (inEstuary(i, j)) return false
    }
  }
  return true
}

export function fairway(x, lane) {
  const [a, b] = banks(x)
  return (a + b) * 0.5 + lane * (b - a) * 0.16
}
