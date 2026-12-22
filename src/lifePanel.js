import { icon } from './icons.js'
import { jobs, trades } from './residents.js'
import { types } from './world.js'
import { prosperityRanks } from './wards.js'
import { tales } from './tales.js'
import { periods, loads } from './dailyLife.js'
import { festivals, festivalAt, dayScenes } from './festivalCalendar.js'
import { dateLabel } from './phenology.js'

function add(parent, tag, cls, label) {
  const child = document.createElement(tag)
  if (cls) child.className = cls
  if (label != null) child.textContent = label
  parent.append(child)
  return child
}
function action(parent, label, fn, cls = 'lifeAction', active) {
  const node = add(parent, 'button', cls, label)
  node.onclick = fn
  if (active != null) node.setAttribute('aria-pressed', String(active))
  return node
}
function portrait(parent, job) {
  const i = jobs.indexOf(job)
  const img = add(parent, 'span', 'lifePortrait')
  img.style.backgroundPosition =
    (i % 5) * 25 + '% ' + (Math.floor(i / 5) * 100) / (Math.ceil(jobs.length / 5) - 1) + '%'
  img.setAttribute('aria-hidden', 'true')
}
const placeName = (p) => types[p?.t]?.[0] ?? '街巷'
export function walkingText(person) {
  const l = person.life
  return (
    [
      l.activity,
      l.cargo && !l.activity?.includes(l.cargo) ? l.cargo : null,
      l.destination && placeName(l.destination),
    ]
      .filter(Boolean)
      .join(' · ') || '闲步游城'
  )
}

function wards(content, { view, seeWard }) {
  const report = view.report
  const summary = add(content, 'div', 'townRoll')
  const rank = action(
    summary,
    null,
    () => {
      legend.hidden = !legend.hidden
      rank.setAttribute('aria-expanded', String(!legend.hidden))
    },
    'townRank',
  )
  rank.setAttribute('aria-expanded', 'false')
  rank.title = '查看晋级条件和繁荣效果'
  add(rank, 'small', null, '繁荣 ' + report.score + ' / 100')
  add(rank, 'strong', null, report.rank)
  add(rank, 'small', null, report.next ? '差 ' + (report.next - report.score) + ' 分晋级' : '查看六等')
  const meters = add(summary, 'div', 'townScores')
  const legend = add(content, 'div', 'townLegend')
  legend.hidden = true
  const steps = add(legend, 'div')
  for (const [i, { name, threshold }] of prosperityRanks.entries()) {
    const item = add(steps, 'span', i === report.level - 1 ? 'now' : '', name)
    add(item, 'small', null, threshold + ' 分')
  }
  add(
    legend,
    'small',
    null,
    '六项取平均得出繁荣度。小城越繁华，出门的人越多，奇遇间隔也会缩短。街道与桥梁仍有人数上限。',
  )
  const guide = add(content, 'div', 'lifeGuide')
  const detail = (score) => {
    for (const node of meters.children) node.classList.toggle('chosen', node.dataset.score === score.id)
    guide.textContent =
      score.name + ' · ' + score.hint + (score.bonus ? '。街坊已加 ' + score.bonus + ' 分。' : '。')
  }
  for (const score of report.scores) {
    const entry = action(meters, null, () => detail(score), 'townMeter')
    entry.title = score.hint
    entry.dataset.score = score.id
    add(entry, 'span', null, score.name)
    add(entry, 'b', null, score.value)
    const bar = add(entry, 'i')
    add(bar, 'i').style.width = score.value + '%'
  }
  detail(report.scores.reduce((a, b) => (a.value <= b.value ? a : b)))
  const intro = add(content, 'div', 'lifeIntro')
  add(intro, 'b', null, '十坊图录  ' + report.active + ' / 10')
  add(intro, 'small', null, '同岸三处两两相距五格内，横纵相加，至少一处通主街。')
  const cards = add(content, 'div', 'lifeCards')
  for (const item of report.wards) {
    const card = add(cards, 'article', 'wardCard' + (item.formed ? ' formed' : ''))
    card.dataset.ward = item.id
    const top = add(card, 'div', 'wardTop')
    top.append(icon(item.icon, 0))
    const main = add(top, 'div')
    add(main, 'b', null, item.name)
    add(main, 'small', null, item.recipe)
    add(
      top,
      'span',
      null,
      item.formed ? (item.count > 1 ? item.count + ' 处' : '成坊') : item.suggestion ? '差一格' : '待建',
    )
    const row = add(card, 'div', 'wardHint')
    add(row, 'small', null, item.formed ? item.description : item.hint)
    if (item.formed || item.missing)
      action(row, item.formed ? '探访' : item.suggestion ? '定位营建' : '选取', () => seeWard(item))
    const info = add(card, 'details')
    add(info, 'summary', null, item.bonus + '  ·  详览')
    add(
      info,
      'small',
      null,
      (item.formed ? '此处由 ' + item.hint + ' 组成。' : '') +
        (item.alternatives ? item.alternatives + '。' : '') +
        '同类街坊只加分一次。',
    )
  }
}

