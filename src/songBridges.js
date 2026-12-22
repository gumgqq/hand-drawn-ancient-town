// Both decks sample the exact same span as walkers, carts and the court.
// Keep the navigation channel clear on either side of the centre line.
import { lantern } from './craft.js'

const ivory = '#e5d6b5',
  bronze = '#7d754f',
  timber = '#95452e',
  dark = '#62412e'

// Cut the joint into the surface. It takes the same light as the paving
// and has a fixed world width, including when seen from across the city.
export function deckPanel(b, a, c, d, e, board, seam) {
  const edge = (p, q) => p.map((v, i) => v + (q[i] - v) * 0.045)
  const left = edge(a, e),
    right = edge(c, d)
  b.quad(a, c, right, left, seam)
  b.quad(left, right, d, e, board)
}

export function capitalBridge(b, stone, p, w) {
  const rail = stone ? ivory : timber
  const step = stone ? 2 : 4
  // Aim each transverse support along the actual deck edge on the river bend.
  const support = (j, draw) => {
    const [ax, y, az] = p(j, -w),
      [bx, , bz] = p(j, w)
    const span = Math.hypot(bx - ax, bz - az)
    b.at((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(az - bz, bx - ax), 1, () => draw(y, span))
  }
  for (let i = 0; i < 32; i++) {
    const a = p(i, -w),
      c = p(i, w),
      d = p(i + 1, w),
      e = p(i + 1, -w)
    const board = stone ? (i % 2 ? '#e4d9c1' : '#d8cbb3') : i % 2 ? '#bd8754' : '#d6a76c'
    deckPanel(b, a, c, d, e, board, stone ? '#ad9e86' : '#805238')
    b.quad(
      p(i, -w, -0.116),
      p(i + 1, -w, -0.116),
      p(i + 1, w, -0.116),
      p(i, w, -0.116),
      stone ? '#afa18a' : dark,
    )
    for (const s of [-1, 1]) {
      const side = (j, h) => p(j, s * w, h)
      const ft = (j, h) => p(j, s * (w - 0.037), h)
      const drop = (j) => (stone ? -0.141 - 0.222 * ((j - 16) / 16) ** 4 : -0.129)
      b.quad(
        side(i, 0),
        side(i + 1, 0),
        side(i + 1, drop(i + 1)),
        side(i, drop(i)),
        stone ? (i % 2 ? '#c5b495' : '#b3a489') : dark,
      )
      const border = (j, f) => p(j, w * s * f, 0.002)
      b.quad(
        border(i, 0.78),
        border(i + 1, 0.78),
        border(i + 1, 0.795),
        border(i, 0.795),
        stone ? '#b49c76' : '#8c5938',
      )
      if (i % step === 0) {
        for (const h of [0.023, 0.193]) b.beam(ft(i, h), ft(i + step, h), 0.021, rail, 0.021, 6)
        const pane = (j, h) => p(j, (w - 0.036) * s, h)
        if (stone) {
          const l = i + 0.14,
            r = i + 1.86
          b.quad(pane(l, 0.041), pane(r, 0.041), pane(r, 0.173), pane(l, 0.173), '#cdbf9e')
          for (let k = 0; k < 8; k++) {
            const v = (j) =>
              pane(i + 1 + 0.618 * Math.sin((j * Math.PI) / 4), 0.109 + 0.047 * Math.cos((j * Math.PI) / 4))
            b.beam(v(k), v(k + 1), 0.008, ivory, 0.008, 4)
          }
        } else {
          b.beam(ft(i, 0.048), ft(i + step, 0.173), 0.012, timber)
          b.beam(ft(i, 0.173), ft(i + step, 0.048), 0.012, timber)
          b.beam(side(i + step, -0.046), side(i, -0.128), 0.019, dark)
        }
      }
      if (i % step === 0 || i === 31) {
        const j = i === 31 ? 32 : i,
          end = j === 0 || j === 32
        b.beam(ft(j, 0), ft(j, 0.244), 0.03, rail, 0.025, 6)
        b.ball(...ft(j, 0.255), 0.035, 0.049, 0.035, stone ? ivory : bronze)
        if (end) {
          b.beam(ft(j, -0.139), ft(j, 0.409), 0.059, rail, 0.048, 8)
          b.ball(...ft(j, 0.439), 0.058, 0.062, 0.058, stone ? ivory : bronze)
        }
      }
    }
  }
  if (stone) {
    // Stone piles beneath the transverse bearers, as described in
    // Dongjing Meng Hua Lu. Leave an uninterrupted fairway in the middle.
    for (const j of [4, 6, 26, 28])
      support(j, (y, span) => {
        for (let k = -2; k <= 2; k++) {
          const x = k * span * 0.2
          b.beam([x, -0.17, 0], [x, y - 0.141, 0], 0.057, '#9f9887', 0.047, 8)
          b.box(x, y - 0.209, 0, 0.139, 0.047, 0.138, '#c3b698')
        }
        b.box(0, y - 0.166, 0, span + 0.03, 0.056, 0.133, '#bbac93')
      })
    for (const s of [-1, 1])
      for (const dir of [-1, 1]) {
        // Low carved embankments beside the bridge. Recesses are shallow
        // enough to leave the towpath and the pier cells beyond them free.
        const reach = 1.47 - w,
          scale = reach / 0.88,
          row = s > 0 ? 29.65 : 2.35
        const [cx, , cz] = p(row, dir * (w + reach / 2))
        const yaw = Math.atan2(p(row, dir * w)[2] - p(row, dir * 1.47)[2], dir * reach)
        b.at(cx, -0.151 * scale, cz, yaw + (s === dir ? Math.PI : 0), scale, () => {
          b.box(0, -0.05, 0, 0.873, 0.212, 0.098, '#bfb5a4')
          b.box(0, 0.155, 0, 0.885, 0.019, 0.128, '#e2d7bf')
          for (let j = 0; j < 3; j++) {
            const x = (j - 1) * 0.28
            b.path(
              [
                [x - 0.126, 0.038, 0.052],
                [x - 0.061, 0.062, 0.052],
                [x, 0.038, 0.052],
                [x + 0.075, 0.041, 0.052],
                [x + 0.126, 0.064, 0.052],
              ],
              '#83796a',
            )
            if (j === 1) {
              b.ball(x, 0.094, 0.057, 0.072, 0.027, 0.011, '#ded3b7')
              for (const a of [-1, 1])
                b.beam([x + a * 0.036, 0.082, 0.057], [x + a * 0.084, 0.045, 0.057], 0.012, ivory, 0.006)
              b.beam([x - 0.055, 0.095, 0.058], [x - 0.092, 0.132, 0.061], 0.022, ivory, 0.012)
              b.ball(x - 0.105, 0.129, 0.056, 0.026, 0.013, 0.012, ivory)
            } else {
              const curl = (k) => [
                x + Math.sin(0.59 * k) * k * 0.008,
                0.104 + Math.cos(0.59 * k) * k * 0.004,
                0.054,
              ]
              for (let k = 0; k < 11; k++) b.beam(curl(k), curl(k + 1), 0.008, ivory, 0.008, 4)
            }
          }
        })
      }
  } else {
    for (const j of [5, 27]) {
      support(j, (y, span) => {
        b.box(0, -0.181, 0, span + 0.068, y + 0.061, 0.165, '#b3aa92')
        b.box(0, y - 0.176, 0, span + 0.148, 0.068, 0.247, '#d8c9a7')
      })
      for (const s of [-1, 1]) {
        b.beam(p(j, s * w, -0.136), p(j, s * w, 0.63), 0.022, dark)
        b.beam(p(j, s * w, 0.607), p(j, s * (w + 0.149), 0.607), 0.014, timber)
        lantern(b, ...p(j, s * (w + 0.116), 0.585), 0.889)
        for (const k of [-1, 1]) b.beam(p(j, s * w, -0.24), p(j + 3 * k, s * w, -0.097), 0.034, dark)
      }
    }
  }
}
