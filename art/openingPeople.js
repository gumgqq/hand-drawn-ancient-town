import { pen, portrait } from '../src/openingFigure.js'

// Work on the same 48-unit figure as the boatman. Scaled once onto the
// ink and colour plates, with enough contrast to read at thumbnail size.
// Coat, lower garment, head, object, stride.
const dress = {
  student: ['#ebdaac', '#87978a', 'cap', 'book', 3],
  elder: ['#977864', '#655040', 'elder', 'cane', 4],
  lady: ['#d88a72', '#7d4040', 'pin', 'fan', 3],
  girl: ['#5d8880', '#ab5843', 'child', 'wheel', 7],
  boy: ['#b05c39', '#3e4948', 'child', 'lantern', 7],
  porter: ['#658679', '#384445', 'straw', 'pole', 7],
  traveller: ['#ad814a', '#504438', 'knot', 'pack', 7],
  merchant: ['#406374', '#2d4551', 'knot', 'fold', 4],
  parasol: ['#608888', '#a3412a', 'pin', 'parasol', 5],
  weaver: ['#975862', '#424d51', 'pin', 'cloth', 4],
  florist: ['#c45846', '#385c58', 'pin', 'flowers', 4],
  scholar: ['#5e7773', '#405552', 'cap', 'scroll', 4],
  local: ['#b3895a', '#645442', 'knot', 'walk', 6],
}

function parasol(brush) {
  const { line, paint, oval } = brush
  line('M11 -22 L2 -64', '#543026', 1.19)
  paint('M-19 -50 Q-2 -64 2 -62 Q15 -60 25 -52 Q14 -47 -19 -50', '#bb4730')
  oval(3, -50.53, 21.8, 1.71, '#823927', -0.05)
  for (let i = -4; i <= 4; i++) {
    const a = i / 4
    line(`M2 -62 Q${2 + a * 15} -58 ${3 + a * 21} ${-52 - a}`, '#efaf69', 0.67)
  }
  paint('M-16 -52 Q-8 -59 2 -62 Q-2 -60 -4 -53Z', '#ef9a5f88', null)
  line('M-17 -51 Q2 -51 24 -53', '#f5c17e', 0.88)
}
function basket(brush, x, y, flowers) {
  const { line, paint, oval } = brush
  paint(`M${x - 7} ${y} l1 7 q6 2 12 0 l1 -7Z`, '#ba8141')
  for (let j = 1; j <= 3; j++) line(`M${x - 6} ${y + 2 * j} q6 1.7 12 0`, '#efc07a', 0.67)
  for (let j = -4; j <= 4; j += 2) line(`M${x + j} ${y} l0 7`, '#744120', 0.5)
  oval(x, y, 7.2, 1.5, '#5c3625')
  for (let j = -2; j <= 2; j++) {
    oval(x + j * 2.41, y - 1 - (j % 2), 1.84, 2, flowers ? '#54714a' : j % 2 ? '#a6432f' : '#db9040')
    if (flowers) oval(x + j * 2.21, y - 4 + (j % 2) * 2, 1.95, 1.74, j % 2 ? '#ebbc97' : '#d56353')
  }
}
function carryingPole(brush, slope) {
  const { line, paint } = brush
  paint('M-26 -34 Q0 -39 27 -35 L27 -33 Q0 -37 -26 -32Z', '#b37d3c')
  // Shorter ropes on the uphill side keep the load off the path.
  for (const s of [-1, 1]) {
    const x = 22 * s,
      y = -16 + Math.min(0, x * slope)
    for (const k of [-6, 6]) line(`M${x} -34 L${x + k} ${y}`, '#59351d', 0.73)
    basket(brush, x, y, false)
  }
}

