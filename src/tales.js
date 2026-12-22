import { mountainous, land, hasRiver, crossings, bounds, grade, peak } from './land.js'
import { buildingGrade, clamp, occupant, types, valid, zAt, river } from './world.js'
import { frontRow } from './roads.js'

const marketSites = ['fruit', 'bun', 'fish', 'stage', 'noodles', 'parasol', 'incense']

export const tales = [
  {
    id: 'patrol',
    title: '卫队巡街',
    when: '城中有城门、角楼或皇宫',
    text: '三名卫士列队穿过长街。',
    sites: ['palace', 'gate', 'sentry'],
    street: true,
  },
  {
    id: 'lion',
    title: '醒狮贺市',
    when: '晴天，有果摊、食摊、汤面铺、伞铺、香铺、鱼市或戏台',
    text: '彩狮踏步，向街坊摇头作揖。',
    sites: marketSites,
    street: true,
  },
  { id: 'kite', title: '彩鸢乘风', when: '晴朗的白昼或晚霞', text: '几只燕形纸鸢迎风而起。' },
  {
    id: 'butterfly',
    title: '花间彩蝶',
    when: '春夏晴天的白昼或晚霞，有正在开放的花木或荷花',
    text: '彩蝶时而穿花，时而停在枝梢。',
    sites: [
      'elm',
      'peach',
      'plum',
      'wisteria',
      'crabapple',
      'peony',
      'camellia',
      'narcissus',
      'florist',
      'lotus',
      'osmanthus',
    ],
  },
  { id: 'firefly', title: '夏夜流萤', when: '夏季晴天的晚霞或灯夜', text: '草间浮起一片明灭的萤光。' },
  { id: 'leaves', title: '金风卷叶', when: '秋季晴天', text: '一阵旋风卷起金叶与红枫。' },
  {
    id: 'snow',
    title: '雪狮迎客',
    when: '下雪时，有城门、牌楼或皇宫',
    text: '一对披红的小雪狮守在门前。',
    sites: ['gate', 'arch', 'palace'],
  },
  { id: 'umbrella', title: '雨巷花伞', when: '雨天，城中有居民', text: '街坊撑开油纸伞，沿街缓行。' },
  { id: 'carp', title: '锦鲤跃波', when: '有河流，白昼或晚霞', text: '锦鲤接连跃出水面，留下圈圈涟漪。' },
  { id: 'lotus', title: '莲灯随水', when: '有河流，晚霞或灯夜', text: '花灯一盏接一盏漂过河湾。' },
  {
    id: 'doves',
    title: '白鸽绕塔',
    when: '白昼或晚霞，有佛塔、钟楼或鼓楼',
    text: '白鸽结伴飞越重檐。',
    sites: ['tower', 'bell', 'drum'],
  },
  { id: 'bloom', title: '花火映城', when: '灯夜，天气晴朗', text: '金红、青碧的花火在城头绽开。' },
  {
    id: 'bridal',
    title: '花轿迎亲',
    when: '晴天白昼或晚霞，有绸铺、庭院或酒楼',
    text: '红绸花轿穿过街巷，轿角的流苏随步子轻摆。',
    sites: ['silk', 'court', 'wine'],
    street: true,
  },
  {
    id: 'fishlight',
    title: '鱼灯夜游',
    when: '晴朗的晚霞或灯夜，有市集、戏台、书肆或道路',
    text: '街坊高举彩鲤灯，灯尾摇曳如鱼戏水。',
    sites: [...marketSites, 'bookshop', 'lane'],
    street: true,
  },
  {
    id: 'cuju',
    title: '童子蹴鞠',
    when: '晴朗白昼，有民居、庭院或书院',
    text: '两个孩子在街边来回踢一只缝花皮鞠。',
    sites: ['home', 'court', 'academy'],
    street: true,
  },
  {
    id: 'tea',
    title: '茶坊点茶',
    when: '晴天白昼或晚霞，有茶坊或茶园',
    text: '茶博士执筅击拂，盏中渐渐泛起雪白茶沫。',
    sites: ['tea', 'hedge'],
    street: true,
  },
  {
    id: 'dragon',
    title: '龙舟破浪',
    when: '夏季晴天白昼或晚霞，有河流',
    text: '彩绘龙舟穿过河湾，舟上众人齐齐挥桨。',
  },
  {
    id: 'ducks',
    title: '鸳鸯戏水',
    when: '春秋白昼或晚霞，有河流且未下雪',
    text: '一对鸳鸯浮游河上，时而俯首梳羽。',
  },
  {
    id: 'deer',
    title: '山径双鹿',
    when: '晴朗白昼或晚霞，山地有松、竹或枫树',
    text: '一双花鹿穿过山城，时走时停，俯首觅食。',
    sites: ['pine', 'cedar', 'bamboo', 'maple'],
    street: true,
  },
  {
    id: 'hares',
    title: '踏雪寻兔',
    when: '雪天，有松竹、梅树、湖石或庭院',
    text: '雪兔一跃一停，雪地里留下小小足印。',
    sites: ['pine', 'cedar', 'bamboo', 'plum', 'rock', 'court'],
    street: true,
  },
]

