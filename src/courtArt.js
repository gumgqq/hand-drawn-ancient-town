// The same fine-line motifs are painted once on the board's backing silk
// and at full resolution on each frame of the short illustrated prologue.
const ink = '#263d40'
const ivory = '#fff7da'
const paths = new Map()
function trace(ctx, d, pigment, edge = null, width = 0.8) {
  if (!paths.has(d)) paths.set(d, new Path2D(d))
  const p = paths.get(d)
  if (pigment) {
    ctx.fillStyle = pigment
    ctx.fill(p)
  }
  if (!edge) return
  ctx.lineWidth = width
  ctx.strokeStyle = edge
  ctx.stroke(p)
}

function wing(c, phase, far) {
  // Banked view. The two wrists fold behind the shoulder on the upstroke.
  const beat = Math.cos(phase)
  c.save()
  c.translate(-2, far ? -3 : -1)
  c.transform(
    far ? 0.83 : 1,
    0,
    (far ? 0.45 : -0.37) + 0.15 * beat,
    (far ? 0.4 : -0.26) + 0.68 * beat + 0.11 * Math.sin(phase),
    0,
    0,
  )
  const down = far ? '#ede8d4' : ivory
  trace(
    c,
    'M-7 1 C-11 -9 -17 -26 -12 -35 Q-6 -44 7 -48 C1 -43 3 -40 6 -37 C11 -30 14 -19 11 -15 Q14 -8 9 -3 Z',
    down,
    ink,
  )
  c.save()
  c.translate(-10, -34)
  c.rotate(0.18 * Math.sin(phase - 0.73))
  for (let i = 0; i < 10; i++) {
    c.save()
    c.translate(0.87 * i, i * 1.53)
    c.rotate(0.057 * i + 0.11)
    c.scale(1 - i * 0.033, 1)
    trace(
      c,
      'M0 -1 C7 -6 19 -10 34 -9 Q32 -5 18 -2 C8 1 3 4 0 -1',
      i < 7 ? '#202e34' : '#3b4946',
      '#172c33',
      0.58,
    )
    trace(c, 'M3 -1 Q17 -6 30 -8', null, '#8d9d906e', 0.64)
    c.restore()
  }
  c.restore()
  trace(
    c,
    'M-6 0 C-8 -9 -19 -29 -11 -36 Q-4 -42 5 -41 L-1 -36 L6 -36 L2 -32 L9 -33 L6 -29 L12 -28 L9 -25 L14 -24 L11 -20 L16 -19 L12 -16 L15 -13 L11 -11 Q13 -3 7 0',
    down,
    '#657777',
    0.66,
  )
  trace(
    c,
    'M-11 -33 Q-9 -25 8 -24 M-9 -28 Q-6 -21 10 -20 M-6 -21 Q0 -14 9 -16 M-4 -16 Q2 -10 10 -11 M-4 -12 Q3 -6 8 -7',
    null,
    '#98a498',
    0.73,
  )
  c.restore()
}

export function crane(c, x, y, scale, bank, phase, reverse = false) {
  c.save()
  c.translate(x, y)
  c.rotate(bank)
  c.scale(reverse ? -scale : scale, scale)
  c.lineCap = c.lineJoin = 'round'
  wing(c, phase - 0.11, true)
  trace(c, 'M13 0 Q28 1 51 6 l6 -1 m-6 1 l5 2 M14 3 Q31 5 48 10 l6 0 m-6 0 l5 2', null, ink, 1.52)
  trace(c, 'M10 -4 Q25 -3 34 5 Q25 4 24 6 Q19 5 11 8', ink)
  trace(c, 'M-16 0 Q-5 -9 9 -6 Q19 -4 29 1 L22 1 L27 5 L18 3 L21 6 Q-4 11 -16 0', ivory, ink, 0.92)
  trace(
    c,
    'M-17 -1 C-27 1 -37 -9 -45 -8 C-52 -8 -52 -3 -48 -2 Q-36 -2 -25 3 C-16 7 -13 5 -6 2',
    '#203135',
    ink,
  )
  trace(c, 'M-48 -6 C-39 -9 -30 2 -12 -3 L-6 -1 C-26 6 -35 -5 -48 -6', ivory)
  trace(c, 'M-49 -6 Q-46 -11 -40 -7 L-45 -5Z', '#cb3e28')
  trace(c, 'M-49 -5 L-65 -3 L-49 -2 Z', '#d6ab62', ink, 0.65)
  trace(c, 'M-46 -4 a1 1 0 1 0 1 -0.3', ivory)
  wing(c, phase, false)
  c.restore()
}

