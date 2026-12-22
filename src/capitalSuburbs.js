import { bounds, land } from './land.js'
import { occupant } from './world.js'

// Suburbs grow from the public streets at ±2. Keep streets, households
// and their gardens together rather than scattering isolated buildings.
// The shared put() still enforces banks, summits and local plant species.
export function capitalSuburbs(city, m, put) {
  const at = (x, r, t, extra) => {
    if (t !== '-' && !occupant(m, x, r)) put(x, r, t, extra)
  }
  const row = (x, r, list, extra) => {
    for (const t of list.split(' ')) at(x++, r, t, extra)
  }
  const column = (x, r, list, extra) => {
    for (const t of list.split(' ')) at(x, r++, t, extra)
  }
  // Each corner is a right-angle turn, including short offsets along
  // a bank. Intersections keep the surface of the first, larger road.
  function road(look, [x, r], ...turns) {
    at(x, r, 'lane', { look })
    for (const [u, v] of turns) {
      while (x !== u || r !== v) {
        if (x !== u) x += Math.sign(u - x)
        else r += Math.sign(v - r)
        at(x, r, 'lane', { look })
      }
    }
  }
  // A common homestead pattern with a working yard, orchard and store.
  function farm(x, r, crop) {
    row(x, r, 'home home - granary', { look: 1 })
    row(x, r + 1, 'peach - ' + crop + ' ' + crop)
    row(x, r + 2, crop + ' ' + crop + ' ' + crop)
  }
  const sides = [-1, 1]
  if (city === 'linan') {
    // A lakeside walk, stepped hillside shrines and the quieter north
    // bank. The eastern landings serve dyers, silk merchants and farms.
    road(4, [-19, -3], [-19, -6], [-15, -6])
    road(8, [-19, -6], [-21, -6], [-21, -10])
    road(4, [-21, 3], [-21, 5], [-17, 5])
    road(8, [-21, 5], [-22, 5], [-22, 15], [-18, 15])
    row(-23, -3, 'lotus willow gallery - - lotus willow')
    row(-23, 3, 'willow reeds - lotus gallery willow')
    row(-22, -8, 'bamboo - osmanthus tea')
    row(-22, -11, 'bamboo temple rock')
    row(-19, -7, 'camellia garden pavilion')
    row(-21, 6, 'pavilion bamboo loquat - osmanthus')
    road(1, [18, -3], [18, -12], [19, -12], [19, -18], [8, -18], [8, -22])
    road(3, [8, -18], [-4, -18], [-4, -20], [-9, -20])
    road(3, [19, -15], [23, -15])
    road(5, [21, -3], [21, -7], [18, -7])
    road(1, [18, 3], [18, 7], [23, 7])
    row(16, -3, 'silk silk - dock dock - willow dye')
    row(16, 3, 'fish tea - dock dock willow gallery reeds')
    at(20, -1, 'pier', { level: 1 })
    at(19, 1, 'pier', { level: 0 })
    column(17, -10, 'osmanthus home home tea silk home inn')
    column(19, -11, 'dye bamboo home home - fruit bun tea')
    column(22, -8, 'loquat home home dye bamboo')
    row(19, 6, 'home home herbs bamboo -')
    row(17, 8, 'willow granary home home bamboo rice rice')
    row(9, -17, 'garden tea home home loquat - post inn peach')
    row(8, -19, '- bamboo academy library osmanthus')
    row(-8, -21, 'pavilion bamboo garden plum')
    farm(1, -22, 'rice')
    farm(13, -22, 'rice')
    farm(20, -14, 'rice')
    // The western footpath descends from the terrace of the Six
    // Harmonies Pagoda towards orchards above the bend in the river.
    road(8, [-9, 9], [-9, 17], [-13, 17], [-13, 18])
    row(-15, 16, 'bamboo rock temple - bamboo')
    row(-15, 18, 'osmanthus home - tea peach')
    row(-13, 19, 'pavilion peach peach')
    row(-8, 16, 'rock bamboo camellia - osmanthus')
    row(-21, 13, 'bamboo tea home bamboo')
    row(-20, 14, 'peach peach loquat')
    row(-22, -13, 'bamboo rock camellia')
    row(-10, -18, 'bamboo bamboo rock')
    row(-16, -18, 'rock bamboo osmanthus')
    if (land.estuary) {
      // Orchards and small holdings across the tideway. Set the taller
      // buildings back from the water to keep the line of the tide clear.
      row(4, 23, 'bamboo peach peach - loquat osmanthus')
      row(5, 24, 'home home peach granary rice rice')
      row(6, 25, 'bamboo - rice rice rice')
      row(12, 22, 'bamboo willow - loquat peach - willow osmanthus bamboo')
      row(13, 23, 'rice rice granary home osmanthus home bamboo')
      row(13, 24, 'rice rice rice - bamboo peach')
      row(21, 24, 'loquat peach peach pavilion bamboo')
      row(17, 9, 'willow - gallery - willow osmanthus')
    } else {
      row(11, 20, 'peach peach - loquat')
      row(10, 21, 'loquat osmanthus bamboo')
      row(17, 19, 'bamboo osmanthus peach peach')
    }
  } else if (city === 'changan') {
    // The broad southern approach mirrors the inner avenue. Side roads
    // lead to relay inns, merchants' yards and orchards outside the wards.
    road(0, [0, 17], [0, 24])
    road(3, [0, -17], [0, -23])
    road(4, [13, 17], [13, 18])
    for (const s of sides) {
      const x = 19 * s
      road(3, [x, -3], [x, -18], [0, -18])
      road(3, [x, 3], [x, 19], [0, 19])
      road(3, [x, -6], [23 * s, -6])
      road(3, [x, 8], [23 * s, 8])
      road(3, [s, 17], [s, 23])
      for (const r of [17, 18, 20, 22, 24]) at(2 * s, r, 'elm')
      for (const r of [-15, -12, -9, -5, 5, 10, 13, 16]) at(18 * s, r, 'elm')
      for (const u of [4, 7, 10, 13, 16]) at(s * u, -19, 'pine')
      column(s * 20, -12, 'post court home home - elm - inn wine tea')
      column(s * 20, 3, 'tea silk home home elm - granary granary')
      row(x < 0 ? -23 : 21, -7, 'court home home', { look: 0 })
      row(x < 0 ? -23 : 21, 7, 'home home fruit', { look: 0 })
      farm(x < 0 ? -15 : 12, 20, 'peach')
    }
    row(-8, 20, 'post inn wine - elm')
    row(4, 20, 'elm - tea fruit bun')
    row(-13, -20, 'plum garden pavilion - plum')
    row(6, -20, 'pine shrine pine')
    row(-23, -5, 'herbs silk silk')
    row(21, -5, 'home tea inn')
    row(-23, 9, 'kiln - court')
    row(21, 9, 'peach garden pavilion')
    row(-23, 1, 'herbs bun tea')
    row(20, -1, 'silk tea post')
    row(4, 18, 'elm elm - pavilion garden')
    row(-6, 18, 'shrine pine pine')
    row(-23, -13, 'elm plum home')
    row(21, 13, 'peach - plum')
  } else if (city === 'kaifeng') {
    // A row of freight quays east of the walls. The northern towpath
    // runs behind the sheds, the southern one through a night market.
    road(5, [19, -3], [19, -6], [23, -6])
    road(1, [19, -6], [19, -18], [0, -18], [0, -17])
    road(7, [18, 3], [18, 6], [23, 6])
    road(1, [18, 6], [18, 18], [-18, 18], [-18, 3])
    road(3, [0, 17], [0, 24])
    road(3, [-18, 10], [-22, 10])
    road(4, [-20, -3], [-20, -12], [-16, -12])
    road(4, [-20, -6], [-17, -6])
    road(3, [-20, -12], [-20, -16], [-18, -16], [-18, -19], [-6, -19], [-6, -18], [0, -18])
    road(3, [-15, -19], [-15, -22])
    row(17, -3, 'dock dock - dock dock shipyard willow fish')
    row(17, 3, 'wine - tea fish dock dock fruit willow')
    for (const [x, r] of [
      [17, -1],
      [21, -1],
      [22, 1],
      [-21, 1],
    ])
      at(x, r, 'pier', { level: 1 })
    row(17, -5, 'granary granary - home home inn post')
    row(19, 5, 'wine tea stage bun fruit')
    row(17, 7, 'elm - silk home home herbs')
    column(18, -13, 'elm home home granary post - court')
    column(20, -14, 'inn tea kiln - elm home home')
    column(19, 9, 'court silk home home - elm inn post')
    row(5, -19, 'pine court home home inn - granary granary')
    row(11, -17, 'tea home home elm post')
    row(-23, -3, 'willow tea lotus - wine willow gallery')
    column(-21, -10, 'garden pavilion - gallery peach florist tea')
    column(-19, -10, 'elm gallery pavilion peach')
    row(-19, -5, 'plum bamboo garden')
    row(-22, 3, 'willow dock fish tea - inn')
    column(-19, 5, 'granary home home - elm - post wine')
    row(-22, 9, 'home home granary')
    row(-8, 19, 'shrine elm home home - tea post')
    row(1, 19, 'elm wine inn post elm')
    column(-1, 20, 'elm home home elm')
    farm(-15, 19, 'peach')
    farm(14, 19, 'crabapple')
    farm(-19, -22, 'plum')
    row(-13, -20, 'elm garden pavilion - peach peach')
    row(-6, -19, 'inn tea bun - elm')
    column(-21, -16, 'elm home home tea')
    row(-4, -17, 'granary home post')
    row(7, 19, 'elm garden pavilion - bamboo')
    row(8, 23, 'peach elm peach')
  } else if (city === 'shuntian') {
    // The north road turns west into the lake gardens. Long east-west
    // rows of grey courtyards contrast with the south gate's stalls.
    road(6, [0, -17], [0, bounds.min])
    road(6, [0, 17], [0, bounds.max])
    road(1, [-18, -3], [-18, -17], [-10, -17], [-10, -19], [-1, -19], [-1, -18], [18, -18], [18, -3])
    road(4, [-8, -19], [-8, -21], [-10, -21])
    road(1, [-6, -19], [-6, -16])
    for (const s of sides) {
      const x = 18 * s
      road(1, [x, 3], [x, 19], [0, 19])
      for (const r of [-12, -7, 7, 12]) {
        road(1, [x, r], [23 * s, r])
        const u = s < 0 ? -23 : 19
        const front = r * s
        row(
          u,
          r - 1,
          front < 0
            ? 'court court elm court court'
            : front === 7
              ? 'home elm garden - pavilion'
              : 'plum court court arch elm',
          { look: 0, shade: 'ink' },
        )
        row(
          u,
          r + 1,
          front > 0
            ? 'home home - home home'
            : front === -7
              ? 'herbs home home - plum'
              : 'inn - home home tea',
          { look: 0, shade: 'ink' },
        )
      }
      for (const r of [-22, -20, 21, 23]) at(s, r, 'pine')
      for (const r of [-14, -10, -8, -5, 4, 9, 14, 17]) at(s * 17, r, 'elm')
      column(19 * s, 3, 'tea silk home')
      column(19 * s, -5, 'herbs court wine')
      row(s < 0 ? -9 : 3, 20, 'elm home home post inn tea elm')
    }
    row(-17, -18, 'pine - temple - - - gallery')
    row(-10, -22, 'pavilion plum pine')
    row(-9, -20, 'rock - garden wisteria')
    row(6, -19, 'elm post inn - pine shrine pine')
    row(-6, 18, 'florist tea wine fruit bun arch')
    row(1, 18, 'arch herbs silk silk tea wine')
    row(10, 18, 'granary granary - granary court elm')
    row(-16, 18, 'elm court home home')
    row(18, -1, 'post court tea')
    row(-22, 1, 'herbs bun tea elm')
    row(5, -17, 'elm court home home')
    row(-5, -20, 'plum plum pavilion')
  } else if (city === 'nanjing') {
    // The river suburb winds south, behind the outer barbican. A chain
    // of kilns above the western docks gives way to orchards and farms.
    road(5, [-18, -3], [-18, -6], [-22, -6])
    road(5, [-19, 3], [-19, 7], [-15, 7])
    road(1, [18, -3], [18, -6], [21, -6])
    road(0, [18, 3], [18, 9], [16, 9], [16, 13], [14, 13], [14, 17], [-1, 17], [-1, 15])
    road(3, [-1, 17], [-10, 17], [-10, 14], [-12, 14], [-12, 10], [-15, 10], [-15, 7])
    road(3, [-6, 17], [-6, 21], [1, 21])
    road(4, [5, 17], [5, 20], [7, 20])
    road(4, [-7, -17], [-7, -21], [3, -21], [3, -20])
    row(-7, -22, 'plum bamboo shrine - plum - garden pine tea')
    row(-5, -20, 'pavilion plum bamboo - pine')
    column(-8, -20, 'bamboo garden osmanthus pine')
    row(5, -17, 'pine maple bamboo - pine')
    row(9, -20, 'pine pine - maple')
    row(-11, -17, 'maple bamboo pine')
    row(9, 21, 'peach peach - osmanthus')
    row(-16, 13, 'pine elm - plum')
    row(-23, -3, 'willow dock dock tea fish - gallery')
    row(-23, 3, 'dock shipyard home tea - fish willow')
    row(17, -3, 'dock - silk dye home home willow')
    row(17, 3, 'tea - inn wine gallery willow reeds')
    for (const x of [-22, -20, 17]) at(x, -1, 'pier', { level: 1 })
    row(-22, -7, 'kiln - kiln granary')
    row(-22, -5, 'home home elm court')
    row(-19, 8, 'granary elm home home')
    row(19, -7, 'bamboo home court peach')
    row(19, 5, 'rice rice rice')
    column(17, 5, 'elm home home tea')
    row(13, 12, 'post inn - peach')
    row(10, 16, 'plum pavilion garden bamboo')
    row(-9, 18, 'home home elm - tea inn herbs - post elm')
    row(2, 18, 'pine tea florist')
    row(-15, 11, 'silk home home')
    row(-8, 16, 'temple pine - shrine plum')
    row(5, 21, 'bamboo pavilion peach')
    farm(-4, 22, 'plum')
    farm(-10, 19, 'peach')
    farm(1, 22, 'peach')
  }
}
