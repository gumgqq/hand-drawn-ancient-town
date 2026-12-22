// Brush details used by the offline painter. Keep the landscape, the
// masonry and the people on the same sheet as the moving ferry.
export function quays(c, rand, line, path, stroke, wash) {
  const ink = '#463526',
    shade = '#70452d',
    gold = '#d8ac60',
    scarlet = '#b44129'
  function oval(x, y, a, b, color, angle = 0) {
    c.beginPath()
    c.ellipse(x, y, a, b, angle, 0, 2 * Math.PI)
    c.fillStyle = color
    c.fill()
  }
  function lantern(x, y, r) {
    line(x, y - r * 3, x, y + r * 2.8, ink, r * 0.21)
    oval(x, y, r, r * 1.32, '#742d24')
    oval(x - 0.45, y, r * 0.95, r * 1.17, scarlet)
    oval(x - r * 0.33, y - r * 0.23, r * 0.44, r * 0.91, '#df6833')
    for (const j of [-1, 1]) {
      line(x - r * 0.57, y + j * r, x + r * 0.57, y + j * r, gold, 0.91)
      line(x + 0.61 * j, y + r * 1.48, x + j * 0.84, y + r * 2.76, scarlet, 0.73)
    }
  }
  // Receding galleries. Distinct roof silhouettes, tile ribs, lattice
  // screens and stepped bracket sets break up the distant skyline.
  function hall(x, y, w, levels, opacity) {
    c.save()
    c.globalAlpha = opacity
    c.translate(x, y)
    c.scale(w / 100, w / 100)
    for (let tier = 0; tier < levels; tier++) {
      c.save()
      c.translate(0, -tier * 36)
      const width = 39 - tier * 4
      path(
        [
          [-width, 0],
          [width, 0],
          [width, -27],
          [-width, -27],
        ],
        '#6b3c27',
      )
      for (let j = -3; j <= 3; j++) {
        const a = (j * width) / 3.58
        line(a, -3, a, -25, ink, 7.7)
        for (let u = -2; u <= 2; u += 2) line(a + u, -18, a + u, -8, j % 2 ? '#e7bd77' : '#d58445', 1.56)
        line(a, -24, a, -1, '#41281d', 0.79)
        line(a - 4, -18, a + 4, -18, gold, 0.87)
        line(a - 3, -13, a + 3, -13, ink, 0.81)
        const post = a - width / 7.16
        line(post, -1, post, -23, scarlet, 1.86)
        for (let l = 0; l < 3; l++)
          line(post - 1 - l, -22 - 1.35 * l, post + 1 + l, -22 - 1.35 * l, l === 0 ? gold : '#345555', 1.38)
      }
      for (let i = -9; i <= 9; i++) line((i * width) / 9, -1, (i * width) / 9, -7, '#803927', 1.3)
      for (const d of [-6, -2]) line(-width - 2, d, width + 2, d, gold, 1.53)
      const w = width + 11
      function roof(u, t) {
        return [
          u * (w - t * width * 0.46),
          -26 - 16 * t - 2 * Math.sin(t * Math.PI) - 9 * u ** 6 * (1 - t) - 2.5 * u ** 12,
        ]
      }
      for (let j = -21; j < 21; j++) {
        const a = j / 21,
          b = (j + 1) / 21
        path(
          [roof(a, 0), roof(a, 1), roof(b, 1), roof(b, 0)],
          ['#364f4e', '#465759', '#5b6460'][(j + 21) % 3],
        )
        line(...roof(a, 0), ...roof(a, 1), '#d6ccaf9a', 0.61)
      }
      for (const t of [0, 1]) {
        const edge = Array.from({ length: 41 }, (_, i) => roof((i - 20) / 20, t))
        path(edge, ink, 2.6)
        path(
          edge.map(([a, b]) => [a, b - 0.76]),
          gold,
          0.84,
        )
      }
      for (const s of [-1, 1]) {
        const [a, b] = roof(s, 1)
        path(
          [
            [a - s * 4, b],
            [a + s * 4, b - 5],
            [a + s * 2, b - 9],
            [a - s, b],
          ],
          shade,
        )
        if (tier === 0) lantern(s * (width - 5), -12, 2.88)
      }
      c.restore()
    }
    c.restore()
  }
  // Each skyline belongs to a slope. The far trees sit behind the roof,
  // the nearer brush breaks up the plinth and the rock face fades into mist.
  function grove(stamp) {
    function pine(x, y, h) {
      const lean = (rand() - 0.5) * h * 0.18
      line(x, y, x + lean, y - h, '#233f3d9a', 0.84)
      for (let k = 0; k < 7; k++) {
        const a = k * 0.123,
          u = x + lean * (1 - a),
          v = y - h + a * h,
          r = (0.045 + a * 0.19) * h
        path(
          [
            [u, v],
            [u - r, v + h * 0.21],
            [u, v + h * 0.08],
            [u + r, v + h * 0.17],
          ],
          k % 2 ? '#244c43ac' : '#45665bca',
        )
      }
    }
    function slope(x, y, w, opacity, buildings) {
      const sign = Math.sin(x) > 0 ? 1 : -1
      // Keep the cliff hatching above the distant waterline, including
      // where it is visible through the bridge arch.
      const depth = Math.min(w, 470 - y)
      const ledge = (d) => {
        const side = sign * d
        const run = Math.max(0, Math.abs(side) - 0.25)
        return (
          y +
          depth * run * (side > 0 ? 1.05 : 0.55) +
          run * (12 * Math.sin(21 * d) + 6 * Math.cos(70 * d)) +
          1.7 * Math.sin(18 * d) +
          1.1 * Math.cos(29 * d)
        )
      }
      const rock = Array.from({ length: 121 }, (_, i) => {
        const d = i / 60 - 1
        return [x + w * d, ledge(d) + rand() * 3]
      })
      c.save()
      c.globalAlpha = opacity
      const colour = c.createLinearGradient(0, y, 0, y + depth * 0.94)
      colour.addColorStop(0, '#526f67')
      colour.addColorStop(0.43, '#5c7b6fd8')
      colour.addColorStop(1, '#78908000')
      path([...rock, [x + w, y + depth], [x - w, y + depth]], colour)
      for (const [u, v] of rock) {
        const length = Math.max(0, Math.min(9 + rand() ** 2 * 40, 475 - v))
        wash(u, v + length * 0.55, 4 + rand() * 5, length, '#244d451a')
        line(u, v, u + (u - x) * 0.14, v + length, rand() > 0.45 ? '#d6bf8974' : '#173e3c64', rand() + 0.36)
        stroke(u, v + rand() * 5, 2 + rand() * 6, 1.6, '#c4c298b5')
      }
      for (let j = 0; j < 48; j++) {
        const d = sign * ([-0.39, -0.71, 0.31, 0.49][j % 4] + rand() * 0.21 - 0.105)
        pine(x + w * d, ledge(d) + rand() * 8, w * (0.07 + rand() ** 2 * 0.24))
      }
      c.restore()
      buildings()
      c.save()
      c.globalAlpha = opacity
      for (let j = 0; j < 42; j++) {
        const d = rand() * 1.64 - 0.82,
          u = x + d * w,
          v = ledge(d) + rand() * 13
        const r = 4 + rand() * 5
        wash(u, v, r * 1.8, r * 1.7, '#254f48af')
        for (let k = 0; k < 12; k++) {
          const a = rand() * Math.PI * 2
          oval(
            u + Math.cos(a) * r,
            v + Math.sin(a) * r,
            1 + rand() * 3,
            1 + rand() * 2,
            Math.sin(a) < -0.51 ? '#a5ac7bbb' : '#30544877',
            a,
          )
        }
      }
      wash(x + sign * 14, y + w * 0.61, w * 1.45, w * 0.26, '#f9edd497')
      c.restore()
    }
    slope(90, 379, 121, 0.41, () => hall(90, 380, 48, 1, 0.41))
    slope(301, 361, 101, 0.29, () => hall(301, 362, 40, 1, 0.36))
    slope(1308, 332, 136, 0.36, () => {
      stamp('tower', 1289, 334, 31, 0.52)
      stamp('hall', 1327, 335, 34, 0.5)
    })
    slope(1543, 399, 132, 0.51, () => hall(1543, 400, 53, 2, 0.52))
    slope(607, 440, 124, 0.64, () => hall(607, 441, 64, 2, 0.54))
    slope(961, 435, 112, 0.62, () => hall(961, 437, 68, 1, 0.52))
    for (let j = 0; j < 70; j++) {
      const x = 60 + rand() * 1500,
        y = 308 + rand() * 120
      stroke(x, y, 18 + rand() * 115, 0.5 + rand() * 2, '#f9f0d172')
    }
  }
  function banks() {
    hall(236, 541, 135, 2, 0.99)
    hall(1392, 545, 127, 2, 0.99)
    for (const [x, y, s] of [
      [551, 519, 1],
      [996, 516, -1],
      [289, 526, -1],
      [1303, 521, 1],
    ]) {
      line(x, y - 27, x, y + 49, ink, 2.6)
      line(x - 1, y - 26, x - 1, y + 45, gold, 1)
      line(x - 4 * s, y - 21, x + 25 * s, y - 26, ink, 2)
      lantern(x + 17 * s, y - 12, 5.6)
      path(
        [
          [x + 2 * s, y - 19],
          [x + 8 * s, y - 21],
          [x + 9 * s, y + 14],
          [x + 5 * s, y + 10],
          [x + 1 * s, y + 15],
        ],
        scarlet,
      )
      for (let j = 0; j < 4; j++) line(x + 3 * s, y - 15 + j * 5, x + 7 * s, y - 14 + j * 5, gold, 1.52)
    }
    for (const [x, y, dir] of [
      [352, 593, -1],
      [992, 588, 1],
      [1254, 586, 1],
      [174, 574, -1],
    ]) {
      for (let j = 0; j < 4; j++) {
        const w = x + dir * j * 15
        line(w, y, w, y - 14, ink, 3)
        line(w - 1, y, w - 1, y - 12, '#c4a16e', 1)
        if (j < 3) {
          line(w, y - 10, w + dir * 15, y - 10, shade, 2)
          line(w, y - 5, w + dir * 15, y - 5, shade, 1.6)
        }
      }
    }
  }
  return { grove, banks }
}