// Snow lions stand on the forecourt, which can lie a full terrace below
// the gate. Keep both off the centre of the passage and clear of guards.
function snowLanding(m, site) {
  const side = Math.sign(site.r) || -1,
    front = frontRow(site) - side,
    bases = []
  for (const s of [-1, 1]) {
    const x = site.x + s * (site.t === 'palace' ? 1 : 0.34)
    const col = Math.round(x)
    if (Math.abs(front) !== 2 && (!valid(col, front) || peak(col, front))) return
    const plot = occupant(m, col, front)
    if (plot && plot.t !== 'lane') return
    const y = grade(col, front) + (plot ? 0.043 : Math.abs(front) === 2 ? 0.024 : 0.012)
    const inset = Math.abs(front) === 2 ? 0.43 : 0.21
    bases.push([x, y, zAt(x, front + side * inset)])
  }
  return bases
}

export function optionsFor(m, mode, { season, weather }, inBloom) {
  const plots = Object.values(m),
    clear = weather === 'sunny',
    day = mode !== 2
  const eligible = {
    patrol: true,
    lion: clear,
    kite: clear && day,
    butterfly: clear && day && ['spring', 'summer'].includes(season),
    firefly: clear && season === 'summer' && mode > 0,
    leaves: clear && season === 'autumn',
    snow: weather === 'snow',
    umbrella: weather === 'rain' && plots.some((p) => types[p.t]?.[1] > 0),
    carp: hasRiver() && day,
    lotus: hasRiver() && mode > 0,
    doves: day,
    bloom: clear && mode === 2,
    bridal: clear && day,
    fishlight: clear && mode > 0,
    cuju: clear && mode === 0,
    tea: clear && day,
    dragon: hasRiver() && season === 'summer' && clear && day,
    ducks: hasRiver() && ['spring', 'autumn'].includes(season) && weather !== 'snow' && day,
    deer: mountainous() && clear && day,
    hares: weather === 'snow',
  }
  const list = new Map()
  for (const item of tales) {
    if (!eligible[item.id]) continue
    let sites = item.sites ? plots.filter((p) => item.sites.includes(p.t)) : []
    if (item.id === 'snow') sites = sites.filter((p) => snowLanding(m, p))
    if (item.id === 'butterfly' && inBloom) sites = sites.filter(inBloom)
    if (!item.sites || sites.length) list.set(item.id, { item, sites })
  }
  return list
}

const streetReach = { patrol: 2.46, lion: 2.46, bridal: 1.7, fishlight: 1.8, deer: 1.9, hares: 1.32 }

// The default camera looks across the quay. Check the entire route once
// on entry so that a passing roof never makes the camera bob up and down.
export function streetViewBlocked(event, town) {
  if (!event.street) return false
  const sweep = (streetReach[event.id] ?? 0) * (event.travelScale ?? 1)
  if (!hasRiver() && land.terrain) {
    const reach = sweep + 1.65
    for (let x = Math.ceil(event.position[0] - reach); x <= event.position[0] + reach; x++)
      if (peak(x, 1) || grade(x, 1) > 0.25) return true
  }
  return Object.values(town).some(
    (p) =>
      p.r === 1 &&
      Math.abs(p.x - event.position[0]) <= sweep + 1.65 &&
      p.t !== 'lane' &&
      !(p.t === 'pier' && !p.level),
  )
}

