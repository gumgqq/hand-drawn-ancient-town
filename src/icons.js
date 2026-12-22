import { streetside } from './shops.js'
import { land, SNOW } from './land.js'
import { types } from './world.js'

// Fixed cell order in assets/looks.png, independent of tab and section order.
// Each group of three depicts one item. The final extra cell is the snow-covered cypress.
const atlas = [
  'palace gate sentry wall arch courtHall drum bell tower hall',
  'home court silk tea wine fruit bun stage academy library',
  'lodge temple pavilion kiln mill granary beacon shipyard customs fish dock garden',
  'inn herbs dye florist post stars fishing windmill shrine gallery',
  'lotus rice hedge willow peach pine bamboo elm rock',
  'maple ginkgo plum cedar osmanthus crabapple wisteria banana reeds peony',
  'camellia chrysanthemum narcissus loquat',
  ...Object.keys(streetside),
]
  .join(' ')
  .split(' ')

export function lookCell(t, look, kind = land.kind) {
  if (t === 'cedar' && look === 2 && kind === SNOW) return atlas.length * 3
  const index = atlas.indexOf(t)
  return index < 0 ? -1 : index * 3 + (look ?? 0)
}

const art = {}
export async function loadArt() {
  await Promise.all(
    ['houses', 'grove', 'bazaar', 'landmarks', 'royal', 'looks', 'roads', 'theatre'].map((name) => {
      const img = new Image()
      art[name] = img
      img.src = './assets/' + name + (name === 'theatre' ? '.webp' : '.png')
      return img.decode()
    }),
  )
}

export function icon(t, look = null) {
  const canvas = document.createElement('canvas'),
    c = canvas.getContext('2d')
  const cell = lookCell(t, look)
  const [f, x, y, w, h] =
    t === 'stage'
      ? ['theatre', (look ?? 0) * 336, 0, 336, 264]
      : t === 'lane'
        ? ['roads', ((look ?? 0) % 3) * 168, Math.floor((look ?? 0) / 3) * 132, 168, 132]
        : cell >= 0 && (look !== null || !types[t][2])
          ? ['looks', (cell % 15) * 168, Math.floor(cell / 15) * 132, 168, 132]
          : types[t].slice(2)
  canvas.width = 206
  canvas.height = 151
  const k = Math.min(205 / w, 149 / h)
  c.drawImage(art[f], x, y, w, h, 103 - (w * k) / 2, 150 - h * k, w * k, h * k)
  canvas.setAttribute('aria-hidden', 'true')
  return canvas
}
