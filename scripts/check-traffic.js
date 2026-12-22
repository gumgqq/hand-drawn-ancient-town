// Deterministic stress run in memory, independent of the player's saves.
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { capitalSpec, featured } from '../src/capitals.js'
import { mapSize } from '../src/mapIdentity.js'
import { configure, chooseWater, hasRiver, biomes } from '../src/land.js'
import { town, stats, random } from '../src/world.js'
import { streetRoutes } from '../src/events.js'
import { walkCrowd } from '../src/traffic.js'
import { streetTraffic, streetCapacity, workplaces } from '../src/workplaces.js'
import { residents } from '../src/residents.js'
import { Spectacles } from '../src/spectacles.js'
import { DailyLife } from '../src/dailyLife.js'
import { surveyWards } from '../src/wards.js'
import { Tales } from '../src/tales.js'

const scene = new Scene()
function walkers(m, night) {
  const routes = streetRoutes(m)
  const n = streetCapacity(stats(m).people, routes, surveyWards(m).level)
  const jobs = residents(m, n, night)
  const people = jobs.map((job, i) => ({ job, speed: 0.87 + 0.053 * (i % 6) }))
  streetTraffic(people, routes, workplaces(m, routes, jobs))
  const life = new DailyLife()
  life.set(m, people, routes)
  life.update(0, night ? 2 : 0)
  return people
}

const metrics = { maps: 0, encounters: 0, steps: 0, withReactions: 0, bridgePeak: 0, longestWait: 0 }
const stage = new Spectacles(scene)
const dt = 0.079
const samples = biomes.length * 3
for (let n = 0; n < samples + featured.length; n++) {
  const kind = n % biomes.length
  const spec =
    n >= samples
      ? capitalSpec(featured[n - samples])
      : {
          kind,
          size: mapSize,
          seed: 1347 * n + 2,
          citySeed: 71 + n,
          style: n < 2 * biomes.length ? 'market' : 'garden',
          hydro: chooseWater(kind, n + 3),
          wild: true,
        }
  configure(spec)
  metrics.maps++
  const m = town()
  const rng = random(n + 401),
    tales = new Tales(rng)
  for (const [id, mode, weather = 'sunny'] of [
    ['tea', 0],
    ['cuju', 0],
    ['patrol', 0],
    ['lion', 0],
    ['bridal', 0],
    ['fishlight', 2],
    ['deer', 0],
    ['hares', 0, 'snow'],
    ['snow', 0, 'snow'],
  ]) {
    const base = rng() * 135
    tales.set(m, mode, { season: 'spring', weather }, base)
    const event = tales.start(id, base, true)
    if (!event) continue
    metrics.encounters++
    const group = walkers(m, mode === 2),
      wait = group.map(() => 0)
    let seen = false
    for (let k = 0; k < 420; k++) {
      const time = base + k * dt
      stage.prepare(time < event.end ? event : null, group, time)
      const prev = group.map((p) => p.motion)
      const pts = walkCrowd(group, time, dt, stage.hazards)
      stage.observe(group, time, dt, stage.hazards)
      stage.finish()
      metrics.steps++
      if (!seen) seen = group.some((p) => p.reaction?.weight > 0.5)
      if (hasRiver()) {
        const onBridge = pts.filter((q) => q.goal.pass)
        for (const dir of [-1, 1]) assert.ok(onBridge.filter((q) => q.goal.direction === dir).length <= 2)
        metrics.bridgePeak = Math.max(metrics.bridgePeak, onBridge.length)
      }
      let stopped = 0
      for (const [i, p] of pts.entries()) {
        if (!Number.isFinite(p.x + p.z + p.y + p.angle + p.rate))
          throw Error('无效的行人位置或速度 ' + n + ' ' + id)
        if (p.walkingRate != null) {
          stopped++
          assert.ok(!p.goal.pass && p.goal.approach == null)
        }
        if (!k) continue
        const dist = Math.hypot(p.x - prev[i].x, p.z - prev[i].z)
        wait[i] = !p.goal.still && dist < 0.002 ? wait[i] + dt : 0
        metrics.longestWait = Math.max(metrics.longestWait, wait[i])
        if (wait[i] > 4)
          throw Error(JSON.stringify({ spec, id, base, i, x: p.x, z: p.z, job: group[i].job, time }))
      }
      assert.ok(stopped <= 2)
    }
    if (seen) metrics.withReactions++
    assert.ok(group.every((p) => !p.reaction && p.motion.walkingRate == null))
  }
}
assert.equal(metrics.bridgePeak, 4)
assert.ok(metrics.withReactions > 0)
metrics.longestWait = Number(metrics.longestWait.toFixed(3))
console.log('奇遇通行检查通过', metrics)
