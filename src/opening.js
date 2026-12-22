import { boatman, ferryX } from './openingFerry.js'
import { auspiciousCranes, cloudBanks } from './courtArt.js'
// Coordinates stay on the same sheet as art/paint-opening.js. The bleed
// keeps the riverbanks continuous on widescreen displays.
const sheet = [-300, 120, 2200, 620]
const { sin, cos, PI, abs, min, max } = Math
function ease(start, end, t) {
  const u = min(1, max(0, (t - start) / (end - start)))
  return u * u * (3 - 2 * u)
}

// Each point of the paper gets a time of first contact with the brush.
// Trace the arch from left to right, then branch out along both quays
// and climb each skyline. Colour spreads across the dry outlines later.
export function brushTimes(x, y) {
  const rough =
    0.045 * sin(0.057 * x + 0.09 * y) + 0.022 * cos(0.173 * y - 0.11 * x) + 0.02 * sin(x * 5.1 + y * 9.7)
  const ridge = 0.05 + min(abs(x - 270), abs(x - 1330)) * 0.00086 + (y - 170) * 0.00054 + rough
  const u = min(1, max(0, (x - 579) / 405))
  const arch = 0.36 + 0.81 * u + 0.0039 * abs(y - 565 + sin(u * PI) * 95 + 10 * u)
  const roofs = min(0.76 + abs(x - 468) * 0.00168, 1.04 + abs(x - 1070) * 0.00168) + abs(555 - y) * 0.0024
  const ink = min(roofs, arch + abs(x - (579 + 405 * u)) * 0.0075) + rough * 0.68
  const wash = 0.83 + ink * 1.05 + 0.1 * sin(x * 0.025 + y * 0.019) + rough * 1.6
  return [max(0, ridge), ink, max(ink + 0.5, wash)]
}

function buffer(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}

function plates(images) {
  const [left, top, width, height] = sheet
  const resolution = images[0].naturalWidth / width
  const paper = buffer(images[0].naturalWidth, images[0].naturalHeight)
  paper.scale(resolution, resolution)
  const w = width / 4,
    h = height / 4
  const mask = buffer(w, h)
  const pixels = mask.createImageData(w, h)
  const steps = images.map(() => new Float32Array(w * h))
  const first = images.map(() => Infinity),
    last = images.map(() => 0)
  for (let i = 0; i < w * h; i++) {
    const times = brushTimes(left + (i % w) * 4 + 2, top + Math.floor(i / w) * 4 + 2)
    for (let j = 0; j < 3; j++) {
      steps[j][i] = times[j]
      first[j] = min(first[j], times[j])
      last[j] = max(last[j], times[j])
    }
  }
  // Only the soft edge needs recomputing. Keep the underlying image at
  // full drawing resolution, even on the lowest resolution mask.
  return (c, index, t, softness) => {
    const times = steps[index],
      image = images[index]
    if (t <= first[index]) return
    if (t >= last[index] + softness) return c.drawImage(image, ...sheet)
    for (let i = 0; i < times.length; i++) {
      const amount = ease(0, softness, t - times[i])
      pixels.data[4 * i + 3] = 255 * amount
    }
    mask.putImageData(pixels, 0, 0)
    paper.globalCompositeOperation = 'copy'
    paper.drawImage(image, 0, 0, width, height)
    paper.globalCompositeOperation = 'destination-in'
    paper.drawImage(mask.canvas, 0, 0, width, height)
    c.drawImage(paper.canvas, ...sheet)
  }
}

// The two hand-drawn contours briefly run ahead of the engraved masonry.
function archStroke(c, t, inner) {
  const progress = min(1, (t - (inner ? 0.56 : 0.29)) / 0.82)
  if (progress <= 0 || t >= 2.1) return
  c.save()
  c.lineCap = 'round'
  c.strokeStyle = '#4a3928'
  c.globalAlpha = 0.82 * (1 - ease(1.12, 2.1, t))
  let lastX = inner ? 638 : 579,
    lastY = inner ? 598 : 565
  for (let n = 0; n < progress * 110; n++) {
    const u = min((n + 1) / 110, progress)
    const x = inner ? 638 + 285 * u : 579 + 405 * u
    const y = inner ? 598 - 107 * sin(PI * u) ** 0.59 - 10 * u : 565 - 95 * sin(PI * u) - 10 * u
    c.lineWidth = 0.7 + sin(u * PI) ** 0.6 * (1.6 + 0.59 * sin(16 * u))
    c.beginPath()
    c.moveTo(lastX, lastY)
    lastX = x
    lastY = y + 0.36 * sin(u * 98)
    c.lineTo(x, lastY)
    c.stroke()
  }
  c.restore()
}

