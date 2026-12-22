import { land, PORT, CLIFF, MARSH, SNOW, CAPITAL } from './land.js'

// The order also matches the atelier portraits in residents.png.
export const trades = {
  neighbour: ['布衣青年', '一身短褐，沿着河街出门。', 'home'],
  woman: ['素衫女子', '低髻素裙，信步过桥。', 'home'],
  elder: ['街坊老翁', '灰白须发，缓步看街景。', 'home'],
  granny: ['邻家阿婆', '一袭布衫，慢慢逛过街巷。', 'home'],
  youngster: ['巷口孩童', '梳着双髻，一路小跑。', 'home'],
  porter: ['挑担货郎', '肩挑两筐果蔬，沿街赶集。', 'fruit bun dock noodles oilPress'],
  lady: ['游春仕女', '高髻簪花，撑一柄纸伞。', 'court garden parasol'],
  traveller: ['行脚客商', '背着青布包袱和一卷货样赶路。', 'inn silk dock incense parasol smith'],
  scholar: ['负笈书生', '乌巾白襕衫，负笈往学舍读书。', 'academy library bookshop chess paperMill'],
  florist: ['卖花娘', '花篮挎在腕上，沿街送花。', 'florist wisteria peony chrysanthemum camellia narcissus'],
  monk: ['云游僧', '披赭色袈裟，颈挂念珠。', 'tower temple shrine'],
  angler: ['渔翁', '戴竹笠，挎鱼篓，肩上斜挑钓竿。', 'fish fishing shipyard pier'],
  runner: ['驿使', '束红巾，斜背文书，脚步格外快。', 'post gate courtHall'],
  herbalist: ['采药人', '背着药篓，野草和药叶探出篓沿。', 'herbs hedge lodge'],
  child: ['拨浪鼓童子', '扎着双髻，边走边摇拨浪鼓。', 'home court'],
  musician: ['琵琶伎', '左手按弦，右手轻拨曲颈琵琶。', 'stage wine qinHouse'],
  farmer: ['农人', '草帽短褐，背负一捆金黄稻穗。', 'granary rice windmill well oilPress'],
  clerk: ['文吏', '平脚幞头、绿公服，双手捧着封好的文书。', 'palace customs courtHall'],
  fan: ['持扇茶客', '摇着一柄画梅团扇，沿街纳凉。', 'tea pavilion gallery chess'],
  light: ['提灯人', '夜行时提一盏流苏灯。', 'lane gate'],
  teaMaster: ['茶博士', '端着一壶两盏，穿梭于茶坊门前。', 'tea inn'],
  baker: ['蒸饼师傅', '头缠白巾，托着两屉刚出锅的蒸饼。', 'bun inn noodles'],
  weaver: ['绣娘', '臂挽彩绢，手里是未绣完的莲花绷子。', 'silk dye silkworm'],
  potter: ['瓷匠', '腰系围裙，捧着新出窑的青瓷瓶。', 'kiln'],
  carpenter: ['木匠', '背着木料，肩头露出一把曲尺。', 'shipyard dock mill joiner'],
  juggler: ['杂耍艺人', '抛起三枚彩丸，轮流接住再抛出。', 'stage fruit'],
  doctor: ['走方郎中', '背药箱，提葫芦，摇着铜铃走街串巷。', 'herbs post'],
  pinwheel: ['风车小童', '举着彩纸风车，一路迎风小跑。', 'home court'],
  teller: ['说书先生', '白须青衫，手摇折扇讲着城里的故事。', 'wine tea stage bookshop'],
  watchman: ['打更人', '灯夜巡街，提着铜锣报更。', 'gate sentry wall'],
}
export const jobs = Object.keys(trades)
const locals = {
  [PORT]: ['angler', 'traveller', 'carpenter'],
  [CLIFF]: ['herbalist', 'monk'],
  [MARSH]: ['angler', 'florist'],
  [CAPITAL]: ['clerk', 'scholar', 'teller'],
  [SNOW]: ['runner', 'monk'],
  1: ['monk', 'herbalist'],
  2: ['angler', 'lady', 'weaver'],
  3: ['farmer', 'porter', 'pinwheel'],
}
export const commoners = ['neighbour', 'woman', 'elder', 'granny', 'youngster']
export const groups = {
  街坊人家: commoners,
  市井百工: [
    'porter',
    'florist',
    'farmer',
    'herbalist',
    'angler',
    'teaMaster',
    'baker',
    'weaver',
    'potter',
    'carpenter',
    'doctor',
  ],
  文士行旅: ['traveller', 'runner', 'monk', 'clerk', 'scholar', 'watchman', 'light'],
  游艺闲情: ['lady', 'child', 'musician', 'fan', 'teller', 'juggler', 'pinwheel'],
}
export const nightRoles = ['light', 'watchman']
export const warmOnly = (job) => land.kind === SNOW && ['fan', 'florist'].includes(job)
export const venues = Object.fromEntries(jobs.map((job) => [job, trades[job][2].split(' ')]))
export function residents(m, count, night) {
  const built = new Set(Object.values(m).map((p) => p.t))
  const native = locals[land.kind] ?? ['traveller', 'lady']
  const specialists = jobs.filter(
    (job) =>
      !commoners.includes(job) &&
      !warmOnly(job) &&
      !nightRoles.includes(job) &&
      venues[job].some((t) => built.has(t)),
  )
  const available = new Set()
  if (night) {
    available.add('light')
    if (venues.watchman.some((t) => built.has(t))) available.add('watchman')
  }
  for (const job of [...specialists, ...native, 'lady', 'child', 'porter', 'traveller']) available.add(job)
  const staff = [...available],
    seed = land.citySeed ?? land.seed
  const weighted = [...staff, ...native, ...(night ? ['light', 'light'] : [])]
  // A majority of the people in every street wear plain everyday clothes.
  // Interleave ages and occupations to vary the crowd along each route.
  const ordinary = [
    'neighbour',
    'woman',
    'granny',
    'youngster',
    'elder',
    'neighbour',
    'woman',
    'neighbour',
    'woman',
  ]
  let local = 0,
    worker = 0
  return Array.from({ length: count }, (_, i) => {
    if (i % 5 !== 1 && i % 5 !== 4) {
      const k = local++
      if (k < commoners.length) return commoners[(k + seed) % commoners.length]
      return ordinary[(Math.imul(k + seed + 3, 0x9e3779b1) >>> 0) % ordinary.length]
    }
    const j = worker++
    if (j < staff.length) return staff[j]
    const k = Math.imul(j + seed + 19, 0x9e3779b1) >>> 0
    return weighted[Math.floor((k / 4294967296) * weighted.length)]
  })
}