function cloud(c, x, y, scale, reverse) {
  c.save()
  c.translate(x, y)
  c.scale(reverse ? -scale : scale, scale)
  c.lineJoin = c.lineCap = 'round'
  const contour =
    'M-329 27 C-225 23 -178 24 -131 12 Q-147 -12 -105 -10 C-110 -36 -71 -31 -61 -20 C-51 -47 14 -43 10 -15 C20 -18 45 -20 47 -2 C73 -10 94 2 86 11 C115 17 155 10 220 11 Q155 21 108 20 Q56 18 16 28 C-69 42 -174 22 -329 27Z'
  trace(c, contour, '#fff1c316', '#ffefc478', 1.42)
  trace(
    c,
    'M-330 21 Q-196 17 -139 8 Q-147 -12 -112 -15 C-112 -39 -76 -36 -64 -28 C-43 -52 19 -49 17 -21 Q45 -25 54 -9 Q85 -13 95 6 Q133 4 162 6 M-130 13 Q-35 1 -23 8 C-3 19 30 18 41 7 C48 -3 34 -10 20 -5 C12 -1 22 6 29 1 M-105 -10 Q-78 -11 -92 1 C-105 8 -118 1 -111 -4 M-61 -20 C-63 -2 -25 0 -21 -13 C-19 -25 -48 -25 -45 -15 Q-42 -10 -35 -15 M48 -2 Q46 12 79 9 M-216 32 Q-78 38 -30 36 T107 25 M-151 41 Q-62 46 -8 39',
    null,
    '#ffebbc79',
    0.97,
  )
  c.restore()
}
export function cloudBanks(c, drift = 0) {
  cloud(c, 88 + drift, 106, 1.57, false)
  cloud(c, 326 + drift, 219, 1.19, false)
  cloud(c, 1425 + drift, 116, 1.43, true)
  cloud(c, 1556 + drift, 231, 1.16, true)
}

const flock = [
  [229, 116, 1.02, -0.31, 0.72, true],
  [118, 164, 0.74, -0.12, 2.65, true],
  [71, 52, 0.57, 0.19, 1.84, true],
  [990, 268, 0.81, 0.11, 3.58, false],
  [1081, 314, 0.57, 0.19, 1.94, false],
  [1143, 248, 0.51, 0.03, 0.34, false],
  [1450, 146, 1.16, 0.19, 0.15, false],
  [1530, 90, 0.82, -0.13, 2.71, false],
  [1524, 190, 0.61, 0.12, 4.02, false],
]
// On tall screens the title sits above the landscape. Bring one group
// of cranes and the cloud margins onto the otherwise empty upper silk.
function highClouds(c, t, height) {
  const y = 450 - height * 0.415
  cloud(c, 424 + 4 * t, y - 17, 1.21, false)
  cloud(c, 1190 + 4 * t, y + 28, 1.43, true)
  for (let i = 0; i < 3; i++) {
    const phase = 2.63 * t + i * 1.93
    crane(
      c,
      879 - 34 * t + i * 142,
      y + Math.sin(phase) * 4 - [0, 47, 4][i],
      [1.33, 0.91, 0.74][i],
      0.18 - i * 0.15,
      phase,
    )
  }
}
export function auspiciousCranes(c, t, height) {
  c.save()
  c.globalAlpha = Math.min(1, Math.max(0, (t - 0.34) * 1.35))
  if (height > 1060) highClouds(c, t, height)
  for (const [x, y, k, bank, offset, reverse] of flock) {
    if (height > 1060 && (x < 900 || x > 1200)) continue
    const phase = offset + t * (2.92 - k * 0.42)
    const dx = (reverse ? 1 : -1) * t * (23 + k * 12)
    crane(
      c,
      x + dx,
      y + Math.sin(phase) * 4 + bank * dx * 0.57,
      k,
      bank + 0.048 * Math.sin(phase),
      phase,
      reverse,
    )
  }
  c.restore()
}
