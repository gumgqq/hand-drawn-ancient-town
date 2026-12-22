import { capitals, capitalSpec } from '../src/capitals.js'
// Reproducible generation audit. This runs in Node with no application storage.
import assert from 'node:assert/strict'
import { biomes, chooseWater, configure, hasRiver, isPier, sizes } from '../src/land.js'
import { fishingSite, footprint, id, stats, town, types } from '../src/world.js'
import { needsPool, suitable } from '../src/habitat.js'
import { canBuild, plan } from '../src/blocks.js'
import { styles } from '../src/neighbourhoods.js'
import { royalPath } from '../src/events.js'

const counts = { towns: 0, lots: 0, sharedPiers: 0, retainedPools: 0 }
function check(spec) {
  configure(spec)
  const map = town()
  const layout = plan(map)
  const reserved = new Set()
  assert.ok(Number.isFinite(stats(map, layout).people))
  assert.ok(royalPath(map)?.length, '没有可用的巡城路线')
  counts.towns++
  for (const [key, p] of Object.entries(map)) {
    const { x, r, t } = p
    counts.lots++
    assert.ok(id(x, r) === key && Object.hasOwn(types, t) && canBuild(x, r), key)
    assert.ok(suitable(t, x, r), '地貌不匹配 ' + key + ' ' + t)
    if (t === 'palace' || p.landmark || p.plaza) {
      for (const [u, v] of footprint(p)) {
        const cell = id(u, v)
        if (cell === key) continue
        assert.ok(canBuild(u, v) && !map[cell] && !reserved.has(cell), '建筑地基重叠或越界 ' + cell)
        reserved.add(cell)
      }
    }
    if (t === 'fishing') assert.ok(fishingSite(map, x, r), '钓亭选址 ' + key)
    if (t === 'pier') assert.ok(isPier(x, r), key)
    if (isPier(x, r)) assert.ok(t === 'fishing' || t === 'pier', key)
    if (t === 'dock' && Math.abs(r) === 3 && hasRiver()) {
      const bank = Math.sign(r)
      const berth = map[id(x, bank)]
      if (berth) counts.sharedPiers++
      assert.equal(layout.get(key).landings.includes(p), isPier(x, bank) && !berth, '货栈栈桥 ' + key)
    }
  }
  if (spec.size + 1 >= sizes.length) return
  configure({ ...spec, size: spec.size + 1 })
  for (const { t, x, r } of Object.values(map)) {
    assert.ok(canBuild(x, r), '扩建后丢失地块 ' + id(x, r))
    if (suitable(t, x, r) || t === 'lotus') continue
    assert.ok(needsPool(t, x, r), '扩建后缺少水源 ' + id(x, r))
    counts.retainedPools++
  }
}

for (let sample = 1; sample <= 6; sample++) {
  for (const kind of biomes.keys()) {
    const hydro = chooseWater(kind, sample + kind)
    for (const size of sizes.keys()) {
      for (const style of Object.keys(styles)) {
        if (hydro === 'inland' && style === 'wharf') continue
        const spec = {
          kind,
          size,
          style,
          seed: 1001 * sample + kind,
          citySeed: 13 * sample + kind * 17,
          hydro,
          wild: true,
        }
        try {
          check(spec)
        } catch (error) {
          console.error('复现地图', spec)
          throw error
        }
      }
    }
  }
}
for (const city of Object.keys(capitals)) check(capitalSpec(city))
console.log('地图检查通过', counts)