function people(content, { view, cycle, setPeriod, follow, pick, population, focusPlot }) {
  const bar = add(content, 'div', 'dayHours')
  action(bar, '自动', () => setPeriod(null), 'lifeAction', cycle.auto.mode)
  for (const [i, name] of periods.entries()) {
    const hour = action(bar, name, () => setPeriod(i), 'lifeHour', view.period === i)
    add(hour, 'small', null, dayScenes[i])
  }
  const head = add(content, 'div', 'lifeIntro')
  add(head, 'b', null, '街上 ' + view.people.length + ' 人')
  action(head, '人物图鉴', population)
  if (!view.people.length) {
    add(content, 'div', 'lifeGuide', '添些民居和店铺，接通街巷，就有人家在此安居。')
    return
  }
  action(head, '在街上点选', pick)
  add(content, 'div', 'lifeGuide', '这里记录此刻出门的街坊。点住处或营生可前往，点随行可一路跟看。')
  const cards = add(content, 'div', 'lifeCards')
  for (const p of view.people) {
    const life = p.life
    const card = add(cards, 'article', 'citizenCard')
    portrait(card, p.job)
    const text = add(card, 'div')
    add(text, 'b', null, life.name)
    add(text, 'small', null, ' · ' + trades[p.job][0])
    const links = add(text, 'div', 'citizenSites')
    if (life.home) action(links, '居于' + placeName(life.home), () => focusPlot(life.home), 'placeLink')
    else add(links, 'small', null, '行旅')
    if (life.work) action(links, '常去' + placeName(life.work), () => focusPlot(life.work), 'placeLink')
    add(text, 'small', 'lifeActivity', walkingText(p))
    action(card, '随行', () => follow(p))
  }
}

function transport(content, { view, follow, focusPlot, watchCart }) {
  const life = view.dailyLife
  const head = add(content, 'div', 'lifeIntro')
  add(head, 'b', null, '行商货路  ' + life.lines.length + ' 条')
  if (view.cart?.wagon.visible && watchCart) action(head, '随牛车', watchCart).id = 'watchCart'
  add(head, 'small', null, '本次游城已交付 ' + life.delivered + ' 件')
  add(
    content,
    'div',
    'lifeGuide',
    life.period === 7
      ? '更深歇业，途中货物送达后，卯时再发新货。'
      : '沿相通的街巷布置作坊和铺面，避开桥头，留些民居供脚夫安家。',
  )
  const lines = add(content, 'div', 'lifeLines')
  if (!life.lines.length)
    add(lines, 'div', 'lifeGuide', '尚无货路。可先在同岸主街旁建一座染坊和一间绸铺，再添几间民居。')
  for (const line of life.lines) {
    const row = add(lines, 'article', 'tradeRoute')
    row.append(icon(line.from.t, 0))
    const text = add(row, 'div')
    const path = add(text, 'div', 'cargoPath')
    add(path, 'b', null, line.goods)
    action(path, placeName(line.from), () => focusPlot(line.from), 'placeLink')
    add(path, 'span', null, '→')
    action(path, placeName(line.to), () => focusPlot(line.to), 'placeLink')
    const person = line.courier
    add(
      text,
      'small',
      null,
      (person ? person.life.name + ' · ' + walkingText(person) : '待发') +
        ' · 已送 ' +
        line.delivered +
        ' 件',
    )
    if (person) action(row, '随货同行', () => follow(person))
  }
  const manual = add(content, 'div', 'cargoGuide')
  add(manual, 'b', null, '货物从何处来')
  for (const [goods, from, to] of loads) {
    const line = add(manual, 'div')
    add(line, 'span', null, goods)
    add(line, 'small', null, types[from][0] + ' → ' + to.map((t) => types[t][0]).join('、'))
  }
}

