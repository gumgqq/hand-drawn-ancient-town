import { bounds, crossings, hasRiver, land } from './land.js'
import { buildingGrade, clamp, id, zAt } from './world.js'
import { directions, frontRow, roadConnection, roadLink } from './roads.js'
import { bridgeHalfWidth } from './terrain.js'
import { locate, walkingHeight } from './events.js'
import { jobs, venues } from './residents.js'
import { forget, Ink } from './ink.js'

export const periods = ['卯时', '辰时', '巳时', '午时', '申时', '酉时', '戌时', '亥时']
const homes = ['home', 'lodge', 'court', 'inn']
const students = ['child', 'youngster', 'pinwheel', 'scholar']
const neighbours = ['neighbour', 'woman', 'elder', 'granny']
const errands = ['well', 'bun', 'fruit', 'fish', 'tea', 'noodles', 'herbs', 'wine', 'silk', 'stage']
export const loads = [
  ['稻谷', 'rice', ['granary']],
  ['米粮', 'granary', ['bun', 'noodles', 'inn', 'wine', 'mill', 'oilPress']],
  ['新茶', 'hedge', ['tea']],
  ['彩绢', 'dye', ['silk']],
  ['杂货', 'dock', ['fruit', 'incense', 'silk', 'parasol', 'bookshop', 'bun', 'noodles', 'wine']],
]

function nameOf(rank, job) {
  const seed = land.citySeed ?? land.seed
  const family = '沈周谢陆王顾苏杜陈徐吴白方许林朱程孙李赵钱杨郑冯唐曹石韦叶蒋章'
  const female = ['woman', 'granny', 'lady', 'musician', 'florist', 'weaver'].includes(job)
  const given = female ? '兰蕙芝燕芷素莲梅棠玉蓉英绣锦荷柳青菱秀' : '远衡松川和宁仲平修文砚安元兴明云启嘉清'
  // 31 surnames × 19 given names × 5 prefixes can uniquely identify
  // all 30 roles × 88 places. The stride is coprime to the size of the pool.
  const middle = female ? ['', '清', '若', '月', '小'] : ['', '世', '子', '景', '怀']
  const span = family.length * given.length
  const n = ((seed >>> 0) + (jobs.indexOf(job) + rank * jobs.length) * 41) % (span * middle.length)
  return family[n % family.length] + middle[Math.floor(n / span)] + given[n % given.length]
}

// Use the same accessible streets and stairs as streetTraffic. The two
// public avenues have no edge across the water. Only the walkers already
// assigned to a bridge or Su Causeway can enter it.
function neighbourhood(m, streets) {
  const nodes = new Map()
  function add(x, r, y) {
    const key = id(x, r)
    if (nodes.has(key)) return
    const bank = Math.abs(r) === 2 ? Math.sign(r) : 0
    nodes.set(key, { key, x, r, bank, v: [x, y, zAt(x, bank ? bank * 2.1 : r)], near: [], sites: [] })
  }
  for (let x = bounds.min; x <= bounds.max; x++) {
    add(x, -2, 0.023)
    add(x, 2, 0.023)
  }
  for (const street of streets) for (const { cell, v } of street) if (cell) add(...cell, v[1])
  for (const a of nodes.values()) {
    for (const [dx, dr] of directions) {
      const b = nodes.get(id(a.x + dx, a.r + dr))
      if (b && ((a.bank && b.bank) || roadConnection(m, a.x, a.r, b.x, b.r))) a.near.push(b)
    }
  }
  const landing = hasRiver() ? bridgeHalfWidth() + 0.2 : 0.72
  const stops = []
  for (const plot of Object.values(m)) {
    if (plot.t === 'lane' || plot.t === 'arch') continue
    const x = plot.x,
      r = frontRow(plot)
    for (const [dx, dr] of directions) {
      const node = nodes.get(id(x + dx, r + dr))
      if (!node) continue
      if (node.bank) {
        if (
          buildingGrade(plot) >= 0.025 ||
          crossings.some((c) => Math.abs(c.x - node.bank * c.slant - x) < landing)
        )
          continue
      } else if (m[node.key]?.t !== 'lane' || !roadLink(x, r, node.x, node.r)) continue
      node.sites.push(plot)
      stops.push({ node, plot })
    }
  }
  return { nodes, stops }
}

