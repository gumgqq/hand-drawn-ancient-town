// Bundle for a browser as with paint-looks.js. The transparent sheet uses
// the same meshes, hanging ornaments and colours as the ten street displays.
import { painter } from './paint-looks.js'
import { festivals } from '../src/festivalCalendar.js'
import { booth, bowl, hanging, stream } from '../src/festivalBooth.js'

export function paintFestivals() {
  const width = 200,
    height = 164
  const sheet = document.createElement('canvas')
  sheet.width = width * 5
  sheet.height = height * 2
  const ctx = sheet.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const brush = painter(width, height)
  try {
    for (const [index, { id }] of festivals.entries()) {
      const image = brush.draw(
        (b) => {
          b.at(0, 0, 0, 0, 0.001, () => booth(b, id))
          if (id === 'shangsi') {
            const [x, , z] = stream(0.45)
            b.at(x * 0.001, 0.212, z * 0.001, 0, 0.001, () => bowl(b, 0, 0, '#ebd3ac'))
          } else b.at(0, 0.822, 0, 0, 0.001, () => hanging(b, id))
        },
        0,
        'capital',
        0.22,
        0.225,
      )
      ctx.drawImage(image, (index % 5) * width, Math.floor(index / 5) * height, width, height)
    }
    return sheet.toDataURL('image/png')
  } finally {
    brush.dispose()
  }
}
