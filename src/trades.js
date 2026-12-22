import { dyehouse } from './dyehouse.js'
import { windmill } from './windmill.js'
import { floor, roof } from './craft.js'
import { observatory } from './observatory.js'
import { ancestralHall } from './ancestralHalls.js'
import { roadsideInn } from './roadsideInns.js'
import { merchant } from './merchants.js'

function dyeShop(b, v, night) {
  b.part('base', () => b.box(0, 0.002, 0, 0.937, 0.078, 0.855, '#c7baa0', true, 4))
  b.at(0, 0.077, -0.122, 0, 1, () => floor(b, 0.753, 0.465, 0.468, true, '#fef0d3', '', night))
  b.at(0, 0, -0.063, 0, 1, () => roof(b, 0.541, 0.922, 0.765, 0.231, 0.63, '#43827d'))
  dyehouse(b, v)
}

export function trade(b, t, v, night) {
  if (t === 'gallery' || t === 'shrine') ancestralHall(b, t, v, night)
  else if (t === 'inn' || t === 'post') roadsideInn(b, t, v, night)
  else if (t === 'florist' || t === 'herbs') merchant(b, t, v, night)
  else if (t === 'dye') dyeShop(b, v, night)
  else if (t === 'stars') observatory(b, v, night)
  else if (t === 'windmill') windmill(b, v, night)
  else return false
  return true
}
