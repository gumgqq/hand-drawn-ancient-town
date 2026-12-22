import { bounds, crossings, grade, hasRiver, inBounds, isPier, pools } from './land.js'
import { inSeason, suitable } from './habitat.js'
import { directions, roadConnection, roadLot, roads } from './roads.js'
import { edit, footprint, id, occupant, types } from './world.js'

// Each column is one role in the neighbourhood. The first entry is the
// traditional combination shown in the book. Substitutes use the same rules
// for discovery, hints and scoring.
const patterns = [
  [
    'night',
    '繁华夜市',
    '酒旗挑起，沿街挂起一串绛纱灯。',
    ['wine inn', 'bun noodles fruit', 'stage'],
    'trade',
    'living',
  ],
  [
    'books',
    '书香坊',
    '巷口支起书案，线装书间摊着新写的卷子。',
    ['academy', 'library', 'bookshop paperMill qinHouse'],
    'culture',
    'living',
  ],
  [
    'port',
    '漕运码头',
    '埠头货箱叠放，麻绳盘在木桩边。',
    ['pier', 'dock customs', 'shipyard'],
    'traffic',
    'trade',
  ],
  [
    'tea',
    '听雨茶苑',
    '茶幌下摆开青瓷茶盏，竹影映着一壶新茶。',
    ['tea', 'bamboo willow plum', 'garden gallery pavilion'],
    'nature',
    'culture',
  ],
  [
    'temple',
    '山林古刹',
    '青铜香炉旁立起一对经幡。',
    ['temple', 'tower bell', 'pine cedar bamboo'],
    'peace',
    'culture',
  ],
  [
    'grain',
    '鱼米乡里',
    '竹篱旁堆起新谷，箩筐盛满稻穗。',
    ['rice hedge', 'granary', 'mill windmill oilPress'],
    'living',
    'trade',
  ],
  ['silk', '锦绣坊', '新染的缎匹垂在木架上，深浅相间。', ['silk', 'dye', 'silkworm'], 'trade', 'culture'],
  ['court', '皇城', '丹漆金顶的仪仗旗立在御街旁。', ['palace', 'courtHall gate', 'lane'], 'peace', 'traffic'],
  [
    'flowers',
    '百花园',
    '庭前陈列花篮，彩蝶绕着花枝飞舞。',
    ['florist', 'peony peach camellia plum chrysanthemum', 'court garden'],
    'nature',
    'living',
  ],
  [
    'fish',
    '渔家集',
    '箩里盛着鲜鱼，炉边升起一缕炊烟。',
    ['fish', 'pier fishing', 'wine inn noodles'],
    'living',
    'trade',
  ],
]
const imperial = roads.indexOf('御街')
const label = (t) => (t === 'lane' ? '御街' : types[t][0])
const recipes = patterns.map(([key, name, description, groups, primary, secondary]) => {
  const slots = groups.map((s) => s.split(' '))
  const recipe = slots.map((slot) => label(slot[0])).join('＋')
  const alternatives = slots
    .filter((a) => a.length > 1)
    .map(([first, ...rest]) => label(first) + '可换' + rest.map(label).join('、'))
    .join('，')
  const icon = slots[0][0] === 'pier' ? 'shipyard' : slots[0][0]
  return { id: key, name, description, slots, icon, recipe, alternatives, primary, secondary }
})

const ranks = ['荒野初居', '阡陌村落', '烟火小镇', '商贾云集', '锦绣府城', '盛世都会']
const levels = [0, 10, 25, 45, 65, 85]
export const prosperityRanks = ranks.map((name, i) => ({ name, threshold: levels[i] }))
const dimensions = {
  living: ['民生', '沿街增设民居，配上水井、药铺和粮仓'],
  trade: ['商贸', '商铺、作坊、客栈与货栈相互照应'],
  culture: ['文教', '在书院附近建藏书阁、书肆或琴馆'],
  nature: ['山水', '搭配不同花木，在池塘旁点缀亭榭'],
  traffic: ['交通', '让断巷接入主街，沿街开店，设桥头驿站'],
  peace: ['安宁', '城墙间设城门、角楼，城内建府衙和鼓楼'],
}