// Breadth-first search favours a short local errand over a long trip down
// the avenue. Keep the door on the public road, never at a plot centre.
function findTrip(start, types, occupied, preferred) {
  const queue = [start],
    prev = new Map([[start, null]])
  for (const node of queue) {
    if (node !== start && !occupied.has(node)) {
      const site = node.sites.find((p) => types.includes(p.t) && (!preferred || p === preferred))
      if (site) {
        const path = []
        for (let p = node; p; p = prev.get(p)) path.push(p)
        return { site, path: path.reverse() }
      }
    }
    for (const other of node.near)
      if (!prev.has(other)) {
        prev.set(other, node)
        queue.push(other)
      }
  }
}

function cargoModel(goods) {
  // Each load rides on the back of a plain-clothed adult. The straps are
  // part of the load so the same walker can go back empty-handed.
  const b = new Ink(19),
    cord = '#976034'
  for (const s of [-1, 1]) {
    b.beam([-0.047, 0.136, s * 0.024], [0.002, 0.177, s * 0.021], 0.004, cord)
    b.beam([0.002, 0.177, s * 0.021], [0.024, 0.126, s * 0.013], 0.004, cord)
  }
  if (goods === '彩绢') {
    for (const [i, c] of ['#457783', '#d6a448', '#c45a4f'].entries()) {
      const y = 0.113 + 0.025 * i
      b.beam([-0.05, y, -0.05], [-0.05, y, 0.05], 0.014, c, 0.014, 8)
      b.beam([-0.05, y, -0.051], [-0.05, y, 0.051], 0.006, '#edd9a4')
    }
  } else if (goods === '新茶' || goods === '杂货') {
    const tea = goods === '新茶'
    b.box(-0.052, 0.133, 0, 0.051, 0.064, 0.081, tea ? '#688567' : '#bb7946', false)
    b.box(-0.052, 0.167, 0, 0.055, 0.01, 0.086, '#ddab62', false)
    b.box(-0.079, 0.136, 0, 0.003, 0.025, 0.018, '#f2d9a0', false)
    b.box(-0.081, 0.136, 0, 0.002, 0.011, 0.011, '#ab3626', false)
  } else {
    b.ball(-0.053, 0.133, 0, 0.033, 0.045, 0.043, goods === '稻谷' ? '#d5a253' : '#e1c999')
    b.beam([-0.053, 0.17, 0], [-0.053, 0.185, 0], 0.008, '#d8b06f', 0.019, 8)
    b.beam([-0.053, 0.169, 0], [-0.053, 0.175, 0], 0.012, '#975237')
  }
  for (const s of [-1, 1]) b.beam([-0.079, 0.102, s * 0.022], [-0.079, 0.171, s * 0.022], 0.003, cord)
  return b.build(false, false)
}

const daytime = [
  '早起出门',
  '沿街赶集',
  '走街访友',
  '午间小憩',
  '沿街采买',
  '晚市闲游',
  '灯下散步',
  '夜行归巷',
]
function activity(p, period) {
  if (p.dyke != null) return period >= 6 ? '苏堤赏灯' : '漫步苏堤'
  if (p.crossing != null) return hasRiver() ? '过桥赶路' : '穿街赶路'
  if (p.job === 'watchman' || p.job === 'light') return period >= 6 ? '提灯巡夜' : '沿街巡视'
  if (p.job === 'runner') return '投递文书'
  if (students.includes(p.job)) return p.job === 'scholar' ? '负笈游学' : '巷口嬉戏'
  if (p.workplace) return period === 3 ? '午间歇脚' : period >= 5 ? '照看铺面' : '沿街招呼'
  return daytime[period]
}

