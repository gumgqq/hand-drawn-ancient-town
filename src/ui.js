import { crane } from './courtArt.js'
// Bounds in the transparent hand-painted sheet. Each stamp keeps its
// original aspect ratio and transparent margin even at compact sizes.
const rows = [
  ['dice', 'tour', 'sun', 'sound', 'menu'],
  ['dusk', 'moon', 'book', 'restyle', 'erase'],
  ['vermilion', 'jade', 'ochre', 'ink', 'paving'],
  ['undo', 'redo', 'plus', 'minus', 'focus'],
  ['people', 'roof', 'trees', 'wall', 'catalogue'],
]
const aliases = {
  auto: 'roof',
  help: 'book',
  grow: 'trees',
  menu: 'settings',
  grid: 'paving',
  close: 'plus',
  mute: 'sound',
  palace: 'catalogue',
}
const atlas = rows.flat()
const stampBounds = [
  [15, 29, 229],
  [257, 10, 243],
  [501, 5, 248],
  [757, 15, 241],
  [1005, 18, 238],
  [8, 257, 242],
  [254, 259, 240],
  [499, 252, 253],
  [756, 256, 240],
  [1004, 265, 235],
  [6, 495, 243],
  [253, 495, 244],
  [501, 495, 244],
  [753, 495, 244],
  [1002, 497, 242],
  [13, 754, 231],
  [260, 751, 231],
  [514, 749, 223],
  [762, 750, 223],
  [1006, 746, 238],
  [6, 990, 247],
  [252, 991, 244],
  [496, 987, 251],
  [750, 991, 247],
  [999, 989, 248],
]
// Painted companions to the original sheet. Each crop is square so it
// also fits the narrow weather controls without stretching or clipping.
const motifs = {
  spring: [4, 21, 300],
  summer: [310, 26, 300],
  autumn: [620, 16, 304],
  winter: [935, 17, 306],
  sunny: [5, 317, 292],
  rain: [310, 311, 310],
  snow: [638, 325, 280],
  cycle: [959, 334, 277],
  sun: [13, 611, 288],
  dusk: [300, 620, 316],
  moon: [623, 610, 304],
  settings: [954, 622, 286],
  // Align the brows and match the visible widths of the open and closed eyes.
  eye: [8, 927, 298],
  hide: [319, 927, 289],
  archive: [623, 925, 295],
  fan: [930, 928, 322],
}
export function stamp(name) {
  const key = aliases[name] || name
  const motif = motifs[key]
  const crop = motif || stampBounds[atlas.indexOf(key)]
  if (!crop) return '<span aria-hidden="true" class="stamp ' + name + '"></span>'
  const [x, y, w] = crop
  const size = (1254 / w) * 100
  const pos = (n) => (100 * n) / (1254 - w)
  return (
    '<span aria-hidden="true" class="stamp ' +
    name +
    (motif ? ' motif' : '') +
    '" style="background-size:' +
    size +
    '%;background-position:' +
    pos(x) +
    '% ' +
    pos(y) +
    '%"></span>'
  )
}
export const el = (id) => document.getElementById(id)
// Measure the bands around the board only on reset / resize. At startup
// the opening curtain still covers the interface, so lay it out briefly.
export function boardSpace() {
  const ui = el('ui')
  const hidden = ui.hidden
  ui.hidden = false
  const box = (name) => el(name).getBoundingClientRect()
  const sky = box('skyBar')
  const life = box('lifeBar')
  const lower = box('tools')
  const edits = box('editTools')
  ui.hidden = hidden
  return {
    top: Math.max(sky.bottom, life.right > innerWidth * 0.37 ? life.bottom : 0),
    bottom: innerHeight - Math.min(lower.top, edits.height ? edits.top : lower.top),
  }
}
function frontispiece() {
  // A small painted frontispiece. Its aspect ratio is independent of the map.
  const panel = document.createElement('canvas')
  panel.width = 352
  panel.height = 256
  const brush = panel.getContext('2d')
  brush.scale(3.2, 3.2)
  brush.fillStyle = '#ce7048bd'
  brush.beginPath()
  brush.arc(32, 29, 12, 0, Math.PI * 2)
  brush.fill()
  crane(brush, 58, 35, 0.53, -0.17, 0.65, true)
  crane(brush, 28, 50, 0.27, -0.1, 2.74, true)
  document.documentElement.style.setProperty('--miniature', 'url(' + panel.toDataURL() + ')')
}
export function paper() {
  frontispiece()
  let sheet = document.createElement('canvas')
  sheet.width = sheet.height = 512
  let c = sheet.getContext('2d'),
    pixels = c.createImageData(512, 512)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const k = 255 - 112 * Math.random()
    pixels.data.set([k, k, k, Math.random() * 194 + 61], i)
  }
  c.putImageData(pixels, 0, 0)
  c.strokeStyle = '#7b56324b'
  c.lineWidth = 0.52
  for (let i = 0; i < 6000; i++) {
    let x = Math.random() * 512,
      y = Math.random() * 512
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + Math.random() * 8, y + Math.random() * 4 - 2)
    c.stroke()
  }
  // A few inconsistencies in the weave break up the regular warp and weft.
  for (let i = 0; i < 512; i += 3) {
    c.strokeStyle = i % 2 ? '#7655218f' : '#fff6dfc9'
    c.lineWidth = 0.35
    c.beginPath()
    c.moveTo(0, i)
    c.lineTo(512, i + Math.sin(i))
    c.moveTo(i, 0)
    c.lineTo(i + Math.cos(i), 512)
    c.stroke()
  }
  const grain = 'url(' + sheet.toDataURL() + ')'
  el('paper').style.backgroundImage = grain
  document.documentElement.style.setProperty('--fibres', grain)
}