const sameBank = (a, b) => !hasRiver() || Math.sign(a.r) === Math.sign(b.r)
const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.r - b.r)
const near = (a, b) => sameBank(a, b) && distance(a, b) <= 5
const publicRoad = (r) => Math.abs(r) === 2
const asTool = (t) => (t === 'pier' ? 'auto' : t)
const choices = (slot) => slot.filter((t) => (t === 'pier' ? hasRiver() : inSeason(t)))
const position = ({ x, r, t }) => ({ x, r, t })

// Gates pass traffic along their axis. Unlike a check for an adjacent piece
// of paving, this flood also notices a missing stair or an isolated lane.
function streets(m) {
  const open = new Set(),
    queue = []
  for (let x = bounds.min; x <= bounds.max; x++)
    for (const r of [-2, 2]) {
      queue.push({ x, r })
      open.add(id(x, r))
    }
  for (const a of queue)
    for (const [dx, dr] of directions) {
      const x = a.x + dx,
        r = a.r + dr,
        k = id(x, r)
      if (
        open.has(k) ||
        !['lane', 'arch', 'gate'].includes(m[k]?.t) ||
        !roadLot(x, r) ||
        !roadConnection(m, a.x, a.r, x, r)
      )
        continue
      open.add(k)
      queue.push(m[k])
    }
  return open
}

function frontage(p, open) {
  if (p.t === 'lane' && open.has(id(p.x, p.r))) return [position(p)]
  const fronts = []
  for (const [u, v] of footprint(p))
    for (const [dx, dr] of directions) {
      const x = u + dx,
        r = v + dr
      if (open.has(id(x, r)) && Math.abs(grade(x, r) - grade(u, v)) <= 0.501) fronts.push({ x, r, dx, dr })
    }
  return fronts
}

function scoreCity(all, byType, fronts, open, gains) {
  const sum = (keys) => keys.split(' ').reduce((n, k) => n + (byType[k]?.length || 0), 0)
  const part = (max, n, target) => max * Math.min(1, Math.sqrt(n / target))
  const connected = open.size - 2 * bounds.count
  const roads = sum('lane arch gate')
  const access = all.filter(
    (p) => !['lane', 'arch', 'gate', 'wall'].includes(p.t) && fronts.get(p).length,
  ).length
  const ferry = hasRiver() ? Math.min(crossings.length, sum('pier dock shipyard')) : 0
  const floors = all.reduce(
    (n, p) => n + (['home', 'court', 'pier'].includes(p.t) ? Math.max(0, (p.level ?? 1) - 1) : 0),
    0,
  )
  const greenery =
    'willow pine elm peach bamboo maple ginkgo plum cedar osmanthus crabapple wisteria banana reeds peony camellia chrysanthemum narcissus loquat'
  const variety = greenery.split(' ').filter((t) => byType[t]).length
  const base = {
    living:
      part(36, sum('home court lodge') + floors * 0.6, 125) +
      part(28, sum('well herbs granary oilPress'), 22) +
      part(24, sum('rice hedge bun noodles fruit'), 40),
    trade:
      part(35, sum('wine tea silk bun noodles fruit florist fish'), 88) +
      part(28, sum('dye silkworm smith joiner kiln parasol incense'), 20) +
      part(25, sum('inn post dock customs shipyard'), 29),
    culture:
      part(35, sum('academy library bookshop paperMill'), 12) +
      part(28, sum('chess qinHouse stage stars'), 10) +
      part(25, sum('temple shrine tower hall'), 10),
    nature:
      part(35, sum(greenery), 150) +
      part(23, variety, 10) +
      part(30, sum('lotus gallery garden rock pavilion') + Math.min(6, pools.length, all.length), 26),
    traffic:
      part(40, connected, 230) * (roads ? connected / roads : 0) +
      part(33, access, 205) +
      part(15, ferry + sum('beacon arch post'), 6),
    peace:
      part(32, sum('wall'), 82) +
      part(30, sum('gate sentry'), 11) +
      part(26, sum('palace courtHall bell drum'), 6),
  }
  return Object.entries(dimensions).map(([id, [name, hint]]) => ({
    id,
    name,
    hint,
    value: Math.min(100, Math.round(base[id]) + gains[id]),
    bonus: gains[id],
  }))
}