function service(job, period) {
  if (period === 3) return '午间歇脚'
  if (neighbours.includes(job)) return '街边采买'
  if (students.includes(job)) return '入塾读书'
  return (
    {
      teaMaster: '烹茶待客',
      baker: '蒸饼出笼',
      weaver: '理绢穿针',
      farmer: '田间劳作',
      doctor: '问诊送药',
      potter: '看窑制瓷',
      carpenter: '量木做工',
      clerk: '案前理事',
      juggler: '街头献艺',
      teller: '开场说书',
      musician: '拨弦奏曲',
      monk: '诵经礼佛',
      watchman: '敲锣报更',
      runner: '交接文书',
      florist: '卖花迎客',
      angler: '收网理鱼',
    }[job] ?? '开门迎客'
  )
}

function pathOf(nodes) {
  let d = 0
  return nodes.map(({ v, bank }, i) => {
    if (i) {
      const u = nodes[i - 1].v
      d += Math.hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2])
    }
    return { v, bank, d }
  })
}

// The clock belongs to the crowd solver. It slows while yielding to
// neighbours, carts and processions. Never deliver goods on wall time.
class Journey {
  constructor(life, path, surface, i) {
    this.life = life
    this.path = pathOf(path)
    this.surface = surface
    this.length = this.path.at(-1).d
    this.d = life.line ? 0 : this.length * ((i * 0.618) % 1)
    this.wait = 0.7 + (i % 4) * 0.2
    this.signature = path.map((p) => p.key).join('/')
  }
  schedule(period) {
    const { line, job } = this.life
    this.period = period
    if (line) this.toWork = !!this.life.cargo
    else {
      this.toWork = job === 'watchman' || period < 5
      this.pacing = false
    }
    this.describe()
  }
  describe() {
    const l = this.life,
      { line } = l
    const there = this.toWork
    l.destination = line ? (there ? line.to : line.from) : there ? l.work : l.home
    if (line) l.activity = there ? '运送' + line.goods : '返程取货'
    else if (!there) l.activity = '收工归家'
    else
      l.activity = students.includes(l.job)
        ? '前往学舍'
        : neighbours.includes(l.job)
          ? '出门采买'
          : '赶往做工'
  }
  walk(clock, speed) {
    const l = this.life,
      { line } = l,
      prev = line?.courier.motion
    const dt = clamp(clock - (this.clock ?? clock), 0, 0.2)
    this.clock = clock
    const target = this.toWork ? this.length : 0
    const goal = this.pacing ? target + (this.toWork ? -1 : 1) * Math.min(0.84, this.length * 0.56) : target
    const dir = Math.sign(goal - this.d)
    this.d += dir * Math.min(Math.abs(goal - this.d), speed * dt)
    const still = this.d === target
    const back = dir < 0 || (!dir && !this.toWork)
    const g = locate(this.path, back ? this.length * 2 - this.d : this.d)
    if (still) {
      if (line) {
        const present = prev && Math.hypot(g.x - prev.x, g.z - prev.z) < 0.39
        const closed = !l.cargo && this.period === 7
        l.activity = closed ? '歇脚候市' : (l.cargo ? '卸下' : '装载') + line.goods
        if (present && !closed && (this.wait -= dt) <= 0) {
          if (l.cargo) line.delivered++
          l.cargo = l.cargo ? null : line.goods
          if (line.pack) line.pack.visible = !!l.cargo
          this.toWork = !!l.cargo
          this.wait = 1.15
          this.describe()
        }
      } else {
        l.activity = this.toWork ? service(l.job, this.period) : '家门歇脚'
        if ((this.wait -= dt) <= 0) {
          this.wait = 3.7
          this.pacing = true
        }
      }
    } else if (this.d === goal) this.pacing = false
    g.still = still
    const section = this.path.findIndex((p) => p.d >= this.d)
    const i = Math.max(1, section),
      bank = this.path[i].bank
    if (bank && this.path[i - 1].bank === bank) {
      g.bank = bank
      g.z = zAt(g.x, bank * 2.1)
      g.angle =
        (back ? Math.PI : 0) +
        (this.path[i - 1].v[0] > this.path[i].v[0] ? Math.PI : 0) -
        Math.atan2(zAt(g.x + 0.025, bank * 2.1) - zAt(g.x - 0.025, bank * 2.1), 0.05)
    } else {
      g.axis = { x: g.x, z: g.z, angle: g.angle }
      g.surface = this.surface
    }
    const side = 0.14 * Math.min(1, this.d * 4, (this.length - this.d) * 4)
    g.x += Math.sin(g.angle) * side
    g.z += Math.cos(g.angle) * side
    // Step towards the entrance at either end to leave the through lane clear.
    const nearHome = this.d < this.length * 0.5
    const margin = 0.16 * Math.max(0, 1 - (nearHome ? this.d : this.length - this.d) * 4)
    if (margin) {
      const p = nearHome ? (line?.from ?? l.home) : (line?.to ?? l.work)
      const facing = Math.atan2(g.z - zAt(p.x, p.r), p.x - g.x)
      g.x += Math.cos(facing) * margin
      g.z -= Math.sin(facing) * margin
      if (still) g.angle = facing
    }
    if (g.axis) g.y = walkingHeight(this.surface, g.x, g.z, g.y)
    return g
  }
}