export function walker(c, x, y, h, role, dir = 1, slope = 0) {
  const [robe, skirt, hair, prop, stride] = dress[role]
  const child = hair === 'child',
    worker = child || ['pole', 'pack', 'walk'].includes(prop)
  const feminine = hair === 'pin'
  const brush = pen(c)
  const { paint, line, oval } = brush
  c.save()
  c.translate(x, y)
  c.scale((dir * h) / 48, h / 48)
  const grade = slope * dir
  const step = stride * (1 - 0.48 * Math.abs(grade))
  oval(1, 0, 12, 1.95, '#4b39294d', Math.atan(grade))
  // Anchor the soles individually against the slope of the bridge.
  for (const side of [1, -1]) {
    const u = side * step,
      v = grade * u
    const d = `M${side * 2} -20 Q${u + 2} -12 ${u} ${v - 3}`
    line(d, '#46382c', 5.4)
    line(d, side === 1 ? skirt : '#514238', 4.4)
    line(`M${u + 0.4} ${v - 7} L${u} ${v - 3}`, '#d4c098', 3.6)
    c.save()
    c.translate(u, v)
    c.rotate(Math.atan(grade))
    paint('M-2.2 -3.7 Q-.7 -3 2 -3.8 Q3.6 -1.8 6 -2.1 Q7 0 3.8 .1 L-2.3 -.27Z', '#382b24')
    c.restore()
  }
  const lean = prop === 'pole' || prop === 'cane' ? 0.155 : child ? 0.12 : 0.035
  const hem = worker ? -14 : -4 - step * Math.abs(grade)
  paint(
    `M-5 -25 C-7 -18 -8 ${hem - 3} -10 ${hem - 1} Q-4 ${hem + 2} 9 ${hem} Q6 -12 5 -24Z`,
    worker ? robe : skirt,
  )
  paint(`M-4 -23 Q-6 -9 -10 ${hem - 1} L-5 ${hem} Q-3 -11 -1 -23Z`, '#34283256', null)
  for (const j of [-1, 1, 4])
    line(`M${j} -21 Q${j} ${(hem - 21) * 0.5} ${j * 1.6} ${hem - 0.76}`, '#ead09982', 0.94)
  if (!worker) line(`M-8 ${hem - 2} Q-3 ${hem} 8 ${hem - 1}`, feminine ? '#dea767' : '#b4b490', 1.25)
  c.translate(0, -23)
  c.rotate(lean)
  c.translate(0, 23)
  if (prop === 'parasol') parasol(brush)
  if (prop === 'pack') {
    paint('M-6 -39 Q-12 -43 -16 -36 L-15 -24 Q-9 -20 -5 -24Z', '#526b5a')
    line('M-14 -39 L-12 -23 M-10 -40 L-7 -23', '#cfb489', 1.29)
    line('M-16 -35 L-8 -36', '#364536', 1.41)
  }
  // Crossed collar, belted short jacket or long open-fronted overcoat.
  const bottom = worker ? -15 : feminine ? -10 : hem - 1
  paint(
    `M-3 -39 Q-7 -38 -6 -34 L-5 -24 Q-6 -15 -9 ${bottom} L0 ${bottom + 1} Q5 -19 4 -25 L5 -34 L2 -39Z`,
    robe,
  )
  paint(`M-5 -33 L-5 -24 L-8 ${bottom} L-4 ${bottom} L0 -21Z`, '#38212246', null)
  line(`M4 -35 Q4 -24 1 ${bottom}`, '#f4e0b8', 1.18)
  line('M-1 -39 Q4 -35 4 -30 M4 -38 Q3 -34 1 -32', '#e6d0a5', 1.66)
  line('M-5 -24 Q-.6 -23 5 -24', feminine ? '#703929' : '#4a3026', 2.1)
  line('M-4 -24.7 Q0 -23 5 -24.6', '#ba8f57', 0.76)
  if (feminine) {
    line('M3 -24 Q5 -19 3 -13 L5 -10', '#c67b50', 1.67)
    line('M-3 -39 L-6 -38 Q-8 -34 -13 -35', '#c2543b', 1.23)
  }
  portrait(c, brush, 0.5, child ? -44 : -43, hair, prop === 'book' ? 0.31 : prop === 'wheel' ? -0.21 : 0)
  if (prop === 'pole') carryingPole(brush, grade)
  if (prop === 'cane') {
    line('M10 -23 Q11.8 -29 14 -26 L16 -2.5', '#5f4127', 1.7)
    line('M13 -22 L15 -5', '#c89351', 0.56)
  }
  if (prop === 'book') {
    paint('M5 -28 L9 -31 L18 -33 L16 -29 L10 -26Z', '#f5daad')
    line('M8 -29 L12 -30 M11 -27 L16 -30', '#755330', 0.57)
  }
  if (prop === 'cloth' || prop === 'scroll') {
    paint('M4 -28 L15 -31 L16 -24 L4 -21Z', prop === 'cloth' ? '#90a695' : '#f3d294')
    line('M13 -30 L15 -24 M8 -29 L10 -23', '#7c5030', 1.21)
  }
  if (prop === 'fan') {
    line('M11 -26 L12 -36', '#975b38', 1.06)
    oval(12, -34, 4.9, 5.74, '#80553e')
    oval(12, -34, 4.3, 5.01, '#f7d79f')
    line('M11 -31 q3 -2 2 -6', '#886443', 0.65)
    oval(12, -35, 1.52, 1.9, '#b66150')
  }
  if (prop === 'wheel' || prop === 'lantern') {
    line('M10 -24 L18 -42', '#795436', 1.22)
    if (prop === 'wheel')
      for (let i = 0; i < 4; i++) {
        c.save()
        c.translate(17, -39)
        c.rotate((i * Math.PI) / 2)
        paint('M0 0 Q-4 -3 -1 -7 L3 -5Z', i % 2 ? '#da842d' : '#ba4633', '#76442c', 0.45)
        c.restore()
      }
    else {
      oval(18, -43, 5.3, 7.4, '#a8402a')
      line('M13 -43 H23 M18 -50 V-36', '#edb860', 1.22)
    }
  }
  if (prop === 'flowers') {
    line('M4 -18 Q11 -35 16 -18', '#72532e', 1.53)
    basket(brush, 10, -17, true)
  }
  // Voluminous sleeves taper around either a folded pair of hands or the
  // wrist actually holding the handle of the object in the silhouette.
  const [u, v] = {
    parasol: [10, -27],
    book: [10, -27],
    cloth: [11, -24],
    pole: [10, -35],
    pack: [4, -34],
    cane: [13, -25],
    fan: [11, -27],
    scroll: [9, -23],
    wheel: [12, -28],
    lantern: [12, -28],
    walk: [7, -20],
    fold: [6, -27],
  }[prop] ?? [10, -25]
  const cuff = worker ? 2.3 : 3.85
  paint(
    `M-3 -37 C-8 -36 -8 -26 -5 -21 Q-1 -16 ${u - 2} ${v + cuff} L${u - 2.6} ${v - cuff} Q1 ${v - 1} 1 -32 Q-.3 -37 -3 -37Z`,
    robe,
  )
  line(`M-5 -31 Q-4 -26 -2 ${v + 1} L${u - 3} ${v - 1}`, '#f3d9a787', 1.29)
  line(`M-4 -22 Q-1 -19 ${u - 3} ${v + cuff - 1}`, '#432e2845', 1.94)
  line(`M${u - 2.74} ${v - cuff} l.55 ${cuff * 2}`, '#f6e3bf', 1.68)
  if (prop !== 'fold') {
    oval(u, v, 2.63, 1.84, '#80482b')
    oval(u - 0.32, v - 0.28, 2.33, 1.42, '#e8af7c')
  }
  c.restore()
}