// A dense block can contain hundreds of candidate pairs. Survey each
// anchor's vacant lots once, including ordinary lanes that can be restyled.
function gaps(m, sites, cache) {
  const [a, b] = sites
  if (!cache.has(a)) {
    const cells = []
    for (let dx = -5; dx <= 5; dx++)
      for (let dr = Math.abs(dx) - 5; dr <= 5 - Math.abs(dx); dr++) {
        const p = { x: a.x + dx, r: a.r + dr }
        if (!inBounds(p.x, p.r) || publicRoad(p.r) || !sameBank(a, p)) continue
        const old = occupant(m, p.x, p.r)
        if (!old || (old.t === 'lane' && old.look !== imperial)) cells.push(p)
      }
    cache.set(a, cells)
  }
  const cost = (p) => distance(p, a) + distance(p, b)
  return cache
    .get(a)
    .filter((p) => near(b, p))
    .sort((a, b) => cost(a) - cost(b))
}

// Run actual placement validation, including wide courts and local planting
// conditions. An empty draft avoids copying the city while testing a gap.
function complete(m, open, sites, missing, hasFront, cache) {
  const cells = gaps(m, sites, cache)
  for (const t of choices(missing)) {
    for (const p of cells) {
      const { x, r } = p
      if ((t === 'pier' && !isPier(x, r)) || !suitable(t, x, r)) continue
      if (m[id(x, r)] && t !== 'lane') continue
      const tool = asTool(t),
        look = t === 'lane' ? imperial : null
      const result = edit(m, p, tool, look, {})
      if (result.t !== t) continue
      const site = result.next[id(x, r)]
      if (t === 'lane') {
        if (!open.has(id(x, r)) && !connects(m, site, open)) continue
      } else if (!hasFront && !frontage(site, open).length) continue
      return { x, r, t: tool, look, build: t }
    }
  }
}

function connects(m, site, open, from) {
  const { x, r } = site
  const draft = Object.create(m)
  draft[id(x, r)] = site
  if (from && !roadConnection(draft, from.x, from.r, x, r)) return false
  return directions.some(
    ([dx, dr]) => open.has(id(x + dx, r + dr)) && roadConnection(draft, x, r, x + dx, r + dr),
  )
}

// A missing paving stone can be well beyond the shop door. Walk the
// detached section backwards until it can reconnect in a single edit.
function connectRoad(m, site, open) {
  const seen = new Set(),
    queue = footprint(site).map(([x, r]) => ({ x, r }))
  for (const q of queue)
    for (const [dx, dr] of directions) {
      const x = q.x + dx,
        r = q.r + dr,
        k = id(x, r)
      if (seen.has(k) || open.has(k) || !roadLot(x, r)) continue
      if (!q.t && Math.abs(grade(x, r) - grade(q.x, q.r)) > 0.501) continue
      const old = occupant(m, x, r)
      if (old) {
        if (!['lane', 'arch', 'gate'].includes(old.t) || (q.t && !roadConnection(m, q.x, q.r, x, r))) continue
        seen.add(k)
        queue.push(old)
      } else {
        const p = { x, r, t: 'lane' }
        if (connects(m, p, open, q.t ? q : null)) return p
      }
    }
}