// Reserve the whole sweep of the performers, including the tail of the
// procession. On inland maps shorten a walk to fit between intersections.
function streetSite(id, preferred) {
  const reach = streetReach[id] ?? 0
  const avoid = crossings.map((c) => c.x - c.slant)
  if (land.city === 'linan') avoid.push(-13)
  const limits = [bounds.min - 0.75, ...avoid.sort((a, b) => a - b), bounds.max + 0.75]
  let best
  for (let j = 1; j < limits.length; j++) {
    const lo = limits[j - 1] + 1.31,
      hi = limits[j] - 1.31
    if (lo > hi) continue
    const distance = Math.min(reach, (hi - lo) / 2)
    const x = clamp(preferred, lo + distance, hi - distance)
    const cost = Math.abs(preferred - x) + 3 * (reach - distance)
    if (!best || cost < best.cost) best = { cost, x, scale: reach ? distance / reach : 1 }
  }
  return best
}

function origin({ id, street }, site, rng) {
  if (['carp', 'lotus', 'dragon', 'ducks'].includes(id)) {
    // Pick the longer reach of open water, keeping clear of the bridge.
    const bridge = crossings[0].x,
      sign = bridge === 0 ? (rng() > 0.5 ? 1 : -1) : bridge > 0 ? -1 : 1
    const x = sign * (2.8 + rng() * (bounds.x - 5))
    return [x, -0.155, river(x)]
  }
  if (street) {
    const { x, scale } = streetSite(id, site.x)
    return [x, 0.024, zAt(x, 2.265), scale]
  }
  if (site) return [site.x, buildingGrade(site), zAt(site.x, site.r)]
  const x = (rng() - 0.5) * bounds.x
  return [x, 0.024, zAt(x, 2.11)]
}

// Encounters run on simulation time. Rebuilding one house must not restart
// the clock, duplicate a sighting, or move an effect to another street.
export class Tales {
  constructor(rng = Math.random) {
    this.rng = rng
    this.seen = new Set()
    this.cycle = new Set()
    this.options = new Map()
    this.active = null
  }
  set(m, mode, climate, t) {
    this.town = m
    this.options = optionsFor(m, mode, climate, this.inBloom)
    const entry = this.options.get(this.active?.id)
    const fresh = this.spec !== land
    if (
      fresh ||
      !entry ||
      (this.active.site &&
        !entry.sites.some(
          (p) =>
            p.x === this.active.site.x &&
            p.r === this.active.site.r &&
            p.t === this.active.site.t &&
            frontRow(p) === frontRow(this.active.site),
        ))
    ) {
      if (fresh || this.active || !this.options.size || this.due == null) this.due = t + 8 + this.rng() * 6
      this.active = null
    }
    if (fresh) {
      this.cycle.clear()
      this.spec = land
    }
  }
  start(id, t, preview = false) {
    const entry = this.options.get(id)
    if (!entry) return null
    if (this.preferred === id) this.preferred = null
    const { item, sites } = entry
    const site =
      id === 'snow'
        ? (sites.find((s) => s.t === 'gate' && Math.abs(s.r) > 3) ?? sites[0])
        : sites[Math.floor(this.rng() * sites.length)]
    const position = origin(item, site, this.rng)
    const travelScale = item.street ? position.pop() : 1
    const end = t + 18 + this.rng() * 4
    this.active = {
      ...item,
      site,
      position,
      ...(id === 'snow' ? { bases: snowLanding(this.town, site) } : {}),
      travelScale,
      seed: Math.floor(this.rng() * 100000),
      start: t,
      end,
      preview,
    }
    // Prosperity shortens quiet intervals only. Never overlap performances.
    const quiet = 1 - 0.05 * ((this.prosperityLevel ?? 1) - 1)
    this.due = end + (13 + this.rng() * 13) * quiet
    if (!preview) {
      this.seen.add(id)
      this.cycle.add(id)
      this.last = id
    }
    return this.active
  }
  available(id, busy) {
    const item = this.options.get(id)?.item
    return !item || (item.street && busy) ? null : item
  }
  tryPreferred(t, busy) {
    if (!this.active && this.preferred && this.available(this.preferred, busy))
      return this.start(this.preferred, t)
  }
  update(t, busy) {
    if (this.active && t >= this.active.end) this.active = null
    if (this.preferred && this.tryPreferred(t, busy)) return this.active
    if (this.active || t < this.due || !this.options.size) return
    const allowed = [...this.options.values()].filter((o) => !busy || !o.item.street).map((o) => o.item.id)
    if (!allowed.length) return
    const fresh = allowed.filter((id) => !this.seen.has(id))
    let pool = fresh.length ? fresh : allowed.filter((id) => !this.cycle.has(id))
    if (!pool.length) {
      this.cycle.clear()
      pool = allowed.filter((id) => id !== this.last || allowed.length === 1)
    }
    return this.start(pool[Math.floor(this.rng() * pool.length)], t)
  }
}