function sky(c, t) {
  c.save()
  c.globalAlpha = ease(0.05, 1.2, t)
  cloudBanks(c, 3 * t)
  const sun = c.createLinearGradient(0, 191, 0, 304)
  sun.addColorStop(0, '#ffcd7de8')
  sun.addColorStop(1, '#f5bc6d63')
  c.fillStyle = sun
  c.beginPath()
  c.arc(1118, 263 - 11 * ease(0, 2.8, t), 50, 0, PI * 2)
  c.fill()
  c.restore()
}

function boat(c, t) {
  if (t < 1.65) return
  c.save()
  c.globalAlpha = ease(1.65, 2.44, t)
  c.translate(ferryX(t), 661 - 3 * t + sin(t * 3))
  c.lineJoin = c.lineCap = 'round'
  function draw(d, fill, stroke, width = 1) {
    const shape = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(shape)
    }
    if (stroke) {
      c.strokeStyle = stroke
      c.lineWidth = width
      c.stroke(shape)
    }
  }
  for (let i = 0; i < 25; i++) {
    const x = sin(7.45 * i) * (70 + i) + i * 2.4 + sin(t * 2 + i) * 7
    c.fillStyle = i % 3 === 1 ? '#fff8dcab' : '#354a464a'
    const y = 1 + (i % 8) * 1.81
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + 8, y + sin(i + t) * 2.6, x + 17 + 16 * cos(i * 1.5 + t), y)
    c.quadraticCurveTo(x + 7, y + 1.7 + sin(i + t) * 1.3, x, y)
    c.fill()
  }
  draw('M-86 -16 Q-31 -4 76 -13 L60 0 Q-31 4 -72 -3 Z', '#4f3c29', '#392d20', 1.6)
  draw('M-80 -12 Q-20 -1 71 -10', null, '#c1894c', 1.7)
  draw('M-52 -11 Q-51 -40 -34 -39 L-1 -38 Q13 -36 14 -10 Q-23 -7 -52 -11', '#70543d', '#483325', 1.4)
  draw('M-52 -11 Q-48 -36 -38 -38 Q-23 -37 -25 -9Z', '#3a3529', '#9b764e', 1.6)
  draw(
    'M-35 -38 Q-18 -37 -18 -10 M-25 -38 Q-9 -37 -8 -10 M-14 -38 Q2 -37 2 -10 M-4 -38 Q10 -37 12 -10',
    null,
    '#c2985f',
    1.15,
  )
  for (let j = 0; j < 9; j++) {
    const y = -34 + j * 2.51
    draw(
      'M-26 ' + y + ' Q-9 ' + (y + 1.72) + ' ' + (6 + j * 0.8) + ' ' + (y - 0.24),
      null,
      j % 2 ? '#bc926377' : '#38281e77',
      0.68,
    )
  }
  for (let j = 0; j < 6; j++) draw('M' + (-69 + j * 22) + ' -10 l4 6', null, '#ad845c', 0.97)
  draw('M-63 -14 L-63 -27 Q-61 -32 -57 -29 L-57 -13Z', '#af492a', '#6e3929')
  boatman(c, t)
  c.restore()
}

function vignette(canvas, images) {
  const c = canvas.getContext('2d')
  const paint = plates(images)
  return (t) => {
    const ratio = min(devicePixelRatio, 1.75, Math.sqrt(3100000 / (innerWidth * innerHeight)))
    const w = Math.round(innerWidth * ratio),
      h = Math.round(innerHeight * ratio)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    const scale = min(w / 840, h / 900)
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, w, h)
    c.setTransform(scale, 0, 0, scale, w / 2 - 800 * scale, h / 2 - 450 * scale)
    sky(c, t)
    paint(c, 0, t, 0.57)
    auspiciousCranes(c, t, h / scale)
    c.globalAlpha = 1 - 0.91 * ease(1.72, 3.36, t)
    paint(c, 1, t, 0.124)
    c.globalAlpha = 1
    archStroke(c, t, false)
    archStroke(c, t, true)
    paint(c, 2, t, 0.48)
    boat(c, t)
  }
}