function survey(pattern, m, byType, fronts, open, gains) {
  const { slots, primary, secondary, ...info } = pattern
  const groups = slots.map((slot) =>
    slot
      .flatMap((t) => byType[t] ?? [])
      .filter((p) => p.t !== 'lane' || (p.look === imperial && open.has(id(p.x, p.r)))),
  )
  const bonus = dimensions[primary][0] + ' +8 · ' + dimensions[secondary][0] + ' +4'
  const matches = [],
    pairs = [],
    isolated = []
  const order = [0, 1, 2].sort((a, b) => groups[a].length - groups[b].length)
  const [a, b, c] = order
  const linked = (sites) => sites.some((p) => fronts.get(p).length)
  // Begin with the rarest role, usually a stage or landmark. Restrict each
  // subsequent search to its neighbourhood before trying combinations.
  for (const anchor of groups[a]) {
    const others = groups[c].filter((p) => near(p, anchor))
    for (const p of groups[b]) {
      if (!near(p, anchor)) continue
      for (const q of others) {
        if (!near(p, q)) continue
        const sites = []
        sites[a] = anchor
        sites[b] = p
        sites[c] = q
        if (linked(sites)) matches.push(sites)
        else isolated.push(sites)
      }
    }
  }
  const cost = ([p, q, s]) => distance(p, q) + (s ? distance(q, s) + distance(p, s) : 0)
  const used = new Set()
  let count = 0,
    sites = [],
    suggestion = null,
    missing = null,
    hint = ''
  for (const trio of matches.sort((a, b) => cost(a) - cost(b))) {
    if (trio.some((p) => used.has(p))) continue
    if (!count) sites = trio
    count++
    for (const p of trio) used.add(p)
  }
  if (count) {
    gains[primary] += 8
    gains[secondary] += 4
    hint = sites.map((p) => label(p.t)).join(' · ')
  } else {
    const roads = new Map(),
      lots = new Map()
    for (const trio of isolated) {
      for (const p of trio) if (!roads.has(p)) roads.set(p, connectRoad(m, p, open))
      const road = trio.map((p) => roads.get(p)).find(Boolean)
      if (!road) continue
      sites = trio
      suggestion = road
      missing = 'lane'
      hint = '再铺一格路，接入主街'
      break
    }
    if (!suggestion) {
      for (let i = 0; i < 3; i++)
        for (const p of groups[(i + 1) % 3])
          for (const q of groups[(i + 2) % 3]) if (near(p, q)) pairs.push({ i, sites: [p, q] })
      pairs.sort((a, b) => cost(a.sites) - cost(b.sites))
      for (const pair of pairs) {
        const point = complete(m, open, pair.sites, slots[pair.i], linked(pair.sites), lots)
        if (!point) continue
        sites = pair.sites
        missing = point.t
        suggestion = point
        hint = point.build === 'pier' ? '在浅岸用自动营建添木埠' : '再添' + label(point.build) + '即可成坊'
        break
      }
    }
    if (!suggestion) {
      const pair = pairs[0],
        single = groups.find((group) => group.length)?.[0]
      sites = isolated[0] ?? pair?.sites ?? (single ? [single] : [])
      const slot = slots.find((_, i) => !sites.some((p) => groups[i].includes(p)))
      const needed = slot ? choices(slot)[0] : 'lane'
      missing = needed ? asTool(needed) : null
      if (!slot) hint = '修一条通向主街的路'
      else if (slots.some((s) => !choices(s).length)) {
        hint = slots.some((s) => s.includes('pier')) ? '须在有河的地图上营造' : '此地不宜种植所需花木'
        missing = null
      } else if (needed === 'pier') hint = '在浅岸用自动营建添木埠'
      else if (sites.length === 2) hint = '预留临街空地，近旁添' + label(needed)
      else if (sites.length) hint = '在' + label(sites[0].t) + '近旁添' + label(needed)
      else hint = '先在街边建' + label(needed)
    }
  }
  const center = sites.find((p) => fronts.get(p).length && p.t !== 'lane') ?? sites[0] ?? null
  const frontage = sites.flatMap((p) =>
    fronts
      .get(p)
      .filter((q) => q.dr != null)
      .map((q) => ({ ...q, site: position(p) })),
  )
  return {
    ...info,
    bonus,
    formed: count > 0,
    count,
    sites,
    center,
    frontage,
    hint,
    suggestion,
    missing,
    look: suggestion?.look ?? (missing === 'lane' && info.id === 'court' ? imperial : null),
  }
}

export function surveyWards(m) {
  const all = Object.values(m)
  const open = streets(m)
  const byType = Object.create(null),
    fronts = new Map()
  for (const p of all) {
    ;(byType[p.t] ??= []).push(p)
    fronts.set(p, frontage(p, open))
  }
  const gains = Object.fromEntries(Object.keys(dimensions).map((id) => [id, 0]))
  const wards = recipes.map((pattern) => survey(pattern, m, byType, fronts, open, gains))
  const scores = scoreCity(all, byType, fronts, open, gains)
  const score = Math.round(scores.reduce((n, d) => n + d.value, 0) / scores.length)
  const level = levels.filter((t) => score >= t).length
  return {
    wards,
    scores,
    rank: ranks[level - 1],
    level,
    score,
    next: levels[level] ?? null,
    active: wards.filter((w) => w.formed).length,
  }
}
