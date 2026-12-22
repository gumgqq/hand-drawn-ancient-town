// The illustrated quays and the live boatman share the same ink, face and
// brush scale. An adult is 48 units from sole to crown, excluding headwear.
const ink = '#453128'
export function pen(c) {
  function paint(d, fill, outline = ink, width = 0.68) {
    const p = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (outline) {
      c.strokeStyle = outline
      c.lineWidth = width
      c.stroke(p)
    }
  }
  function line(d, color = ink, w = 0.64) {
    paint(d, null, color, w)
  }
  function oval(x, y, w, h, color, angle = 0) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, w, h, angle, 0, Math.PI * 2)
    c.fill()
  }
  return { paint, line, oval }
}

// Profile facing right, centred at the ear. The hat and its tie follow the
// tilted head so the brim can never slip down over the nose during a push.
export function portrait(c, brush, x, y, hair, tilt = 0) {
  const { paint, line, oval } = brush
  const old = hair === 'elder'
  const black = old ? '#66574a' : '#302927'
  c.save()
  c.translate(x, y)
  c.rotate(tilt)
  if (hair === 'child') c.scale(1.18, 1.18)
  paint('M-2.3 .6 L-1.9 4.2 L1.6 6.2 L2 2.1Z', '#bd825c', ink, 0.45)
  paint(
    'M-2.7 .6 Q-3.8 -4.3 .5 -4 Q3.9 -4 3.6 -1 L4.6 .6 3.6 .8 Q3.5 3.1 2.6 3.2 Q.3 3.4 -.2 1.9Z',
    old ? '#deb08a' : '#efbd8e',
    ink,
    0.47,
  )
  paint(
    'M-1 3 Q-4.6 2.6 -4 -1.3 Q-3.7 -5.4 .4 -4.9 Q3.7 -4.7 3.9 -2.7 Q1.8 -3.6 1.1 -1.8 L.7 .5 Q-.6 -.9 -1 3Z',
    black,
    ink,
    0.35,
  )
  oval(-0.2, 0.3, 0.59, 0.87, '#e8ac79')
  line('M1.9 -1.4 Q2.6 -1.8 3.2 -1.4 M2.2 -.6 l.72 -.02', black, 0.46)
  line('M3.4 1.6 l-.89 -.06', '#a34c37', 0.38)
  if (old) paint('M.5 .9 Q1.7 2.1 3.3 2.2 Q4.6 4.1 3.3 8 Q2.5 5.8 .6 4Z', '#aba08a', '#69513d', 0.53)
  if (hair === 'straw') {
    line('M-3 -.7 Q-.7 5 2.7 3.4', '#754834', 0.49)
    paint('M-10.8 -1.4 Q-6 -3.1 -1 -8.7 L10.1 -2 Q7.1 -.5 -1 -.7 Q-8 -.7 -10.8 -1.4Z', '#c89047')
    paint('M-10.8 -1.4 Q-6 -3.1 -1 -8.7 L1.8 -2Z', '#e8bb74', null)
    for (let i = -8; i < 10; i += 2.5) line('M-1 -8 Q' + i * 0.47 + ' -4 ' + i + ' -1.4', '#886037', 0.42)
    line('M-10 -1.5 Q-1 -2.9 10 -2', '#694023', 0.68)
    line('M-9.6 -2.1 Q-1 -3.4 9 -2.6', '#ffe1a0', 0.62)
  } else if (hair === 'child') {
    for (const s of [-1, 1]) {
      oval(s * 2.1, -4.2, 1.8, 1.7, black)
      line('M' + (s * 2 - 1.2) + ' -3.5 l2.1 -.8', '#b64932', 0.87)
    }
  } else if (hair === 'pin') {
    oval(-2.6, -4.1, 2.6, 3.1, black, -0.43)
    line('M-5.3 -3.9 Q-2 -3.9 .3 -5.7', '#dcb580', 0.54)
    oval(-4.7, -4, 1.37, 1.26, '#b85039')
    oval(-4.9, -4.4, 0.65, 0.65, '#ffdf9c')
  } else if (hair === 'cap') {
    paint('M-4.6 -1.4 Q-5.1 -5 -4.1 -7.6 Q-.9 -8.1 2.5 -7.5 L3.5 -2.9Z', '#283737')
    line('M-4 -2.7 L3.2 -3.9', '#837967', 0.6)
  } else {
    oval(-1.5, -4.6, 1.95, 1.9, black)
    line('M-4 -1.4 Q-.7 -3 3.6 -2.9', old ? '#b3a38b' : '#5d6664', 1.32)
    line('M-2.6 -1.7 Q-6.7 -3 -6.6 2.4', black, 0.93)
  }
  c.restore()
}