async function readPlate(name) {
  const image = new Image()
  image.src = './assets/opening-' + name + '.webp'
  await image.decode()
  return image
}

const paintDuration = 3.55
const entryDuration = 1.35

// Loading the town and painting the prologue run concurrently. The game
// clock and input only start after the actual 3D view has been revealed.
export function startOpening(cover) {
  const canvas = cover.querySelector('canvas')
  const skip = cover.querySelector('button')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const title = cover.querySelectorAll('h1 span')
  let draw, reveal, previous, frameId, deadline, resolve, painted
  let elapsed = 0.18,
    ended = false,
    entered = false,
    lastStroke = 0
  const done = new Promise((r) => {
    resolve = r
  })
  // Give the first landscape a chance to reach the screen before WebGL
  // compiles its shaders. Loading, skipping or hiding the window must
  // never depend on receiving an animation frame.
  const firstPaint = new Promise((r) => {
    painted = r
  })
  const fallback = setTimeout(ready, 950)
  function ready() {
    if (!painted) return
    clearTimeout(fallback)
    painted()
    painted = null
  }
  function letter(t) {
    title.forEach((node, i) => {
      const start = (i * 0.78) / Math.max(1, title.length - 1)
      const tip = 1 - ease(0.05 + start, 0.72 + start, t)
      node.style.setProperty('--tip', tip * 76 + '%')
    })
    cover.style.setProperty('--flora', ease(0.65, 2.4, t))
  }
  function stop() {
    if (ended) return
    ended = true
    cancelAnimationFrame(frameId)
    clearTimeout(deadline)
    skip.hidden = true
    skip.removeEventListener('click', stop)
    document.removeEventListener('keydown', key)
    document.removeEventListener('visibilitychange', visibility)
    motion.removeEventListener('change', stop)
    letter(2)
    draw = null
    ready()
    resolve()
  }
  function key(event) {
    if (!['Escape', 'Enter', ' '].includes(event.key)) return
    event.preventDefault()
    stop()
  }
  function visibility() {
    if (document.hidden) stop()
  }
  function fail(error) {
    console.warn('开场动画未能播放，直接入城', error)
    stop()
  }
  function frame(now) {
    try {
      if (previous === undefined) previous = now
      const dt = now - previous
      if (dt >= 30) {
        // A large saved town may interrupt animation while meshes compile.
        // Keep the first brush strokes visible even on a slow first launch.
        elapsed += min(0.12, dt / 1000)
        previous = now
        if (!entered) {
          if (elapsed >= 0.68) ready()
          letter(elapsed)
          draw(elapsed)
          if (elapsed >= paintDuration && reveal) {
            entered = true
            lastStroke = elapsed
            elapsed = 0
          }
        }
        if (entered) {
          if (elapsed >= entryDuration) return stop()
          if (elapsed > 0 && elapsed < 0.46) draw(lastStroke + elapsed)
          cover.style.opacity = 1 - ease(0, 0.46, elapsed)
          reveal(max(0, (elapsed - 0.24) / (entryDuration - 0.24)))
        }
      }
      frameId = requestAnimationFrame(frame)
    } catch (e) {
      fail(e)
    }
  }
  if (motion.matches || document.hidden) stop()
  else {
    skip.hidden = false
    skip.addEventListener('click', stop)
    document.addEventListener('keydown', key)
    document.addEventListener('visibilitychange', visibility)
    motion.addEventListener('change', stop)
    letter(elapsed)
    Promise.all(['hills', 'lines', 'city'].map(readPlate))
      .then((images) => {
        if (ended) return
        draw = vignette(canvas, images)
        draw(elapsed)
        // The paper can still brighten on the compositor while the first
        // meshes are being built on the main thread.
        canvas.animate([{ opacity: 0.14 }, { opacity: 1 }], 1020)
        frameId = requestAnimationFrame(frame)
      })
      .catch(fail)
  }
  return {
    stop,
    firstPaint,
    async finish(show) {
      if (!ended) {
        reveal = show
        deadline = setTimeout(stop, 7400)
        await done
        if (entered) reveal(1)
      }
      cover.hidden = true
      cover.style.opacity = ''
      canvas.width = canvas.height = 1
      return entered && !motion.matches
    },
  }
}