const riddles = [
  ['日月并肩，合成一字。', '明', '朋', '映'],
  ['一口咬掉牛尾巴。', '告', '生', '午'],
  ['一边水，一边山，猜一个字。', '汕', '仙', '岩'],
  ['两木并肩立。', '林', '森', '树'],
  ['一身红衣裳，肚里亮堂堂，白日挂檐下，夜间照街坊。', '灯笼', '折扇', '花篮'],
]
function lanternRiddle(root) {
  const box = add(root, 'div', 'riddleBox')
  let index = Math.floor(Math.random() * riddles.length)
  function draw() {
    box.replaceChildren()
    const [question, ...answers] = riddles[index]
    const msg = add(box, 'small', null, '灯谜 · ' + question)
    const offset = Math.floor(Math.random() * answers.length)
    for (let j = 0; j < answers.length; j++) {
      const answer = answers[(j + offset) % answers.length]
      const choice = action(box, answer, () => {
        if (answer !== answers[0]) {
          choice.disabled = true
          msg.textContent = '再想想 · ' + question
          return
        }
        box.replaceChildren()
        add(box, 'small', null, '猜中了！谜底是「' + answer + '」。')
        action(box, '再猜一签', () => {
          index = (index + 1) % riddles.length
          draw()
        })
      })
    }
  }
  draw()
}

function holidays(content, { view, cycle, setFestival, visitFestival, eventFor, watch }) {
  const now = festivalAt(view.flowerDay, cycle.festival)
  const head = add(content, 'div', 'lifeIntro')
  add(head, 'b', null, '花历 · ' + dateLabel(view.flowerDay))
  for (const [id, name] of [
    ['auto', '随花历'],
    ['off', '不设节'],
  ])
    action(head, name, () => setFestival(id), 'lifeAction', cycle.festival === id)
  add(
    content,
    'div',
    'lifeGuide',
    '节期按小城花历循环，与现实农历日期有别。点选节日可常驻，季节、天气和时辰照常流转。',
  )
  if (now) {
    const scene = add(content, 'div', 'festivalScene')
    const copy = add(scene, 'div')
    add(copy, 'b', null, now.name + ' · ' + now.title)
    add(copy, 'small', null, now.story)
    if (view.festivalArt.focus) action(scene, '前往观景', visitFestival)
    const event = eventFor(now)
    if (event) action(scene, event.title, () => watch(event.id))
    else {
      const story = tales.find((o) => o.id === now.tale)
      if (story) add(copy, 'small', null, story.title + ' · ' + story.when)
    }
    if (now.id === 'lantern') lanternRiddle(content)
  }
  const cards = add(content, 'div', 'festivalList')
  for (const [i, f] of festivals.entries()) {
    const card = action(cards, null, () => setFestival(f.id), 'festivalCard', now === f)
    card.dataset.festival = f.id
    const art = add(card, 'span', 'feastMiniature')
    art.style.backgroundPosition = (i % 5) * 25 + '% ' + Math.floor(i / 5) * 100 + '%'
    art.setAttribute('aria-hidden', 'true')
    const text = add(card, 'div')
    add(text, 'b', null, f.name)
    add(text, 'small', null, f.title)
    add(text, 'small', null, dateLabel(f.start) + '起')
  }
}

export function lifePanel(content, tab, options) {
  const tabs = add(content, 'nav', 'lifeTabs')
  tabs.setAttribute('aria-label', '城中百态')
  const pages = {
    wards: ['街坊', wards],
    people: ['百姓', people],
    transport: ['百业', transport],
    holidays: ['节庆', holidays],
  }
  for (const [id, [title]] of Object.entries(pages)) {
    const button = action(tabs, title, () => options.open(id), '', id === tab)
    button.dataset.chapter = id
  }
  const page = add(content, 'section', 'lifePage')
  pages[tab][1](page, options)
}
