import { whiskers } from './robes.js'
import { acrobat, luggage, workCloth, lute, silkPicture } from './crafts.js'
import { harvest, flowers } from './basketry.js'
import { silkLamp } from './finishes.js'
import { oval } from './ornament.js'
import { wrap } from './kerchief.js'
import { Ink } from './ink.js'
const silk = '#fff0c7',
  bark = '#804321',
  gold = '#f5bc43',
  red = '#c1412b',
  black = '#322830'
export const garments = {
  scholar: ['#f3eedb', '#b3b9af'],
  florist: ['#eb806f', '#9c3841'],
  monk: ['#cf642c', '#f9bf4b'],
  angler: ['#507b88', '#385050'],
  runner: ['#bf3928', '#34445d'],
  herbalist: ['#589263', '#d9b160'],
  child: ['#e44735', '#f0b83c'],
  musician: ['#9e4e70', '#ecaa58'],
  farmer: ['#ae7c39', '#615237'],
  clerk: ['#357461', '#275748'],
  fan: ['#91bcb6', '#264c60'],
  light: ['#346878', '#da9c43'],
  teaMaster: ['#42796e', '#e6c481'],
  baker: ['#a35638', '#f4d699'],
  weaver: ['#7374a4', '#efa099'],
  potter: ['#315970', '#bf8856'],
  carpenter: ['#985334', '#3d5646'],
  juggler: ['#ce392e', '#ffce54'],
  doctor: ['#525389', '#ddb067'],
  pinwheel: ['#249c8b', '#ebc453'],
  teller: ['#356579', '#c6964f'],
  watchman: ['#464569', '#b44230'],
}
export function costume(b, job, portrait = false) {
  if (['scholar', 'traveller', 'doctor'].includes(job)) b.at(0, 0, 0, 0, 0.001, () => luggage(b, job))
  if (['baker', 'carpenter', 'potter', 'teaMaster'].includes(job)) {
    b.at(0, 0, 0, 0, 0.001, () => workCloth(b, job === 'teaMaster' || job === 'baker'))
    const apron = job === 'potter' ? '#a77450' : job === 'carpenter' ? '#556452' : '#efdcbd'
    b.quad(
      [0.043, 0.043, -0.038],
      [0.043, 0.043, 0.038],
      [0.026, 0.115, 0.035],
      [0.026, 0.115, -0.035],
      apron,
    )
    b.box(0.036, 0.081, 0, 0.004, 0.005, 0.072, '#c79356', false)
    if (job === 'carpenter') {
      for (let i = -1; i <= 1; i++) {
        const z = i * 0.028
        b.beam([-0.044, 0.055, z], [-0.115, 0.29 + 0.04 * i, z], 0.023, i ? '#be8441' : '#dda361', 0.021, 4)
      }
      for (const y of [0.12, 0.16]) b.box(-0.078, y, 0, 0.055, 0.013, 0.106, bark, false)
      b.box(-0.067, 0.141, 0.061, 0.01, 0.149, 0.012, silk)
      b.box(-0.026, 0.278, 0.061, 0.076, 0.012, 0.012, silk)
      for (let i = 0; i < 6; i++)
        b.line([-0.073, 0.16 + i * 0.018, 0.068], [-0.063, 0.16 + i * 0.018, 0.068], bark)
    }
  } else if (job === 'doctor' || job === 'teller') {
    whiskers(b, 0.005, 0.207, 0.032, job)
    b.beam([0, 0.228, 0], [0, 0.258, 0], 0.039, job === 'doctor' ? '#293746' : '#43555e', 0.033, 9)
    if (job === 'doctor') {
      b.line([-0.063, 0.163, 0.046], [-0.071, 0.14, 0.08], bark)
      oval(b, -0.071, 0.131, 0.08, 0.015, 0.016, 0.015, '#d69932')
      oval(b, -0.071, 0.102, 0.08, 0.024, 0.027, 0.024, '#e3a135')
      b.beam([-0.071, 0.115, 0.08], [-0.071, 0.121, 0.08], 0.017, red)
    } else {
      b.box(-0.031, 0.126, -0.039, 0.044, 0.018, 0.066, bark)
      for (let i = 0; i < 3; i++)
        b.box(-0.031, 0.137 + i * 0.012, -0.039, 0.048, 0.01, 0.068, i === 1 ? silk : '#345979', false)
    }
  } else if (job === 'weaver') {
    for (let i = 0; i < 3; i++) {
      const y = 0.101 + i * 0.028
      b.beam([-0.082, y, -0.051], [0.062, y, -0.072], 0.019, ['#339e8c', '#db7c70', silk][i], 0.019, 10)
      b.beam([-0.007, y, -0.062], [0.006, y, -0.064], 0.021, gold)
    }
  } else if (job === 'juggler') {
    b.at(0, 0, 0, 0, 0.001, acrobat)
  } else if (job === 'watchman') {
    b.at(0, 0, 0, 0, 0.001, () => {
      for (let j = 0; j < 20; j++) {
        const p = (k, r, y) => [r * Math.cos((k * Math.PI) / 10), y, r * Math.sin((k * Math.PI) / 10)]
        for (const [r, y, d, h, c] of [
          [8, 272, 36, 257, '#33445a'],
          [36, 257, 61, 243, '#293a53'],
          [61, 243, 64, 241, '#ba874d'],
        ]) {
          b.quad(p(j, r, y), p(j + 1, r, y), p(j + 1, d, h), p(j, d, h), c, j % 2 ? 0.91 : 1)
        }
        b.line(p(j, 64, 241), p(j + 1, 64, 241), black)
      }
      oval(b, 0, 272, 0, 9, 8, 9, red)
      b.beam([0, 156, 0], [0, 172, 0], 45, '#9d3d30', 31, 14)
      for (const s of [-1, 1]) {
        const p = (i, k) => [-31 - i * 11, 164 - i * 5 + k * (9 - 0.6 * i) + 4 * Math.sin(i), s * (7 + i * 4)]
        for (let i = 0; i < 5; i++) {
          b.quad(p(i, 1), p(i, -1), p(i + 1, -1), p(i + 1, 1), '#ac422c')
          b.line(p(i, 1), p(i + 1, 1), '#df8957')
        }
      }
    })
    b.box(-0.054, 0.094, -0.029, 0.038, 0.059, 0.047, bark)
  } else if (job === 'pinwheel') {
    b.ball(-0.005, 0.252, 0, 0.025, 0.026, 0.025, black)
    b.beam([-0.006, 0.239, 0], [-0.005, 0.25, 0], 0.026, red, 0.025)
    b.ball(-0.028, 0.25, 0, 0.014, 0.013, 0.014, red)
  } else if (job === 'monk') {
    // A patchwork mantle wraps one shoulder. The beads sit over its binding.
    const fold = (j, k) => {
      const t = (j * Math.PI) / 10,
        y = 0.132 - 0.034 * Math.sin(t)
      const r = k === 0 ? 0.037 : k === 1 ? 0.039 : 0.048
      return [0.92 * r * Math.cos(t), [y, y - 0.009, 0.044 + 0.012 * Math.cos(t)][k], r * Math.sin(t)]
    }
    for (let j = 0; j < 20; j++) {
      for (let k = 0; k < 2; k++)
        b.quad(
          fold(j, k),
          fold(j + 1, k),
          fold(j + 1, k + 1),
          fold(j, k + 1),
          k ? (j % 4 < 2 ? '#a44228' : '#af502d') : '#e6ad51',
        )
      if (j % 2 === 0) b.line(fold(j, 1), fold(j, 2), '#ca7640')
      b.line(fold(j, 2), fold(j + 1, 2), '#e59440')
    }
    for (let i = 0; i <= 16; i++) {
      const a = (Math.PI * i) / 16
      b.ball(
        0.042 * Math.sin(a),
        0.171 - 0.04 * Math.sin(a),
        0.037 * Math.cos(a),
        0.0048,
        0.0048,
        0.0048,
        i % 4 ? '#573026' : '#d49c47',
      )
    }
    b.beam([0.042, 0.131, 0], [0.042, 0.104, 0], 0.002, '#633121', 0.005)
  } else if (job === 'herbalist' || job === 'farmer') {
    b.at(0, 0, 0, 0, 0.001, () => harvest(b, job))
  } else if (job === 'angler') {
    b.at(0, 0, 0, 0, 0.001, () => harvest(b, job))
    const start = [0.099, 0.119, 0.042],
      tip = portrait ? [-0.139, 0.3, 0.076] : [-0.286, 0.409, 0.115]
    const x = tip[0] - 0.016
    b.beam(start, tip, 0.0043, bark, 0.0018)
    b.line(tip, [x, 0.219, tip[2]], '#564537')
    oval(b, x, 0.214, tip[2], 0.005, 0.012, 0.005, red)
    whiskers(b, 0.005, 0.207, 0.032, job)
  } else if (job === 'runner') {
    wrap(b)
    b.box(-0.056, 0.085, 0, 0.037, 0.074, 0.1, '#905432')
    b.beam([-0.058, 0.137, -0.058], [-0.058, 0.142, 0.058], 0.019, silk)
    b.beam([-0.058, 0.141, -0.008], [-0.058, 0.141, 0.008], 0.021, red)
    b.beam([0, 0.171, -0.037], [0.048, 0.103, 0.031], 0.008, bark)
  } else if (job === 'child') {
    for (const s of [-1, 1]) {
      b.ball(-0.003, 0.245, 0.038 * s, 0.023, 0.024, 0.022, black)
      b.ball(0.007, 0.239, 0.048 * s, 0.009, 0.01, 0.012, red)
    }
  } else if (job === 'musician') {
    b.at(0, 0, 0, 0, 0.001, lute)
  } else if (job === 'florist') {
    b.at(0, 0, 0, 0, 0.001, flowers)
  }
}
// These attachments pivot about the hand, independently of the footstep.
export function handProp(job) {
  if (!['light', 'child', 'fan'].includes(job)) return
  const b = new Ink()
  if (job === 'light') {
    b.beam([-0.01, 0, 0], [0.064, 0.029, 0], 0.005, bark)
    b.at(0.063, 0.007, 0, 0, 0.68, silkLamp)
  } else if (job === 'child') {
    b.beam([0, 0, 0], [0, 0.1, 0], 0.006, bark)
    b.beam([0, 0.089, -0.022], [0, 0.089, 0.022], 0.041, red, 0.041, 12)
    for (const s of [-1, 1]) {
      b.beam([0, 0.089, 0.022 * s], [0, 0.089, 0.024 * s], 0.034, silk, 0.034, 12)
      b.line([s * 0.039, 0.089, 0], [s * 0.058, 0.059, 0], bark)
      b.ball(s * 0.058, 0.059, 0, 0.009, 0.01, 0.009, gold)
    }
  } else {
    b.at(0, 0, 0, 0, 0.001, silkPicture)
  }
  const prop = b.build(job === 'light', false)
  prop.position.set(0.076, 0.14, 0.052)
  return prop
}
