import { quays } from './quays.js'
import { walker } from './openingPeople.js'
// Rebuild the transparent planes for the startup animation in a browser.
// Uses the game's existing atlas coordinates, in a 1600 x 900 drawing
// with 300 units of bleed on both sides for wide windows.
import { types } from '../src/world.js'

const W = 2200,
  H = 900,
  K = 1.5
export async function paintOpening() {
  const images = {}
  await Promise.all(
    ['houses', 'grove', 'landmarks', 'bazaar'].map(async (group) => {
      const img = new Image()
      img.src = '../assets/' + group + '.png'
      await img.decode()
      images[group] = img
    }),
  )
  let seed = 57231
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
  const rough = (r) => r * (rand() - 0.5)
  const canvas = document.createElement('canvas')
  canvas.width = W * K
  canvas.height = H * K
  const c = canvas.getContext('2d', { willReadFrequently: true })
  c.scale(K, K)
  c.translate(300, 0)
  c.lineJoin = c.lineCap = 'round'
  c.imageSmoothingQuality = 'high'
  function path(points, paint, w = 0) {
    c.beginPath()
    for (const p of points) c.lineTo(...p)
    if (w) {
      c.strokeStyle = paint
      c.lineWidth = w
      c.stroke()
    } else {
      c.fillStyle = paint
      c.fill()
    }
  }
  function line(x, y, end, top, paint, w = 1) {
    path(
      [
        [x, y],
        [(x + end) / 2, (y + top) / 2 + rough(0.95)],
        [end, top],
      ],
      paint,
      w,
    )
  }
  function wash(x, y, w, h, color) {
    c.save()
    c.translate(x, y)
    c.scale(w, h)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    c.fillStyle = g
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  function stamp(t, x, y, w, opacity = 1, reverse = false) {
    const [, , group, sx, sy, sw, sh] = types[t],
      h = (w * sh) / sw
    c.save()
    c.translate(x, y)
    if (reverse) c.scale(-1, 1)
    c.globalAlpha = opacity
    c.drawImage(images[group], sx, sy, sw, sh, -w / 2, -h, w, h)
    c.restore()
  }
  function stroke(x, y, len, w, paint) {
    path(
      [
        [x, y],
        [x + len * 0.27, y - w * 0.5],
        [x + len * 0.67, y - w * 0.45 + rough(w * 0.55)],
        [x + len, y + rough(1.8)],
        [x + len * 0.68, y + w * 0.47],
        [x + len * 0.13, y + w * 0.24],
      ],
      paint,
    )
  }
  // Interlocking bands of distant cliffs. On each rock face leave a
  // few dry vertical strokes visible through the pale mineral wash.
  function ridge(nodes, hue, alpha) {
    let bump = 0
    const edge = []
    for (let i = 1; i < nodes.length; i++) {
      const [a, u] = nodes[i - 1],
        [b, v] = nodes[i]
      for (let x = a; x < b; x += 1.7) {
        const t = (x - a) / (b - a)
        bump = 0.89 * bump + rough(6)
        const y =
          u + (v - u) * (t * 0.5 + 0.5 * t * t * (3 - 2 * t)) + bump + Math.sin(x * 0.118) * 3 + rough(3)
        edge.push([x, y])
      }
    }
    const floor = Math.max(...nodes.map((p) => p[1]))
    c.save()
    c.globalAlpha = alpha
    const g = c.createLinearGradient(0, Math.min(...nodes.map((p) => p[1])), 0, floor + 8)
    g.addColorStop(0, hue + 'cb')
    g.addColorStop(0.58, hue + '99')
    g.addColorStop(1, hue + '00')
    path([...edge, [edge.at(-1)[0], floor + 32], [edge[0][0], floor + 32]], g)
    c.clip()
    for (let i = 0; i < edge.length; i++) {
      const [x, y] = edge[i]
      const s = Math.sin(x * 0.034 + alpha) * 0.23 + 0.27
      if (i % 5 === 0)
        wash(x, y + 15, 8 + rand() * 42, 47 + rand() * 86, rand() < 0.5 ? '#22525520' : '#fff5dd42')
      const w = 2 + rand() * 13,
        h = 8 + rand() * 55
      path(
        [
          [x, y],
          [x + w, y + 5],
          [x + h * s, y + h],
          [x + w * 0.3, y + h * 0.45],
        ],
        i % 2 ? '#30575b18' : '#fffae725',
      )
      for (let j = 0; j < 3; j++)
        line(x, y + rand() * 7, x + s * h + rough(12), y + rand() * h, '#1e414330', rand() + 0.24)
    }
    c.restore()
    c.save()
    c.globalAlpha = alpha
    path(edge, hue + '52', 0.97)
    for (const [x, y] of edge) if (rand() > 0.78) stroke(x, y - 1, 2 + rand() * 7, rand() * 6, hue + '6b')
    c.restore()
  }

  const details = quays(c, rand, line, path, stroke, wash)
  wash(1085, 208, 390, 188, '#f6ae592d')
  wash(520, 430, 850, 210, '#5688883a')
  wash(1230, 470, 790, 214, '#6c987842')
  ridge(
    [
      [-290, 460],
      [-20, 282],
      [70, 240],
      [153, 307],
      [264, 225],
      [329, 285],
      [373, 272],
      [418, 299],
      [493, 256],
      [578, 307],
      [688, 284],
      [778, 310],
      [857, 363],
      [926, 334],
      [989, 360],
      [1080, 267],
      [1119, 284],
      [1220, 200],
      [1270, 242],
      [1355, 164],
      [1398, 204],
      [1431, 183],
      [1564, 300],
      [1674, 242],
      [1809, 392],
      [1890, 421],
    ],
    '#60877e',
    0.62,
  )
  ridge(
    [
      [-230, 506],
      [-110, 423],
      [0, 373],
      [150, 321],
      [242, 371],
      [326, 316],
      [404, 382],
      [472, 354],
      [563, 318],
      [629, 393],
      [720, 349],
      [829, 399],
      [878, 374],
      [946, 419],
      [1062, 325],
      [1157, 355],
      [1287, 255],
      [1360, 337],
      [1436, 251],
      [1490, 284],
      [1628, 228],
      [1710, 371],
      [1750, 349],
      [1880, 490],
    ],
    '#417376',
    0.54,
  )
  ridge(
    [
      [-250, 489],
      [-118, 320],
      [-16, 171],
      [62, 257],
      [135, 192],
      [171, 260],
      [212, 269],
      [286, 345],
      [361, 327],
      [432, 412],
      [504, 480],
    ],
    '#3c7276',
    0.63,
  )
  ridge(
    [
      [947, 480],
      [1065, 379],
      [1153, 393],
      [1285, 324],
      [1334, 372],
      [1422, 345],
      [1582, 260],
      [1641, 335],
      [1706, 322],
      [1806, 451],
      [1900, 498],
    ],
    '#446c6b',
    0.58,
  )
  for (let i = 0; i < 88; i++) {
    const x = rough(1920) + 800
    const y = 339 + rough(119) + 21 * Math.sin(x / 96)
    wash(x, y, rand() * 258 + 43, 17 + rand() * 37, i % 4 ? '#fff4d935' : '#a7c8c040')
  }
  ridge(
    [
      [-130, 514],
      [90, 371],
      [148, 396],
      [258, 321],
      [301, 406],
      [368, 369],
      [451, 410],
      [546, 383],
      [631, 459],
      [775, 396],
      [889, 464],
      [949, 402],
      [1075, 455],
      [1215, 389],
      [1356, 410],
      [1580, 346],
      [1770, 512],
    ],
    '#45706a',
    0.6,
  )
  details.grove(stamp)
  for (let i = 0; i < 50; i++)
    wash(rough(1930) + 800, 452 + rough(118), rand() * 339 + 55, 9 + rand() * 25, '#faf0d78b')
  // A thin band of rooftops across the water, lost in the morning mist.
  for (let i = 0; i < 89; i++) {
    const x = 89 + i * 16,
      y = 476 + rough(16)
    stamp(['elm', 'pine', 'home', 'court', 'willow', 'tea'][i % 6], x, y, 22 + rand() * 44, 0.37)
    stroke(x - 40, y, 62 + rand() * 61, 4, '#41665953')
  }
  for (let i = 0; i < 173; i++)
    wash(
      800 + rough(1975),
      521 + rough(163),
      rand() * 343 + 18,
      rand() * 40 + 9,
      i % 4 ? '#92b8a422' : '#61939622',
    )
  for (let i = 0; i < 1650; i++) {
    const x = 800 + rough(2010),
      y = 460 + rand() ** 1.75 * 269
    c.globalAlpha = Math.max(0, 1 - (y - 509) / 224) * 0.69
    stroke(x, y, rand() ** 2 * 102 + 4, rand() ** 2 * 2 + 0.42, i % 3 ? '#fff9e2aa' : '#44797a6b')
  }
  c.globalAlpha = 1
  const hills = layer()
  c.clearRect(-300, 0, W, H)
  // Streets recede behind the two bridge abutments.
  // Give the city its own seed so the layout survives changes in the hills.
  seed = 1381453020
  function quay(points) {
    path(points, '#cdb88e')
    c.save()
    c.clip()
    for (let i = 0; i < 470; i++) {
      const x = rand() * 1690,
        y = 435 + rand() * 182
      wash(x, y, 22 + rand() * 122, 1 + rand() * 21, i % 3 ? '#faeaca75' : '#74614780')
      stroke(x, y, rand() * 54 + 2, rand() * 2, '#86624871')
    }
    c.restore()
    const bank = points.slice(-4)
    const lip = bank.map(([x, y]) => [x + rough(3), y + 13 + rough(4)])
    path([...bank, ...lip.slice().reverse()], '#867355')
    for (const p of [lip, bank]) path(p, '#47382a', 1.25)
    for (let i = 1; i < bank.length; i++) {
      const [x, y] = bank[i - 1],
        [u, v] = bank[i]
      const n = Math.ceil(Math.abs(x - u) / 10)
      for (let j = 0; j < n; j++) {
        const a = x + ((u - x) * j) / n,
          h = y + ((v - y) * j) / n
        line(a, h, a - 1, h + 11, '#40352887', 1)
        stroke(a, h + rand() * 5, 12, 5, '#fbedbe84')
        stroke(a, h + 16 + rand() * 6, 27, 2, '#46695bb3')
        if (rand() < 0.55) stroke(a, h + 1, 17, 2, '#4332236c')
      }
    }
  }
  function lane(x, z, n, w) {
    for (let i = 0; i < n; i++) {
      const u = x + i * w
      stamp(
        ['home', 'court', 'tea', 'wine', 'silk'][i % 5],
        u,
        z + rough(10),
        w * (1.18 + rand() * 0.45),
        0.91,
      )
      if (i % 3 === 1) stamp('elm', u - w * 0.46, z + 6, w * 0.84)
    }
  }
  quay([
    [-114, 491],
    [378, 456],
    [523, 488],
    [657, 557],
    [614, 582],
    [292, 601],
    [141, 570],
    [-108, 546],
  ])
  quay([
    [898, 549],
    [1127, 456],
    [1712, 467],
    [1779, 546],
    [1527, 566],
    [1355, 582],
    [1037, 603],
    [945, 579],
  ])
  lane(-24, 490, 11, 52)
  lane(1068, 489, 12, 53)
  stamp('tower', 468, 482, 112)
  stamp('gate', 1183, 481, 137)
  stamp('pine', 385, 478, 103)
  stamp('elm', 273, 506, 143)
  stamp('elm', 1416, 499, 112)
  stamp('bamboo', 1267, 501, 89)
  lane(-42, 531, 8, 77)
  lane(1102, 522, 8, 83)
  stamp('hall', 1070, 526, 170)
  stamp('wine', 549, 548, 145)
  stamp('tea', 325, 551, 129)
  details.banks()
  stamp('willow', 199, 560, 164)
  stamp('home', 119, 563, 134)
  stamp('home', 1439, 549, 183)
  stamp('silk', 1269, 562, 174)
  stamp('peach', 1170, 560, 97)
  stamp('peach', 449, 557, 102)
  stamp('willow', 342, 594, 143, 1, true)
  stamp('willow', 1320, 584, 154, 1, true)
  stamp('garden', 1451, 583, 95)
  stamp('willow', 1544, 577, 119)
  stamp('rock', 381, 598, 46)
  stamp('fruit', 1132, 582, 63)
  stamp('fruit', 465, 577, 61, 1, true)
  stamp('bamboo', 1028, 575, 69)
  stamp('willow', 577, 568, 85)
  stamp('willow', 970, 550, 77, 1, true)
  // A segmental stone arch drawn course by course, with a timber rail
  // climbing the curved deck. The far side is offset in perspective.
  const at = (t, dy = 0) => [579 + t * 405, 565 - Math.sin(t * Math.PI) * 95 + dy - 10 * t]
  const under = (t) => [
    638 + 285 * t,
    598 - Math.pow(Math.max(0, Math.sin(t * Math.PI)), 0.59) * 107 - 10 * t,
  ]
  const curve = (fn) => Array.from({ length: 81 }, (_, i) => fn(i / 80))
  const far = curve((t) => {
    const [x, y] = at(t)
    return [x - 16, y - 12]
  })
  path([...far, ...curve((t) => at(1 - t, 3))], '#e1bf87')
  path(
    [
      ...curve(under),
      ...curve((t) => {
        const [x, y] = under(1 - t)
        return [x - 21, y + 7 * Math.sin(t * 3.14)]
      }),
    ],
    '#473c31',
  )
  path([...curve((t) => at(t)), [965, 586], ...curve((t) => under(1 - t)), [589, 592]], '#b29a74')
  c.save()
  c.clip()
  for (let i = 0; i < 270; i++) {
    const x = 550 + rand() * 447,
      y = 461 + rand() * 151
    stroke(x, y, rand() * 48, rand() * 4, i % 2 ? '#f7e0ad99' : '#8068518c')
  }
  for (let i = 0; i < 20; i++) {
    line(562, 463 + i * 7, 997, 456 + i * 7, '#453b326b', 0.8)
    for (let j = 0; j < 25; j++) {
      const x = 558 + j * 18 + 8 * (i % 2)
      line(x, 463 + i * 7, x, 470 + i * 7, '#44362f62', 0.8)
    }
  }
  c.restore()
  const outer = (t) => {
    const [x, y] = under(t)
    return [x + Math.cos(t * Math.PI) * -12, y - 13 * Math.sin(t * Math.PI)]
  }
  for (let i = 0; i < 36; i++) {
    const a = i / 36,
      b = (i + 1) / 36
    const p = [under(a), outer(a), outer(b), under(b)]
    path(p, ['#bfa986', '#b69b75', '#d0b48c', '#ac9777'][i % 4])
    path(p, '#584031', 0.81)
  }
  path(curve(under), '#3f3a2e', 2)
  path(
    curve((t) => at(t, 5)),
    '#806147',
    3,
  )
  path(
    curve((t) => at(t, 1)),
    '#edd69e',
    3,
  )
  function rail(x, y) {
    for (let j = 0; j <= 32; j++) {
      const p = at(j / 32)
      const a = p[0] + x,
        h = p[1] + y
      line(a, h, a, h - 20, '#563329', j % 4 ? 1.8 : 4)
      line(a - 0.68, h, a - 0.68, h - 20, '#ce8e60', j % 4 ? 0.74 : 1.58)
      if (j % 4 === 0) {
        line(a, h - 24, a, h - 22, '#522f21', 5.8)
        line(a, h - 25, a, h - 24, '#e5c37f', 3.6)
      }
    }
    for (const d of [0, 7, 17]) {
      const rail = curve((t) => {
        const p = at(t)
        return [p[0] + x, p[1] + y - d]
      })
      path(rail, '#522f26', d === 17 ? 4 : 2.6)
      path(
        rail.map(([u, v]) => [u, v - 1]),
        '#c68654',
        1.4,
      )
    }
  }
  rail(-16, -12)
  // Walk between the railings. Each shoe follows the local bridge grade.
  for (const [t, role, dir, h] of [
    [0.136, 'traveller', 1, 36],
    [0.201, 'parasol', 1, 35],
    [0.365, 'lady', 1, 36],
    [0.413, 'girl', 1, 25],
    [0.52, 'student', -1, 37],
    [0.635, 'merchant', -1, 36],
    [0.864, 'porter', -1, 36],
  ]) {
    const [x, y] = at(t)
    const slope = (-95 * Math.PI * Math.cos(t * Math.PI) - 10) / 405
    walker(c, x - 8, y - 6, h, role, dir, slope)
  }
  rail(0, 0)
  for (const t of [0, 0.25, 0.75, 1]) {
    const [x, y] = at(t)
    line(x, y - 1, x, y - 40, '#653d2c', 2.63)
    line(x - 8, y - 39, x + 8, y - 39, '#4a3826', 2.55)
    for (let j = -5; j <= 5; j++) {
      const w = Math.sqrt(1 - (j * j) / 29)
      line(x + j, y - 31 - w * 6, x + j, y - 31 + w * 6, j % 2 ? '#be4125' : '#d75c32', 1.2)
    }
    line(x - 3, y - 36, x + 3, y - 36, '#ecc68c', 1.2)
    line(x - 3, y - 26, x + 3, y - 26, '#dba868', 1.35)
  }
  for (const [x, y, h, role, dir] of [
    [242, 579, 35, 'porter', -1],
    [275, 581, 34, 'local', -1],
    [398, 579, 34, 'elder', 1],
    [421, 580, 35, 'weaver', -1],
    [508, 580, 25, 'girl', -1],
    [532, 581, 35, 'parasol', -1],
    [1015, 570, 35, 'traveller', 1],
    [1050, 576, 36, 'merchant', -1],
    [1083, 578, 35, 'florist', 1],
    [1201, 578, 36, 'scholar', 1],
    [1227, 581, 25, 'boy', 1],
    [1378, 577, 35, 'local', 1],
    [1407, 574, 35, 'lady', -1],
  ])
    walker(c, x, y, h, role, dir)
  for (let i = 0; i < 48; i++) {
    const left = i % 2
    const x = left ? 609 + rough(67) : 950 + rough(67)
    const y = left ? 592 : 581
    stroke(x, y + rand() * 9, rand() * 46 - 19, rand() * 11, i % 2 ? '#40594a75' : '#566e6192')
  }
  // Reflections are broken into ripples of individual pigment, avoiding a
  // second fully sharp upside-down skyline.
  const copy = document.createElement('canvas')
  copy.width = canvas.width
  copy.height = canvas.height
  copy.getContext('2d').drawImage(canvas, 0, 0)
  c.globalCompositeOperation = 'destination-over'
  for (let x = -70; x < 1690; x += 8) {
    const y = 595 - 0.05 * Math.abs(x - 800) - 11 * Math.sin(0.009 * x)
    for (let i = 0; i < 57; i++) {
      c.globalAlpha = 0.53 * (1 - i / 57) * rand()
      const width = 13 + rand() * 26
      c.drawImage(
        copy,
        (x + 300) * K,
        (y - i * 3 - 9) * K,
        width * K,
        2.8 * K,
        x + rough(i * 0.45 + 7),
        y + 2.05 * i,
        width,
        2.2,
      )
    }
  }
  c.globalAlpha = 1
  c.globalCompositeOperation = 'source-over'
  for (let i = 0; i < 420; i++) {
    const x = 62 + rand() * 1465,
      y = 597 + rand() ** 1.46 * 107
    stroke(x, y, 8 + rand() ** 2 * 110, rand() * 1.6 + 0.33, i % 3 ? '#fef1d5cf' : '#496c6570')
  }
  const city = layer()
  // Keep the strongest brush lines on a separate plate for tracing.
  const img = c.getImageData(0, 0, canvas.width, canvas.height),
    p = img.data
  const linear = new Uint8Array(p.length / 4)
  for (let i = 0; i < linear.length; i++) {
    const k = i * 4
    linear[i] = 255 - ((255 - (p[k] + 2 * p[k + 1] + p[k + 2]) / 4) * p[k + 3]) / 255
  }
  const stride = canvas.width
  for (let i = stride + 1; i < linear.length - stride - 1; i++) {
    const y = linear[i]
    const diff = Math.max(
      0,
      linear[i - 1] + linear[i + 1] - y * 2,
      linear[i - stride] + linear[i + stride] - y * 2,
    )
    const k = i * 4
    p[k] = 66
    p[k + 1] = 57
    p[k + 2] = 40
    p[k + 3] = (diff * 1.7 + Math.max(0, 140 - y) * 1.23) * (0.76 + rand() * 0.24)
  }
  c.putImageData(img, 0, 0)
  return { hills, city, lines: layer() }
  function layer() {
    c.save()
    // Dry, irregular feathering at the edges of the picture.
    c.globalCompositeOperation = 'destination-in'
    const g = c.createLinearGradient(-300, 0, 1900, 0)
    for (const [n, a] of [
      [0, 0],
      [0.09, 0.16],
      [0.22, 1],
      [0.78, 1],
      [0.91, 0.16],
      [1, 0],
    ])
      g.addColorStop(n, 'rgba(0,0,0,' + a + ')')
    c.fillStyle = g
    c.fillRect(-300, 0, W, H)
    const feather = c.createLinearGradient(0, 120, 0, 740)
    for (const [n, a] of [
      [0, 0],
      [0.09, 1],
      [0.92, 1],
      [1, 0],
    ])
      feather.addColorStop(n, 'rgba(0,0,0,' + a + ')')
    c.fillStyle = feather
    c.fillRect(-300, 0, W, H)
    c.restore()
    const tile = document.createElement('canvas')
    tile.width = canvas.width
    tile.height = 620 * K
    tile.getContext('2d').drawImage(canvas, 0, -120 * K)
    return tile.toDataURL('image/webp', 0.93)
  }
}
