// A packed-earth rim slopes down to the wet bed. All its facets stay in
// the same crop span so they disappear together when a lot is occupied.
function bund(b, green) {
  for (const s of [-1, 1])
    for (const vertical of [false, true]) {
      const point = (u, d, y) => (vertical ? [d * s, y, u * d] : [u * d, y, d * s])
      const foot = [
        [0.435, 0.033, '#786538'],
        [0.458, 0.066, '#937741'],
        [0.481, 0.067, green ? '#919a53' : '#bd9c53'],
        [0.494, 0.031, '#8f6e43'],
      ]
      for (let k = 1; k < foot.length; k++) {
        const [d, h] = foot[k - 1],
          [r, y, color] = foot[k]
        b.quad(point(-1, d, h), point(1, d, h), point(1, r, y), point(-1, r, y), color)
      }
      for (let i = 0; i < 3; i++) {
        const u = (i - 1) * 0.59 + s * 0.093
        b.tri(point(u - 0.068, 0.461, 0.066), point(u, 0.47, 0.078), point(u + 0.12, 0.474, 0.066), '#8b914a')
      }
    }
}

// Tufts share a waterlogged bed. Each blade folds towards its tip,
// while the ripe panicles arch over the drainage furrow.
export function paddy(b, look = 0, rows = 6, plants = 8) {
  const green = look === 1,
    rack = look === 2
  bund(b, green)
  b.box(0, 0.021, 0, 0.89, 0.013, 0.89, green ? '#739c85' : '#a49052', false)
  for (let i = 0; i < rows; i++) {
    const x = 0.825 * ((i + 0.5) / rows - 0.5)
    if (!green) b.box(x, 0.033, 0, 0.619 / rows, 0.023, 0.825, '#cb9e39', false)
    for (let j = 0; j < plants; j++) {
      const v = ((j + 0.32 + 0.37 * b.rand()) / plants - 0.5) * 0.813
      const u = x + 0.022 * (b.rand() - 0.5) + 0.014 * Math.sin(7 * v + i)
      if (rack && Math.abs(v) < 0.089) continue
      const height = (green ? 0.14 : 0.196) * (0.72 + 0.36 * b.rand())
      const foot = [u, 0.034, v]
      for (let k = 0; k < 7; k++) {
        const a = 2.4 * k + j * 1.7 + i
        const dx = Math.cos(a),
          dz = Math.sin(a)
        const reach = 0.041 + 0.048 * b.rand()
        const y = height * (0.59 + 0.41 * b.rand())
        const mid = [u + dx * reach * 0.52, y * 0.78 + 0.039, v + dz * reach * 0.52]
        const top = [u + dx * reach + 0.017, y + 0.016, v + dz * reach]
        const w = 0.016 + 0.016 * b.rand()
        const l = [mid[0] + dz * w, mid[1], mid[2] - dx * w]
        const color = green ? (k % 2 ? '#79a754' : '#afbf57') : k % 3 ? '#dfbd49' : '#8e9b43'
        b.tri(foot, mid, l, color, 0.84)
        b.tri(l, mid, top, color, 1.06)
      }
      if (!green) {
        const y = 0.034 + height
        b.tri(foot, [u + 0.027, y, v], [u + 0.013, y - 0.002, v], '#9c8635')
        const ear = (s, w) => [
          u + 0.019 + s * 0.053,
          y + 0.012 - s * s * 0.04 + w * 0.003,
          v + s * 0.025 + w * 0.019,
        ]
        for (let k = 0; k < 3; k++) {
          const t = k / 3,
            end = (k + 1) / 3
          b.quad(
            ear(t, -1),
            ear(t, 1),
            ear(end, 0.88),
            ear(end, -0.88),
            k === 2 ? '#efbf4f' : '#ffda70',
            1.1 - 0.1 * k,
          )
          b.tri(
            ear(t, -0.8),
            ear(end, 0),
            [u + 0.041 + t * 0.052, y - 0.017 - t * t * 0.04, v + t * 0.025 - 0.007],
            '#eab14a',
          )
        }
      }
    }
  }
  if (rack) {
    for (const s of [-1, 1]) {
      for (const k of [-1, 1])
        b.beam([s * 0.353, 0.04, k * 0.09], [s * 0.353, 0.42, 0], 0.017, '#805633', 0.012, 5)
    }
    b.beam([-0.41, 0.382, 0], [0.41, 0.382, 0], 0.017, '#896035', 0.017, 6)
    for (let k = -3; k <= 3; k++) {
      const x = k * 0.091
      for (let j = 0; j < 5; j++) {
        const y = 0.216 + b.rand() * 0.067
        b.beam(
          [x + 0.017 * (j - 2), y, 0.047 * Math.sin(j)],
          [x, 0.408, 0],
          0.024,
          j % 2 ? '#b78032' : '#e5b451',
          0.01,
          4,
        )
      }
      b.beam([x, 0.369, 0], [x, 0.384, 0], 0.042, '#80482b', 0.039, 7)
    }
  }
}