function nearest(stops, types, anchor, occupied, preferred) {
  let best,
    distance = Infinity
  for (const stop of stops) {
    if (occupied.has(stop.node) || !types.includes(stop.plot.t)) continue
    if (stop.plot === preferred) return stop
    const d = Math.abs(anchor[0] - stop.node.x) + Math.abs(anchor[1] - stop.node.r)
    if (d < distance) {
      distance = d
      best = stop
    }
  }
  return best
}

// Keep an existing delivery even if the player adds a closer shop.
// Reroute only when an endpoint or the connecting street disappears.
function supplyRoute(stops, type, targets, occupied, grainStore, origin, destination) {
  let best
  for (const stop of stops) {
    if (stop.plot.t !== type || (occupied.has(stop.node) && stop.plot !== grainStore)) continue
    if (stop.plot === origin && destination) {
      const kept = findTrip(stop.node, targets, occupied, destination)
      if (kept) return { start: stop, end: kept }
    }
    const end = findTrip(stop.node, targets, occupied)
    if (!end) continue
    if (
      !best ||
      stop.plot === grainStore ||
      (best.start.plot !== grainStore && end.path.length < best.end.path.length)
    )
      best = { start: stop, end }
  }
  return best
}

export class DailyLife {
  constructor() {
    this.period = 0
    this.lines = []
    this.people = []
    this.completed = 0
  }
  get delivered() {
    return this.lines.reduce((n, line) => n + line.delivered, this.completed)
  }
  set(m, people, streets) {
    const { nodes, stops } = neighbourhood(m, streets)
    const houses = Object.values(m).filter((p) => homes.includes(p.t))
    // Sculpting the ground replaces the terrain object but retains the plots.
    const sameTown = this.spec === land || this.plots === m
    this.plots = m
    const old = sameTown ? this.lines : []
    const occupied = new Set(),
      staff = [],
      ranks = new Map()
    const previous = sameTown ? this.identities : null
    this.identities = new Map()
    const current = (plot) => {
      const here = plot && m[id(plot.x, plot.r)]
      return here?.t === plot?.t ? here : null
    }
    const formerLife = new Map(people.map((p) => [p, p.life]))
    const freight = new Map()
    this.completed = sameTown ? this.delivered : 0
    this.spec = land
    this.people = people
    const lines = []
    for (const [i, p] of people.entries()) {
      const rank = ranks.get(p.job) ?? 0
      ranks.set(p.job, rank + 1)
      const name = nameOf(rank, p.job)
      p.life = {
        name,
        job: p.job,
        home: current(previous?.get(name)?.home) ?? (houses.length ? houses[i % houses.length] : null),
        work: p.workplace?.site ?? null,
        destination: p.workplace?.site ?? null,
        activity: activity(p, this.period),
        cargo: null,
        line: null,
      }
      this.identities.set(name, p.life)
      if (p.crossing != null || p.dyke != null) continue
      if (!p.workplace && (p.job === 'neighbour' || p.job === 'woman')) staff.push(p)
    }
    // Dispatch one actual resident per supply route. Keep the same courier,
    // cargo model, counter and progress across lighting and building edits.
    let grainStore
    for (const [goods, type, targets] of loads) {
      if (!staff.length) break
      const former = old.find((a) => a.goods === goods)
      const origin = current(former?.from),
        destination = current(former?.to)
      const route = supplyRoute(stops, type, targets, occupied, grainStore, origin, destination)
      if (!route) continue
      const { start, end } = route
      if (type === 'rice') grainStore = end.site
      occupied.add(start.node)
      occupied.add(end.path.at(-1))
      const prior = start.plot === origin && end.site === destination ? former : null
      if (prior) freight.set(goods, formerLife.get(prior.courier) ?? prior.courier.life)
      const courier = staff.splice(Math.max(0, staff.indexOf(prior?.courier)), 1)[0]
      const line = { from: start.plot, to: end.site, goods, courier, delivered: prior?.delivered ?? 0 }
      this.completed -= line.delivered
      if (courier.body?.add) {
        line.pack = (prior?.courier === courier && prior.pack) || cargoModel(goods)
        line.pack.visible = false
        if (!line.pack.parent) courier.body.add(line.pack)
      }
      lines.push(line)
      courier.life.line = line
      courier.life.work = line.from
      courier.life.trip = new Journey(courier.life, end.path, streets[0], 0)
    }
    for (const { pack } of this.lines) if (pack && !lines.some((line) => line.pack === pack)) forget(pack)
    this.lines = lines
    for (const p of people) if (p.workplace) occupied.add(nodes.get(p.workplace.key))

    for (const [i, person] of people.entries()) {
      const l = person.life
      if (l.line || person.crossing != null || person.dyke != null) continue
      const job = l.job,
        spot = person.workplace,
        identity = previous?.get(l.name)
      const anchor = person.route?.at(-1).cell ?? [bounds.min + ((i * 17) % bounds.count), i % 2 ? -2 : 2]
      const types = neighbours.includes(job)
        ? errands
        : students.includes(job)
          ? ['academy', 'library', 'bookshop']
          : venues[job]
      const work = spot
        ? { node: nodes.get(spot.key), plot: spot.site }
        : nearest(stops, types, anchor, occupied, current(identity?.work))
      if (!work?.node) continue
      l.work = work.plot
      // Preserve open-ended strolls and most of the existing street traffic.
      if (!spot && (i % 3 || ['lady', 'porter', 'fan'].includes(job))) continue
      const commute = findTrip(work.node, homes, occupied, current(identity?.home))
      if (!commute || commute.site === l.work) continue
      occupied.add(work.node)
      occupied.add(commute.path.at(-1))
      l.home = commute.site
      l.trip = new Journey(l, commute.path.reverse(), streets[0], i)
    }
    for (const p of people) {
      const l = p.life,
        trip = l.trip
      const prior = l.line ? freight.get(l.line.goods) : previous?.get(l.name)
      const former = prior?.trip
      if (trip && former?.signature === trip.signature && prior.line?.goods === l.line?.goods) {
        trip.d = (trip.length * former.d) / former.length
        trip.wait = former.wait
        trip.clock = former.clock
        l.cargo = prior.cargo
        if (l.line?.pack) l.line.pack.visible = !!l.cargo
        if (formerLife.get(p) !== prior) p.motion = null
        trip.schedule(this.period)
        if (this.period === former.period) {
          trip.pacing = former.pacing
          l.activity = prior.activity
        }
      } else {
        if (trip || formerLife.get(p)?.trip) p.motion = null
        trip?.schedule(this.period)
      }
    }
  }
  update(time, mode = 0, period = [2, 5, 6][mode]) {
    if (period === this.period) return
    this.period = period
    for (const p of this.people) {
      if (p.life.trip) p.life.trip.schedule(period)
      else p.life.activity = activity(p, period)
    }
  }
}
