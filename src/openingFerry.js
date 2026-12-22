import { pen, portrait } from './openingFigure.js'

// The ferry is moving to the left. The boatman looks aft, transferring
// his weight from the rear foot to the forward foot on the working stroke.
const speed = 39
export const strokePeriod = 2.24
export const plantingTime = 1.22
export const ferryX = (t) => 954 - speed * t
export function punt(cycle) {
  const recovery = Math.max(0, (cycle - plantingTime) / (strokePeriod - plantingTime))
  const returnArc = recovery * recovery * (3 - 2 * recovery)
  const lift = Math.sin(Math.PI * returnArc)
  // Counter the hull motion exactly while the pole is planted.
  const advance = cycle - strokePeriod * returnArc
  const shift = advance / plantingTime
  const tip = [38 + speed * advance, 4 - 10 * lift]
  const upper = [50 + 5 * shift + 2.1 * lift, -44 + 6 * shift - 5.5 * lift]
  const dx = tip[0] - upper[0],
    dy = tip[1] - upper[1],
    length = Math.hypot(dx, dy)
  const along = (d) => [tip[0] - (d * dx) / length, tip[1] - (d * dy) / length]
  const hip = [32 + 4 * shift, -31 + 1.7 * shift]
  const lean = 0.09 + 0.21 * shift - 0.13 * lift
  const body = (x, y) => [
    hip[0] + x * Math.cos(lean) - y * Math.sin(lean),
    hip[1] + x * Math.sin(lean) + y * Math.cos(lean),
  ]
  return {
    tip,
    upper,
    lower: along(length - 9),
    end: along(54.8),
    hip,
    lean,
    near: body(-1, -14),
    far: body(4, -14),
  }
}

// A bent arm constructed from the shoulder and the grip on the shaft.
// The elbow stays below the line of the forearm during recovery.
function sleeve(c, brush, shoulder, hand, near) {
  const { line, oval } = brush
  const [x, y] = shoulder,
    [u, v] = hand
  const d = Math.hypot(u - x, v - y)
  const bend = Math.sqrt(Math.max(0, 10.7 ** 2 - (d * d) / 4))
  const ex = (x + u) / 2 - (bend * (v - y)) / d,
    ey = (y + v) / 2 + (bend * (u - x)) / d
  const cloth = near ? '#45716f' : '#294e50'
  const coat = `M${x} ${y} L${ex} ${ey}`
  line(coat, '#3d362d', 7.8)
  line(coat, cloth, 6.6)
  line(`M${x - 1} ${y - 1} Q${x} ${y + 4} ${ex - 2} ${ey}`, '#bcc59c96', 1.1)
  // Sleeves are tied up just below the elbow.
  c.save()
  c.translate(ex, ey)
  c.rotate(Math.atan2(v - ey, u - ex))
  const length = Math.hypot(u - ex, v - ey)
  line('M0 0 H' + length, '#50372c', 3.8)
  line('M0 0 H' + length, '#cb8955', 2.65)
  line('M0 0 H3', cloth, 6.2)
  line('M4 -2.4 V2.6', '#d6c39d', 1.54)
  line('M5 -.8 H' + length, '#e7b679', 0.62)
  c.restore()
  oval(u, v, 2.34, 2.14, '#4f372a')
  oval(u, v - 0.18, 1.74, 1.51, '#e1a067')
  line(`M${u - 1.36} ${v - 0.8} l2.4 -.25`, '#ffdaa1', 0.7)
}

export function boatman(c, t) {
  const brush = pen(c)
  const { line, paint } = brush
  const { tip, upper, lower, end, hip, lean, near, far } = punt(t % strokePeriod)
  const [x, y] = hip
  // The feet stay against the gunwale. Loose trouser folds converge at
  // the knees, independently of the rotation of the upper body.
  for (const side of [1, -1]) {
    const foot = side === 1 ? 44 : 25
    const knee = 0.5 * (x + foot) + 3
    const leg = `M${x + side * 2} ${y} Q${knee + 4} -24 ${knee} -21 L${foot} -13`
    line(leg, '#322923', 7)
    line(leg, side === 1 ? '#263b3d' : '#354d53', 5.6)
    line(`M${knee - 2} -20 L${foot} -14`, '#62706b', 1.35)
    line(`M${foot - 2} -15 h4.6`, '#baa578', 1.5)
    paint(`M${foot - 2.6} -13 q2 -1 4.6 -.3 l4.3 1 q1.2 1.5 -.4 1.8 l-8.7 .3Z`, '#382c23')
  }
  sleeve(c, brush, far, lower, false)
  c.save()
  c.translate(x, y)
  c.rotate(lean)
  paint('M-6 7 Q-4 2 -6 -12 Q-5 -18 1 -18 Q7 -17 6 -10 L5 -5 L8 5 Q3 7 -6 7Z', '#396461', '#3c3024', 0.92)
  paint('M-6 6 Q-2 -1 -5 -13 Q0 -11 -1 -4 L0 6Z', '#1f4244', null)
  line('M-4 -15 Q-2 -18 1 -17 L6 -10 M6 -14 L3 -6', '#dbc59a', 1.36)
  line('M-5 -4 Q1 -3 5 -5', '#462f22', 3.2)
  line('M-5 -4.6 Q1 -3.6 5 -5.6', '#c89e65', 1.17)
  line('M-3 -2 L-4 4 M3 -2 L5 4', '#789487', 1.12)
  portrait(c, brush, 0.5, -22, 'straw', -0.19)
  c.restore()
  const pole = `M${end[0]} ${end[1]} L${tip[0]} ${tip[1]}`
  line(pole, '#4f3a26', 2.15)
  line(pole, '#bc8954', 0.85)
  for (let i = 0; i < 4; i++) {
    const u = 0.1 + i * 0.245
    line(`M${end[0] * (1 - u) + tip[0] * u} ${end[1] * (1 - u) + tip[1] * u} l.03 1`, '#68432a', 2)
  }
  // Fingers close over the pole, the nearer sleeve crossing in front.
  line(`M${lower[0] - 1.5} ${lower[1] - 0.5} l3 .45`, '#f5b471', 1.48)
  sleeve(c, brush, near, upper, true)
  if (tip[1] > 0) {
    c.save()
    c.globalAlpha *= Math.min(1, tip[1] / 3)
    for (let i = 0; i < 3; i++) {
      c.beginPath()
      c.ellipse(tip[0], tip[1], 4 + i * 4 + Math.sin(5 * t + i), 0.9 + i * 0.76, 0, 0.46, Math.PI * 2)
      c.strokeStyle = i % 2 ? '#3260598c' : '#faf2cdca'
      c.lineWidth = 0.88
      c.stroke()
    }
    c.restore()
  }
}
