import { brushes, foundations, terrainStroke, surfaceText } from './earthworks.js'
import { setupEarthPanel } from './earthPanel.js'
import { originLand, liveMap, cleanName } from './mapIdentity.js'
import { sites, slot } from './capitals.js'
import { vistas, vistaIntact } from './lakeGardens.js'
import { expansionPlan } from './sitePlans.js'
import { startOpening } from './opening.js'
import license from '../LICENSE'
import threeLicense from '../assets/three-license.txt'
import fontLicense from '../assets/font-license.txt'
import { lifePanel, walkingText } from './lifePanel.js'
import { festivalAt } from './festivalCalendar.js'
import { periods } from './dailyLife.js'
import { SkyCycle } from './flow.js'
import { coats } from './companions.js'
import { tales } from './tales.js'
import { dayIndex, flowerStage, quarters } from './phenology.js'
import { almanac, openAlmanac, showFlowerDate } from './almanac.js'
import { climateFor, hours } from './climate.js'
import { species } from './birds.js'
import { jobs, trades, groups, commoners, nightRoles, warmOnly, venues } from './residents.js'
import { styleName } from './neighbourhoods.js'
import { inSeason, isPlanting, habitatHint, localPlant } from './habitat.js'
import { form, forms, isLook } from './looks.js'
import { streetside } from './shops.js'
import { setupCatalogue } from './catalogue.js'
import { chooseScene, nameField, gridSize } from './chooser.js'
import { saveKey as key, readCurrent, readSlot, remember, savedTowns, deleteTowns, archiveNote } from './archive.js'
import { SaveSession } from './saveSession.js'
import { album } from './album.js'
import { isPier, range, traceRoad, fill, plan, height, modular, pigments } from './blocks.js'
import { land, cityName, regionName, configure, peak, hasRiver, pools } from './land.js'
import { Events } from './events.js'
import { Model } from './scene.js'
import { plotMark, sitePreview } from './selection.js'
import { icon, loadArt } from './icons.js'
import {
  alignFishing,
  buildingGrade,
  zAt,
  id,
  types,
  occupant,
  footprint,
  wideFront,
  stats,
  capacity,
  town,
  edit,
  book,
  fieldNote,
  valid,
  clamp,
} from './world.js'
import { townMusic } from './musicPanel.js'
import { stamp, el, paper, boardSpace } from './ui.js'
import { skySeconds, strokeKind, strokeCue } from './brushwork.js'
import { soundStroke } from './strokeSound.js'

const events = new Events()
const { music, panel: musicPanel } = townMusic(notice)
const toggleAudio = () => music.toggle()
function finishStroke(kind, lots = [], sculpt = false) {
  const cue = strokeCue(kind, music.key, view.skyBlend.value)
  view.settle(lots, cue, sculpt)
  soundStroke(cue)
}
const undo = [],
  redo = [],
  collected = new Set(),
  opts = el('options'),
  ui = el('ui'),
  dialog = el('panel')
configure(originLand())
let map = town(),
  mode = 0,
  climate = climateFor(land.kind),
  cycle = new SkyCycle({ climate }),
  showClimate,
  tool = 'auto',
  chosenLook = null,
  chosenRoad = 0,
  painting = false,
  layout,
  view,
  lastTool = 'auto',
  paused = false,
  noticeTimer,
  storage,
  saves,
  startupNotice,
  canSave = true
function notice(s, priority = 1) {
  const o = el('notice')
  if (!o.hidden && Number(o.dataset.priority) > priority) return
  if (!priority && (dialog.open || !o.hidden || ui.hidden || painting || sculpting || !opts.hidden || !el('choices').hidden))
    return
  clearTimeout(noticeTimer)
  o.dataset.priority = priority
  o.textContent = s
  o.hidden = false
  noticeTimer = setTimeout(() => (o.hidden = true), priority === 2 ? 5200 : 2100)
}
function restorePavilions(m, data) {
  const next = alignFishing(m)
  if (next === m) return m
  try {
    const backup = key + '.' + slot(land) + '.beforeFishingPiers'
    if (storage.getItem(backup) === null) storage.setItem(backup, JSON.stringify(data))
  } catch {
    // Do not overwrite a save if its original layout could not be backed up.
    canSave = false
    notice('本地空间不足，原存档保留，本次调整仅在当前页面生效', 2)
  }
  return next
}
function discoveries(data) {
  if (Array.isArray(data.events))
    for (const k of data.events) if (book.some(([id]) => id === k)) collected.add(k)
  if (Array.isArray(data.encounters))
    for (const k of data.encounters) if (tales.some((o) => o.id === k)) events.tales.seen.add(k)
}
function restore() {
  try {
    storage = localStorage
    saves = new SaveSession(storage)
    const { data, recovered, writable, damaged } = readCurrent(storage)
    canSave = writable
    if (!writable) startupNotice = '无法备份异常存档，已保留原件，本局暂不保存'
    else if (recovered) startupNotice = '已从本机存档恢复「' + cityName(data.land) + '」'
    else if (damaged) startupNotice = '未找到完整的小城，异常存档已另行备份'
    if (!data) return
    configure(liveMap(data.land))
    const m = {}
    for (let p of data.plots)
      if ((valid(p.x, p.r) || isPier(p.x, p.r)) && Object.hasOwn(types, p.t)) m[id(p.x, p.r)] = p
    map = restorePavilions(m, data)
    if ([0, 1, 2].includes(data.mode)) mode = data.mode
    climate = climateFor(land.kind, data.climate)
    cycle = new SkyCycle({ ...data, climate })
    discoveries(data)
  } catch {
    canSave = false
    startupNotice = '无法读取本地进度，原存档保留，本局暂不保存'
  }
}
const plantingMap = () =>
  [land.kind, land.city, land.size, land.survey, hasRiver(), land.seed, pools.length].join('-')
let sculpting = false,
  brushState,
  protectedSites
function terrainHistory() {
  el('earth-undo').disabled = undo.at(-1)?.map !== map
  el('earth-redo').disabled = redo.at(-1)?.map !== map
}
function setSculpt(active) {
  if (sculpting === active) return
  if (active && painting) setPainting()
  sculpting = active
  closeList()
  openAlmanac(false)
  view.hover(null)
  el('world').classList.toggle('sculpt', active)
  el('sculpt').setAttribute('aria-expanded', String(active))
  el('workbench').hidden = active
  el('earthPanel').hidden = !active
  el('hover').hidden = true
  if (active) {
    protectedSites = foundations()
    terrainHistory()
    notice('拖刷空地 · 右键拖动平移 · 按 D 或点完成退出')
  } else el('notice').hidden = true
}
function sync(changed, announce = true) {
  if (sculpting) terrainHistory()
  if (opts.dataset.biome !== plantingMap()) {
    opts.dataset.biome = plantingMap()
    if (!inSeason(lastTool)) lastTool = 'trees'
    if (!inSeason(tool)) {
      tool = 'trees'
      chosenLook = null
      closeList()
    }
    if (el('tabs')) {
      el('tabs').querySelector('[aria-pressed="true"]')?.click()
      tools()
    }
  }
  layout = plan(map)
  displayName()
  const s = stats(map, layout)
  const newEvent = book.find(([k]) => s.events.has(k) && !collected.has(k))
  let caption = announce && newEvent && '风物入册 · ' + newEvent[1]
  for (let k of s.events) collected.add(k)
  const open =
    capacity() - Object.values(map).reduce((sum, p) => sum + (p.plaza ? 9 : wideFront(p) ? 3 : 1), 0)
  el('vacant').textContent = open
  el('pop').textContent = s.people
  el('homes').textContent = s.count
  el('progress').textContent = collected.size + ' / ' + book.length
  showClimate(climate, mode, cycle.auto)
  view.hover(null)
  el('hover').hidden = true
  const former = view.report
  const fresh = (view.spec !== land && view.town !== map) || changed === 'city'
  view.setTown(map, mode, changed, climate, layout, s)
  const report = view.report
  events.tales.prosperityLevel = report.level
  el('lifeRank').textContent = report.rank
  el('lifeOpen').title = '繁荣 ' + report.score + ' · 街坊 ' + report.active + '/10 · L'
  if (announce && !fresh && former) {
    const ward = report.wards.find((w, i) => w.formed && !former.wards[i].formed)
    if (ward) caption = '街坊初成 · ' + ward.name + ' · ' + ward.bonus
    else if (report.level > former.level) caption = '小城晋升 · ' + report.rank
  }
  view.flowerDay = cycle.day(climate.season)
  events.set(map, mode, climate)
  showFlowerDate(climate.season, view.flowerDay)
  syncLife(fresh, fresh)
  save()
  if (caption) notice(caption)
  return !!caption
}
function snapshot() {
  return {
    land,
    plots: Object.values(map),
    savedAt: Date.now(),
    events: [...collected],
    encounters: [...events.tales.seen],
    mode,
    climate,
    auto: cycle.auto,
    dayPhase: cycle.dayPhase,
    festival: cycle.festival,
    flowerDay: cycle.day(climate.season),
  }
}
function save() {
  if (canSave)
    try {
      const data = snapshot()
      const oldBranch = saves.branch
      const result = saves.write(data)
      if (result === 'branch' && !oldBranch) notice('已有新进度，本页改动已分存到「营造历史」', 2)
      if (result === 'saved') discoveries(data)
    } catch {
      canSave = false
      notice('无法写入存档，请到「营造历史」导出本城', 2)
    }
}
let notifiedOtherPage = false
function checkOtherPage() {
  if (canSave && !notifiedOtherPage && !document.hidden && saves.changed()) {
    notifiedOtherPage = true
    notice('其他页面已有新进度，可在「营造历史」载入', 2)
  }
}
function readTown(kind) {
  if (kind === slot(land)) return snapshot()
  return storage ? readSlot(storage, kind) : null
}
function archivePrior(spec, next) {
  if (!canSave) return
  try {
    remember(storage, readTown(slot(spec)), { land: spec, plots: Object.values(next) })
  } catch {
    // Never overwrite a live slot if its previous layout could not be archived.
    canSave = false
    notice('未能保存旧城，原存档保留。本次操作仅在当前页面生效。', 2)
  }
}
function commit(next, changed, spec = land, saved, replace = false) {
  if (replace) archivePrior(spec, next)
  undo.push({ map, land, climate, mode, cycle: replace ? cycle.copy() : cycle, replace })
  if (spec !== land) {
    if (slot(spec) !== slot(land)) save()
    if (slot(spec) !== slot(land) || saved?.climate) {
      climate = climateFor(spec.kind, saved?.climate)
      mode = [0, 1, 2].includes(saved?.mode) ? saved.mode : 0
      cycle = new SkyCycle({ ...saved, climate })
    }
    configure(spec)
  }
  if (undo.length > 90) undo.shift()
  redo.length = 0
  map = saved ? restorePavilions(next, saved) : next
  return sync(changed)
}
function history(from, to) {
  if (!from.length || (sculpting && from.at(-1).map !== map)) return
  const prev = from.pop()
  if (prev.replace) archivePrior(prev.land, prev.map)
  to.push({ map, land, climate, mode, cycle, replace: prev.replace })
  // Sculpting creates a fresh terrain specification, but stays in
  // the same town. Carry any later title across that undo boundary.
  if (!prev.replace && land !== prev.land) {
    if (land.name) prev.land.name = land.name
    else delete prev.land.name
  }
  map = prev.map
  if (slot(land) !== slot(prev.land) || prev.replace) {
    climate = prev.climate
    mode = prev.mode
    cycle = prev.cycle
  }
  configure(prev.land)
  sync()
  finishStroke(from === undo ? 'remove' : 'change')
}
function place(p, action = tool) {
  const result = edit(map, p, action, chosenLook)
  if (result.error) {
    notice(result.error)
    return
  }
  const k = id(p.x, p.r)
  const old = occupant(map, p.x, p.r)
  const target = result.next[k] ?? old ?? p
  const announced = commit(result.next, k)
  finishStroke(plotMark(action, result), [target])
  // A newly earned view or ward gets the single caption for this edit.
  if (announced) return
  if (isLook(result.restyled, result.t)) notice(types[result.t][0] + ' · ' + forms(result.t)[result.restyled])
  else if (result.t) {
    const g = layout.get(k)
    if (g?.active)
      notice(g.name + ' · ' + g.cells.length + ' 格' + (g.high ? ' · 最高 ' + g.high + ' 层' : ''))
    else if (old && old.t !== result.t) notice(types[old.t][0] + ' → ' + types[result.t][0])
    else if (action === 'trees' || (action === 'auto' && !old && result.t !== 'home'))
      notice(types[result.t][0])
  }
}
function setPainting() {
  if (sculpting) setSculpt(false)
  if (tool === 'restyle') chooseTool('restyle')
  painting = !painting
  view.dirty = true
  el('paint').classList.toggle('on', painting)
  el('paint').setAttribute('aria-pressed', String(painting))
  el('world').classList.toggle('drawing', painting)
  if (tool === 'fishing' && painting) return notice('拖出矩形，沿浅水格或支流岸边连建钓亭')
  if (tool === 'trees' && painting) return notice('拖出矩形栽植 · 栽满后再拖可换品种')
  if (tool === 'lane')
    return notice(painting ? '拖出矩形铺路 · 会保留房屋和花木' : '拖动铺一条路 · 自动绕开障碍')
  notice(painting ? '拖出矩形连建 · 再拖一遍加层' : '已恢复拖动视角')
}
const shortcuts = [
  ['auto', '自动营建'],
  ...Object.entries(pigments).map(([k, [label]]) => [k, label + '瓦']),
  ['trees', '花木'],
  ['lane', '铺设道路'],
  ['wall', '城墙'],
  ['more', '全部建筑'],
]
function closeList() {
  opts.hidden = true
  el('choices').hidden = true
  el('tray').querySelector('[data-type="more"]')?.setAttribute('aria-expanded', 'false')
}
function chooseLook(t) {
  chooseTool(t)
  const panel = el('choices')
  const road = t === 'lane'
  const tip = Object.hasOwn(streetside, t) ? '占一格 · 临路朝街' : habitatHint(t) || '选择外观'
  panel.classList.toggle('roads', road)
  panel.setAttribute('aria-label', road ? '选择道路' : '外观')
  panel.replaceChildren()
  const title = document.createElement('div')
  title.innerHTML =
    '<b>' +
    types[t][0] +
    '</b>' +
    (road ? '拖动铺路 · B 成片铺设' : tip) +
    '<button aria-label="关闭选择">' +
    stamp('close') +
    '</button>'
  title.lastElementChild.onclick = closeList
  panel.append(title)
  const create = (v, name) => {
    const btn = document.createElement('button')
    btn.dataset.look = v ?? 'auto'
    if (v === null) btn.innerHTML = stamp('dice')
    else btn.append(icon(t, v))
    btn.append(name)
    btn.setAttribute('aria-pressed', String(v === chosenLook))
    btn.onclick = () => {
      chosenLook = v
      if (road) chosenRoad = v
      closeList()
      view.hover(null)
      tools()
    }
    panel.append(btn)
  }
  if (!road) create(null, '随地搭配')
  forms(t).forEach((name, i) => create(i, name))
  panel.hidden = false
}
function chooseTool(t) {
  if (sculpting) setSculpt(false)
  const mode = t === 'erase' || t === 'restyle'
  if (mode) {
    if (tool === t) t = lastTool
    else if (!['restyle', 'erase'].includes(tool)) lastTool = tool
  } else if (t !== tool) chosenLook = null
  if (t === 'restyle' && painting) setPainting()
  tool = t
  if (t === 'lane') chosenLook = chosenRoad
  view.hover(null)
  el('hover').hidden = true
  closeList()
  tools()
  if (t === 'restyle') {
    notice('点建筑、花木或道路换样 · 再按 F 返回')
  }
  if (t === 'fishing') notice('钓亭 · 选沿河亮格营建')
  if (t === 'trees') notice('随地栽植 · 再点换品种 · F 换造型')
  if (t === 'auto') notice('空地起屋 · 临街随邻铺搭配 · 连建成排')
  if (t === 'palace') notice('皇宫横占三格，点相连空地的中间')
}
function tools() {
  const tray = el('tray')
  const fromList = !['restyle', 'erase'].includes(tool) && !shortcuts.some(([t]) => t === tool)
  if (!tray.childElementCount) {
    for (const [idx, [t, label]] of shortcuts.entries()) {
      const btn = document.createElement('button')
      btn.dataset.type = t
      btn.setAttribute('aria-label', label)
      btn.setAttribute('aria-keyshortcuts', String(idx + 1))
      btn.dataset.hint = label + ' · ' + (idx + 1)
      btn.dataset.caption = ['营建', '朱砂', '青瓷', '秋黄', '黛蓝', '花木', '道路', '城墙', '图录'][idx]
      if (t === 'lane') btn.innerHTML = stamp('paving')
      else if (t === 'more') {
        btn.setAttribute('aria-controls', 'options')
        btn.setAttribute('aria-expanded', 'false')
      } else btn.innerHTML = stamp(t)
      btn.onclick = () => {
        if (t === 'lane' && !el('choices').hidden && tool === 'lane') return closeList()
        if (t === 'wall' || t === 'lane') return chooseLook(t)
        if (t !== 'more') return chooseTool(t)
        el('choices').hidden = true
        opts.hidden = !opts.hidden
        if (!opts.hidden) el('notice').hidden = true
        btn.setAttribute('aria-expanded', String(!opts.hidden))
      }
      tray.append(btn)
    }
    setupCatalogue(opts, chooseLook)
  }
  const treeTool = tray.querySelector('[data-type="trees"]')
  treeTool.dataset.hint = regionName(land) + ' · 随地栽植 · 6'
  if (treeTool.dataset.biome !== plantingMap()) {
    treeTool.dataset.biome = plantingMap()
    if (land.kind === 0) treeTool.innerHTML = stamp('trees')
    else treeTool.replaceChildren(icon(localPlant(0, 4), 0))
  }
  const lane = tray.querySelector('[data-type="lane"]')
  lane.dataset.hint = '道路 · ' + forms('lane')[chosenRoad] + ' · 7'
  if (tool === 'lane') lane.replaceChildren(icon('lane', chosenRoad))
  else lane.innerHTML = stamp('paving')
  const more = tray.lastElementChild
  if (fromList) more.replaceChildren(icon(tool, chosenLook ?? 0))
  else more.innerHTML = stamp('catalogue')
  more.dataset.caption = fromList ? types[tool][0].slice(0, 4) : '图录'
  more.dataset.hint = fromList
    ? [types[tool][0], isLook(chosenLook) ? forms(tool)[chosenLook] : '随地搭配', '全部建筑'].join(' · ')
    : '全部建筑 · 9'
  for (const btn of document.querySelectorAll('#tools button[data-type]')) {
    const current = btn.dataset.type === tool || (btn === more && fromList)
    btn.setAttribute('aria-pressed', String(current))
  }
  el('restyle').setAttribute('aria-pressed', String(tool === 'restyle'))
  el('erase').setAttribute('aria-pressed', String(tool === 'erase'))
}
// Let the chosen subject move, then put the town clock back in the state
// the player left it in. The sky remains fixed while the camera follows.
let pickingPerson = false
let holiday = null
function syncPeriod() {
  const index = cycle.period(mode)
  if (index === view.period) return
  view.period = index
  view.dailyLife.update(events.clock, mode, index)
  el('lifeClock').textContent = periods[index]
  view.needsWalk = view.dirty = true
}
function syncLife(fresh = false, manual = false) {
  syncPeriod()
  const f = festivalAt(cycle.day(climate.season), cycle.festival)
  if (fresh || f !== holiday) {
    if (f && !fresh && cycle.festival === 'auto' && !ui.hidden)
      notice(f.name + ' · ' + f.title, 0)
    if (f?.id === 'lantern' && mode === 2) events.lightStart = events.clock + 0.4
  }
  holiday = f
  music.scene({ ...climate, mode, kind: land.kind, city: land.city, river: hasRiver(), festival: f?.id }, manual)
  if (view.festivalId !== (f?.id ?? null)) view.setFestival(f?.id ?? null)
  const button = el('lifeFestival')
  button.textContent = f?.name ?? '节庆'
  button.classList.toggle('celebrating', !!f)
  button.title = f ? f.name + ' · ' + f.title + ' · 查看节庆' : '查看岁时节庆'
  events.setFestival(cycle.festival === 'auto' ? f : null, fresh)
}
function frameLife(point, span, yaw, tilt) {
  if (dialog.open) dialog.close()
  view.target.set(...point)
  view.yaw = yaw
  view.tilt = tilt
  view.zoom = view.height / (span * Math.max(1, (0.86 * innerHeight) / innerWidth))
  view.update()
}
function framePlot(p) {
  frameLife([p.x, buildingGrade(p) + 0.45, zAt(p.x, p.r)], 4.4, (p.r > 0 ? Math.PI : 0) + 0.22, 0.84)
  notice(types[p.t][0])
}
function seeWard(item) {
  dialog.close()
  if (item.formed) {
    const scene = view.wardArt.focus?.get(item.id)
    if (scene) frameLife(scene.point, 2.75, scene.yaw + 0.12, 0.69)
    else framePlot(item.center)
    notice(item.name + ' · ' + item.hint)
    return
  }
  if (painting) setPainting()
  if (item.missing === 'lane' && item.look != null) chosenRoad = item.look
  chooseTool(item.missing)
  const p = item.suggestion ?? item.center
  if (p) {
    frameLife([p.x, buildingGrade(p) + 0.1, zAt(p.x, p.r)], 7.6, (p.r > 0 ? Math.PI : 0) + 0.1, 1.12)
    if (item.suggestion) view.hover(p, edit(map, p, tool, chosenLook), tool)
  }
  notice(item.name + ' · ' + item.hint)
}
function walkWith(p) {
  beginFollowing(p, null, '结束随行')
}
function personAt(x, y) {
  const position = view.target.clone()
  const scale = (innerHeight * view.zoom) / view.height
  let best = Infinity,
    selected
  for (const p of view.people) {
    if (!p.body.visible) continue
    position.copy(p.body.position)
    position.y += 0.17
    position.project(view.camera)
    const dx = ((position.x + 1) * innerWidth) / 2 - x
    const dy = ((1 - position.y) * innerHeight) / 2 - y
    const dist = Math.hypot(dx / Math.max(13, scale * 0.105), dy / Math.max(16, scale * 0.19))
    if (dist <= 1 && dist < best) {
      best = dist
      selected = p
    }
  }
  return selected
}
function pickPerson(on) {
  if (dialog.open) dialog.close()
  pickingPerson = on
  ui.hidden = on
  el('land').hidden = !on
  el('land').lastChild.textContent = on ? '退出点选' : '结束飞览'
  el('walkNote').hidden = !on
  if (on) el('walkNote').textContent = '点行人随行 · 拖动或缩放寻找街坊'
}
function journal(tab = 'wards') {
  openAlmanac(false)
  const content = display('城中百态')
  dialog.classList.add('lifeDialog')
  lifePanel(content, tab, {
    view,
    cycle,
    open: journal,
    population,
    seeWard,
    focusPlot: framePlot,
    follow: walkWith,
    watchCart: () =>
      beginFollowing({ body: view.cart.wagon, type: 'cart' }, '河街牛车 · 沿岸运货', '结束随行'),
    pick: () => pickPerson(true),
    setPeriod(index) {
      if (index == null) chooseSky('mode', null)
      else applySky({ mode: cycle.pinPeriod(index) }, false)
      journal('people')
    },
    setFestival(id) {
      cycle.festival = id
      syncLife(false, true)
      save()
      journal('holidays')
    },
    visitFestival() {
      const [x, y, z] = view.festivalArt.focus
      const yaw = view.festivalArt.yaw + 0.12
      frameLife([x, holiday.id === 'eve' ? y + 0.31 : y, z], holiday.id === 'eve' ? 3.25 : 2.45, yaw, 0.5)
      notice(holiday.name + ' · ' + holiday.title)
    },
    eventFor: (f) => events.tales.available(f.tale, events.travel != null),
    watch: showEncounter,
  })
}

function beginFollowing(person, message, exitLabel) {
  if (dialog.open) dialog.close()
  closeList()
  openAlmanac(false)
  if (painting) setPainting()
  if (person.event) view.watchTale(person.event)
  else view.follow(person)
  view.watching.wasPaused = paused
  paused = false
  ui.hidden = true
  el('land').lastChild.textContent = exitLabel
  el('land').hidden = false
  if (message) notice(message)
  else el('notice').hidden = true
}
function stopFollowing() {
  el('walkNote').hidden = true
  const event = view.watching?.person.event
  if (event?.preview && events.tales.active === event) events.tales.active = null
  if (view.watching) paused = view.watching.wasPaused
  view.follow(null)
  ui.hidden = false
  el('land').hidden = true
  el('land').lastChild.textContent = '结束飞览'
}
function population() {
  const c = display('市井人物')
  dialog.classList.add('personDialog')
  const hint = document.createElement('p')
  hint.textContent = view.people.length
    ? '街上有 ' + view.people.length + ' 人，选择彩色画像随行。'
    : '建些房舍，等街坊们搬来。'
  const tabs = document.createElement('div')
  tabs.id = 'jobTabs'
  const built = new Set(Object.values(map).map((p) => p.t))
  const cards = document.createElement('div')
  cards.id = 'portraits'
  cards.className = 'all'
  const animals = document.createElement('div')
  animals.id = 'companions'
  animals.hidden = true
  c.append(hint, tabs, cards, animals)
  const humanHint = hint.textContent
  const roster = document.createElement('button')
  roster.className = 'rosterLink'
  roster.textContent = '街坊名册'
  roster.onclick = () => journal('people')
  hint.append(roster)
  const follow = (person, message) => beginFollowing(person, message, '结束随行')
  for (const [i, coat] of coats.entries()) {
    const pet = view.pets[i]
    const btn = document.createElement('button')
    btn.disabled = !pet
    btn.dataset.pet = i
    btn.innerHTML =
      '<span aria-hidden="true" style="background-position:' +
      (i % 3) * 50 +
      '% ' +
      Math.floor(i / 3) * 100 +
      '%"></span><b>' +
      coat.name +
      '</b><small>' +
      (pet ? '随行游城' : view.pets.length ? '待街坊增多' : '先建民居') +
      '</small>'
    btn.onclick = () =>
      follow(pet, coat.name + ' · ' + (coat.dog ? '沿街小跑，停步闻香。' : '轻步穿巷，翘尾探看。'))
    animals.append(btn)
  }
  for (const [i, job] of jobs.entries()) {
    const [name, description] = trades[job]
    const story = hasRiver()
      ? description
      : description.replaceAll('河街', '长街').replaceAll('沿河', '沿街').replace('信步过桥', '信步穿街')
    const current = view.people.filter((p) => p.job === job)
    const btn = document.createElement('button')
    const tip = !view.people.length
      ? '先建民居'
      : nightRoles.includes(job) && mode !== 2
        ? '等到灯夜'
        : warmOnly(job)
          ? '去暖地寻访'
          : commoners.includes(job) || venues[job].some((t) => built.has(t))
            ? '待街坊增多'
            : '可建' + types[venues[job][0]][0]
    btn.dataset.job = job
    btn.disabled = !view.roster.has(job)
    btn.innerHTML =
      '<span aria-hidden="true" style="background-position:' +
      (i % 5) * 25 +
      '% ' +
      (Math.floor(i / 5) * 100) / (Math.ceil(jobs.length / 5) - 1) +
      '%"></span><b>' +
      name +
      '</b><small>' +
      (view.roster.has(job) ? '随行游城' : tip) +
      '</small>'
    btn.title = story
    btn.onclick = () => {
      const score = (p) =>
        (p.workplace ? -100 : 0) + Math.abs(p.body.position.z) + Math.abs(p.body.position.x) * 0.14
      const person = current.sort((a, b) => score(a) - score(b))[0]
      follow(person ?? view.invite(job), name + ' · ' + story)
    }
    cards.append(btn)
  }
  for (const [name, list] of Object.entries({ 全部: jobs, ...groups, 猫犬: null })) {
    const btn = document.createElement('button')
    btn.dataset.group = name
    btn.textContent = name
    btn.setAttribute('aria-pressed', String(list === jobs))
    btn.onclick = () => {
      for (const b of tabs.children) b.setAttribute('aria-pressed', String(b === btn))
      c.querySelector('h2').textContent = list ? '市井人物' : '街巷猫犬'
      cards.hidden = !list
      animals.hidden = !!list
      hint.textContent = list
        ? humanHint
        : view.pets.length
          ? '街巷里有 ' + view.pets.length + ' 只猫犬，选择画像随行。'
          : '先建民居，等街坊带来猫犬。'
      if (!list) return
      hint.append(roster)
      for (const b of cards.children) b.hidden = !list.includes(b.dataset.job)
      cards.classList.toggle('all', list === jobs)
      cards.scrollTop = 0
    }
    tabs.append(btn)
  }
}
function fly() {
  closeList()
  if (ui.hidden && !view.flying) hide()
  view.flying = !view.flying
  view.hover(null)
  view.preview([])
  el('hover').hidden = el('notice').hidden = true
  ui.hidden = view.flying
  el('land').hidden = !view.flying
  if (view.flying) view.takeOff()
}
function hide() {
  if (view.flying) return fly()
  closeList()
  if (painting) setPainting()
  ui.hidden = !ui.hidden
  openAlmanac(false)
  view.preview([])
  el('show').hidden = !ui.hidden
  view.hover(null)
  el('hover').hidden = true
  el('notice').hidden = true
}
function display(title) {
  setSculpt(false)
  closeList()
  view.hover(null)
  el('hover').hidden = true
  dialog.classList.remove(
    'landDialog',
    'personDialog',
    'lifeDialog',
    'recordDialog',
    'archiveDialog',
    'scoreDialog',
    'licenseDialog',
  )
  const c = el('content')
  c.replaceChildren()
  const h = document.createElement('h2')
  h.textContent = title
  c.append(h)
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  return c
}
let badgeEvent, royalBusy
function showEncounter(id) {
  const stories = events.tales
  let event = stories.active
  if (id && event?.id !== id) {
    if (events.travel != null && stories.options.get(id)?.item.street) return
    event = stories.start(id, events.clock, true)
  }
  if (!event) return
  beginFollowing({ event }, event.title + ' · ' + event.text, '结束观赏')
}
function updateEncounter() {
  const active = events.tales.active
  const watching = view.watching?.person.event
  if (watching && watching !== active) stopFollowing()
  const badge = el('encounter')
  if (active !== badgeEvent) {
    badgeEvent = active
    badge.hidden = !active || active.preview
    if (active) {
      badge.querySelector('strong').textContent = active.title
      if (!active.preview) save()
    }
    if (dialog.open && el('encounterRows')) listEncounters()
  }
  if (royalBusy !== (events.travel != null)) {
    royalBusy = events.travel != null
    if (dialog.open && el('encounterRows')) listEncounters()
  }
}
function listEncounters() {
  const list = el('encounterRows'),
    stories = events.tales
  list.replaceChildren()
  el('encounterCount').textContent = stories.seen.size + ' / ' + tales.length
  const priority = ({ id }) =>
    id === stories.active?.id ? 0 : !stories.options.has(id) ? 3 : stories.seen.has(id) ? 2 : 1
  // Preserve the index into the painted sheet when bringing live events to the front.
  const entries = [...tales.entries()].sort(([, a], [, b]) => priority(a) - priority(b))
  for (const [index, item] of entries) {
    const { id, title, text, when } = item
    const seen = stories.seen.has(id),
      live = id === stories.active?.id
    const possible = stories.options.has(id)
    const busy = item.street && events.travel != null
    const row = document.createElement('div')
    row.className = 'tale' + (seen ? ' seen' : '') + (live ? ' active' : '')
    const content = document.createElement('div')
    content.innerHTML =
      '<b>' +
      title +
      '</b><small>' +
      (live ? '正在发生' : seen ? '已遇见' : '未遇见') +
      '</small><p>' +
      when +
      '</p>'
    const button = document.createElement('button')
    button.dataset.tale = id
    button.textContent = live ? '前往' : busy && possible ? '巡城中' : possible ? '预览' : '未满足'
    button.disabled = !live && (!possible || busy)
    button.title = text
    button.onclick = () => showEncounter(id)
    const art = document.createElement('span')
    art.className = 'taleArt'
    art.setAttribute('aria-hidden', 'true')
    art.style.backgroundPosition =
      ((index % 4) * 100) / 3 + '% ' + (Math.floor(index / 4) * 100) / (Math.ceil(tales.length / 4) - 1) + '%'
    row.append(art, content, button)
    list.append(row)
  }
}
function records(openEvents = false) {
  const c = display('汴河风物志')
  dialog.classList.add('recordDialog')
  const tabs = document.createElement('div')
  tabs.id = 'bookTabs'
  tabs.innerHTML =
    '<button>城中风物 <small>' +
    collected.size +
    ' / ' +
    book.length +
    '</small></button><button id="encounterTab">随机奇遇 <small id="encounterCount"></small></button>'
  const old = document.createElement('div'),
    panel = document.createElement('div')
  panel.innerHTML =
    '<p class="encounterTip">点「前往」近看奇遇。预览不计入收集。</p><div id="encounterRows"></div>'
  c.append(tabs, old, panel)
  listEncounters()
  for (const [i, b] of [...tabs.children].entries())
    b.onclick = () => {
      for (const tab of tabs.children) tab.setAttribute('aria-pressed', String(b === tab))
      old.hidden = i === 1
      panel.hidden = i === 0
      dialog.scrollTop = 0
    }
  tabs.children[openEvents === true ? 1 : 0].click()
  const current = stats(map, layout).events
  for (let [k, name, tip, entry, t] of book) {
    const on = collected.has(k),
      o = document.createElement('div')
    o.className = 'record' + (on ? '' : ' missing')
    o.innerHTML =
      '<div><small>' +
      (current.has(k) ? '城中可见' : on ? '已收录' : '待发现') +
      '</small><b>' +
      name +
      '</b><p>' +
      (on && current.has(k) ? fieldNote(k, entry, layout) : tip) +
      '</p></div>'
    o.prepend(icon(t))
    old.append(o)
  }
}
function help() {
  const c = display('营造小记')
  c.innerHTML +=
    '<p>点底部「营建」自动起屋。陆地起屋，近岸落埠，继续点同格可建到四层。钓亭要点主街外侧的空浅水格，或紧邻支流的岸地，避开桥头和货栈。用四种彩瓦指定屋顶颜色，点另一种颜色的民居可以改瓦。</p><p>同色同类的相邻格会合建。按 7 选择九种道路。点格铺路或换路面，拖动可绕过建筑和花木，按 B 可成片铺设。接通主街后居民会进入街巷，临街民居会开店。按 6 随地栽植。在「田园」选田圃、谷仓和磨坊，在「花木」选林木、花树、花卉和竹草，在「山水」找湖石。作物和花木依当地地貌显示，河岸、高坡也有不同要求。底部「图录」收录全部建筑与植物。选择物件后可指定三款外观，也可随地搭配。点调色盘或按 F，再点已有物件原地换样，合建的连屋会一起变化。</p><p>点底部「地形」或按 D，在空地上拖刷。可抬高、降低、平整、叠山、挖湖或还原。点「笔宽」切换一、三、五格，每一笔都能撤销。已有建筑、道路、花木、名胜原址和主航道会保留。平整后即可营建。点「完成」退出。</p><p>点田字格或按 B 拖出矩形连建。再拖一次整片加层。按住 ⌘ 或 Ctrl 也能拖动连建。右键单击或选橡皮逐层移除。</p><p>选皇宫、城门、城墙和角楼修建宫城。留出宫门经城门通往主街的空地或道路，可遇见天子巡城。仪仗会穿过主街或过桥，沿相连街巷深入各坊，轮换巡视路线。夜里偶有孔明灯升空。</p><p>点「建城」或按 G 打开营造河山。选择陆地可建无河城镇，选择河流会自动择址架桥。随机地图会换一片山水，随机小城只换城镇布局。点同一样式可重排。地图统一为 ' +
    gridSize +
    ' 格，也可从空地起建。建城时可以题名，点左上角「改名」可随时修改。选择「历史名城」可游览唐宋明清五座都城，每城可点选八处名胜。每种地貌自动保存最新进度，设置中的「营造历史」可查看并继续营造旧城。风物志收录九种城中景致和二十种随机奇遇。按 J 查看出现条件，奇遇发生时按 J 可前往观赏，按 Esc 返回。附近的街坊会拱手、拍手或挥手，路面宽松时还会稍作停留。按 P 可查看市井人物，点画像跟随街坊游城。拖动旋转，右键或按住 Shift 拖动平移，滚轮缩放。手机单指旋转，双指缩放与平移。</p><p>顶部的季节、天气和时辰会自动流转。点选某一项可单独固定。在时令面板拖动花历，可固定本季的具体日期。花木根据地势和株间差异先后开放，悬停可看花况。选「自动」从当前日期继续，也可一键全部恢复。自动模式下冬日可能飘雪。</p><p>按 L 打开「城中百态」。配齐街坊可添景增分，在「百姓」中查看作息并随行，在「百业」中跟着脚夫走货。「节庆」默认随花历，可自选节日或关闭。遇上元宵，记得猜灯谜。</p><p>1–9 选择营造工具　G 营造河山<br>V 飞览或返回　R 全景　H 隐藏界面<br>C 季节、天气、时辰与观鸟　T 切换并固定时辰<br>M 乐声　空格 暂停<br>可在设置的「小城乐曲」中选曲、调节音量或切换循环方式。</p><p>' +
    (canSave ? '进度自动保存在本浏览器，风物志会跨城保留。' : '当前浏览器无法保存进度。') +
    '</p>'
}
function enterTown(spec, plots, grow, saved) {
  setSculpt(false)
  const fresh = Object.fromEntries(plots.map((p) => [id(p.x, p.r), p]))
  dialog.close()
  commit(fresh, grow ? 'city' : null, liveMap(spec), saved, true)
  view.reset()
  if (canSave && !saves.stale)
    notice([cityName(spec), styleName(spec)].filter(Boolean).join(' · ') + ' · 可建 ' + capacity() + ' 格')
}
function importTown(data) {
  if (!canSave || saves.stale || saves.changed()) return '存档已变动，请先载入最新进度。'
  try {
    // The destination may be a different city's live slot. Protect exactly
    // the town being replaced, even an unnamed empty map, outside the album.
    saves.backup(readTown(slot(data.land)) ?? snapshot())
  } catch {
    return '无法备份原城，请检查本地空间。本次未导入。'
  }
  discoveries(data)
  enterTown(data.land, data.plots, false, data)
}
function oldTowns() {
  const c = display('营造历史')
  dialog.classList.add('archiveDialog')
  const current = snapshot()
  const liveCards = new Set()
  const entries = savedTowns(storage, current, saves?.branch, liveCards)
  album(
    c,
    entries,
    (data) => {
      if (data) enterTown(data.land, data.plots, false, data)
      else dialog.close()
    },
    menu,
    {
      canSave,
      stale: canSave && (saves.stale || saves.changed()),
      backup: canSave && saves.readBackup(),
      importTown,
      liveCards,
      removeTowns(selected) {
        if (!canSave || saves.stale || saves.changed()) throw Error('存档已变动，请先载入最新进度。')
        return deleteTowns(storage, current, selected)
      },
    },
  )
}

// Project the finished outline once on entry, including eaves and footings.
// Construction animates these vertices in the shader, so a rebuilt site can
// use the same framing from the first course of stone to the last roof tile.
function siteBounds(spot, key) {
  if (key === 'qiantang' && view.portrait) return [13.6, 24.7, 0.22]
  if (vistas[key]) return vistas[key].slice(4)
  // The dyke and bridge belong to the terrain. Jubao's four successive
  // gates and flanking walls also need to be viewed as one ensemble.
  if (key === 'sudi') return view.portrait ? [4.55, 9.78, 0.21] : [12.36, 3.77, 0.21]
  if (sites[key][1] === 'bridge') return [4.42, 2.48, 0.19]
  if (key === 'jubao') return [5.96, 6.89, 0.46]

  const cell = id(spot.x, spot.r)
  const site = map[cell]?.landmark === key && view.meshes.get(cell)
  // An occupied restoration site is still useful to inspect.
  if (!site) return [wideFront(spot) || spot.plaza ? 3.4 : 1.8, spot.plaza ? 3.5 : 1.8, 0.31]
  const point = view.target.clone()
  const min = point.clone().setScalar(Infinity)
  const max = point.clone().setScalar(-Infinity)
  site.updateWorldMatrix(true, true)
  site.traverse((part) => {
    const pos = part.geometry?.attributes.position
    if (!pos) return
    const local = view.camera.matrixWorldInverse.clone().multiply(part.matrixWorld)
    for (let i = 0; i < pos.count; i++) {
      point.fromBufferAttribute(pos, i).applyMatrix4(local)
      min.min(point)
      max.max(point)
    }
  })
  return [max.x - min.x, max.y - min.y, (max.y + min.y) / 2, (max.x + min.x) / 2]
}

function frameSite(spot, key, survey = false) {
  const { x, r } = spot
  const vista = key === 'qiantang' && view.portrait ? [8.4, 16.48, 0.98, -1.24] : vistas[key]
  // The forecourt of Lingyin follows the western shore. Approach from the
  // valley. For the iron pagoda look through the gap behind the pines.
  const [tilt, angle] = vista?.slice(2, 4) ??
    {
      ziyun: [0.45, -0.42],
      lingyin: [0.49, -0.25],
      liuhe: land.survey ? [0.51, 0.36] : [0.4, 0.53],
      sudi: view.portrait ? [0.84, 0.24] : [0.67, 1.25],
      deshou: spot.wings ? [0.575, -0.22] : [0.79, 0.42],
      hanyuan: spot.plaza ? [0.51, 0.26] : [0.54, 0.26],
      fengtian: spot.plaza ? [0.57, 0.06] : [0.55, 0.29],
      taihe: spot.plaza ? [0.55, -0.12] : [0.55, 0.29],
      danfeng: [0.5, 0.27],
      xiaoyan: [0.61, 0.2],
      jiming: [0.69, -0.24],
      chaotian: [0.49, -0.28],
      jubao: [0.85, 2.71],
      baoen: [0.54, -0.65],
      tie: spot.plaza ? [0.55, -0.41] : [0.63, 2.33],
      xuande: spot.wings ? [0.49, 0.18] : [0.58, 0.12],
      fanlou: [0.72, -0.14],
      xiangguo: [0.78, 0.15],
      qinian: [0.55, 0.39],
      beihai: [0.56, 0.37],
      gulou: [0.91, -0.34],
      wumen: [0.6, 0.35],
    }[key] ??
    { tower: [0.46, 0.4], bridge: [0.55, 1.05], palace: [0.55, 0.29] }[sites[key][1]] ?? [0.59, 0.29]
  if (vista) view.target.set(vista[0], 0, vista[1])
  else view.target.set(x, buildingGrade(spot), zAt(x, key === 'jubao' ? 11 : r))
  view.yaw = survey ? 0 : (r > 0 ? Math.PI : 0) + angle
  view.tilt = survey ? 1.38 : tilt
  view.update()

  // Centre in the clear area between the calendar and the actual, possibly
  // wrapped, inscription. Keep the orbit pivot on the building after entry.
  const [width, height, rise, offset = 0] = survey
    ? [3.9, spot.plaza ? 3.9 : 2.1, 0.18]
    : siteBounds(spot, key)
  const top = Math.max(
    el('skyBar').getBoundingClientRect().bottom,
    el('encounter').getBoundingClientRect().bottom,
  )
  const bottom = el('notice').getBoundingClientRect().top
  const pixels = Math.min((innerWidth * 0.84) / width, (Math.max(1, bottom - top) * 0.86) / height)
  view.magnify((view.height * pixels) / (innerHeight * view.zoom))
  view.target.x += offset * Math.cos(view.yaw)
  view.target.z -= offset * Math.sin(view.yaw)
  view.target.y +=
    (rise + ((top + bottom - innerHeight) * view.height) / (2 * innerHeight * view.zoom)) / Math.cos(tilt)
  view.update()
}

function expandSite(spot, name) {
  const plan = expansionPlan(map, spot)
  if (!plan) return
  const c = display('扩建' + name)
  const note = document.createElement('section')
  note.className = 'replaceNote'
  const size = plan.site.plaza ? '3 × 3' : '3 × 1'
  const describe = (plots) => {
    const totals = new Map()
    for (const p of plots) {
      const label = p.landmark ? sites[p.landmark][0] : types[p.t][0]
      totals.set(label, (totals.get(label) ?? 0) + 1)
    }
    return Array.from(totals, ([label, n]) => (n > 1 ? n + ' 处' : '') + label).join('、')
  }
  const effect =
    plan.error ??
    (plan.blocked
      ? '院址上还有' + describe(plan.blocked) + '。请先查看原址，腾出标红的地块后再扩建。'
      : (plan.joined.length ? '扩建会把' + describe(plan.joined) + '并入新址。' : '') +
        '周围街坊保持原位，可撤销。')
  note.innerHTML = '<p></p><div><button>返回</button><button id="expandSite"></button></div>'
  note.querySelector('p').textContent =
    name + '现占 ' + footprint(spot).length + ' 格，扩建需 ' + size + ' 格。' + effect
  note.querySelector('button').onclick = chooseLand
  const accept = note.querySelector('#expandSite')
  accept.textContent = plan.next ? '确认扩建' : '查看原址'
  accept.onclick = () => {
    dialog.close()
    if (!plan.next) {
      notice(plan.error ?? '红色标记为扩建所需的地块')
      frameSite(plan.site, spot.landmark, true)
      view.highlight.show(plan.blocked ?? [plan.site], 0xff765f)
      return
    }
    commit(plan.next, id(spot.x, spot.r))
    notice(name + ' · 已扩建为 ' + size + ' 格')
    frameSite(plan.site, spot.landmark)
  }
  c.append(note)
}

function visitSite(key, action = 'visit') {
  if (key === 'qiantang') {
    dialog.close()
    notice('钱塘江 · 江流东去，潮自东来。稍候可见一线白浪溯江而上。')
    frameSite({ x: 0, r: 0 }, key)
    return
  }
  const restore = action === 'restore'
  const [name, t, description] = sites[key]
  const note =
    t === 'scenery' && !vistaIntact(key)
      ? land.geography
        ? '原址地形已改变。在地形工具中还原此处山水，即可重现景物。'
        : '这座旧城保留了早期地形。重新营造可见新版山水。'
      : description
  const find = (m) => Object.values(m).find((p) => p.landmark === key)
  const spot =
    t === 'causeway'
      ? { x: -13, r: 0 }
      : t === 'bridge' || t === 'scenery'
        ? { x: 0, r: 0 }
        : (find(map) ?? find(town()))
  if (!spot) {
    dialog.close()
    notice(name + ' · 原址地形已改变，请先用地形工具还原地基')
    return
  }
  if (action === 'expand') return expandSite(spot, name)
  dialog.close()
  const { x, r } = spot
  const occupied = restore && footprint(spot).some(([i, j]) => occupant(map, i, j))
  if (restore && !occupied) {
    const cell = id(x, r)
    commit({ ...map, [cell]: spot }, cell)
  }
  notice(
    name +
      ' · ' +
      (occupied
        ? '原址已有建筑，请先腾出' + (spot.plaza ? '九格' : wideFront(spot) ? '三格' : '地块') + '再复建'
        : note),
  )
  frameSite(spot, key)
}
function displayName() {
  const label = cityName()
  el('biome').textContent = label
  el('place').title = [label, land.name && regionName(), styleName(land), '建城 · G']
    .filter(Boolean)
    .join(' · ')
}
function renameTown() {
  const c = display('为小城题名')
  const form = document.createElement('form')
  form.id = 'renameTown'
  form.innerHTML =
    nameField + '<p></p><div><button type="button">取消</button><button type="submit">保存城名</button></div>'
  c.append(form)
  const input = el('cityName')
  input.placeholder = regionName()
  input.value = land.name || ''
  form.querySelector('p').textContent = '留空恢复「' + regionName() + '」。改名会保留当前地图、建筑和花木。'
  form.querySelector('button').onclick = () => dialog.close()
  form.onsubmit = (e) => {
    e.preventDefault()
    const value = cleanName(input.value)
    // A title belongs to the live town, including its undo snapshots.
    // Keep its terrain identity so renaming never rebuilds a WebGL scene.
    if (value) land.name = value
    else delete land.name
    displayName()
    dialog.close()
    save()
    if (canSave && !saves.stale) notice('城名已保存 · ' + cityName())
  }
  input.focus()
  input.select()
}
function chooseLand() {
  const c = display('营造河山')
  dialog.classList.add('landDialog')
  chooseScene(c, readTown, enterTown, visitSite)
}
function confirmTown(label, m, spec = land) {
  const c = display(label)
  const note = document.createElement('p')
  note.textContent = '此操作将替换「' + cityName(spec) + '」的存档。' + archiveNote(readTown(slot(spec)))
  c.append(note)
  let ok = document.createElement('button')
  ok.className = 'cmd'
  ok.textContent = label
  ok.onclick = () => {
    dialog.close()
    commit(m, null, spec, null, true)
    view.reset()
  }
  c.append(ok)
}
function songs() {
  const c = display('小城乐曲')
  dialog.classList.add('scoreDialog')
  musicPanel(c, menu)
}
function licenses() {
  const c = display('版权与许可')
  dialog.classList.add('licenseDialog')
  const back = document.createElement('button')
  back.className = 'licenseBack'
  back.textContent = '返回设置'
  back.onclick = menu
  const byline = document.createElement('p')
  byline.textContent = '手绘古代小城　·　制作人 gumgqq'
  c.append(back, byline)
  for (const [title, text] of [
    ['手绘古代小城 · MIT 许可', license],
    ['Three.js · MIT 许可', threeLicense],
    ['马善政字体 · SIL 开放字体许可', fontLicense],
  ]) {
    const section = document.createElement('details')
    section.open = text === license
    const summary = document.createElement('summary')
    summary.textContent = title
    const body = document.createElement('div')
    body.lang = 'en'
    // Allow the MIT paragraphs to wrap to the panel width. The font
    // license uses single line breaks for headings as well as prose.
    body.textContent = text === fontLicense ? text.trim() : text.trim().replace(/([^\n])\n(?=[^\n])/g, '$1 ')
    section.append(summary, body)
    c.append(section)
  }
  back.focus({ preventScroll: true })
}
function menu() {
  const c = display('设置')
  const rows = [
    ['archive', '营造历史', '导入导出与批量删除', oldTowns],
    ['sound', '小城乐曲', '选曲、音量与循环 · M', songs],
    ['help', '玩法', '营造与游览', help],
    [
      'sun',
      '时令与天气',
      '四季、时辰与观鸟 · C',
      () => {
        dialog.close()
        openAlmanac(true)
      },
    ],
    ['fan', '随机奇遇', '触发条件与预览 · J', () => records(true)],
    ['book', '城中百态', '街坊、百姓、百业与节庆 · L', () => journal()],
    ['people', '市井人物', '随行游城 · P', population],
    ['grow', '营造河山', '历史名城与随机地貌', chooseLand],
    [
      'palace',
      '天子巡城',
      events.travel != null ? '正在巡视' : '召集仪仗',
      () => {
        dialog.close()
        paused = false
        notice(events.begin())
      },
    ],
    [
      paused ? 'cycle' : 'dusk',
      paused ? '继续时光' : '暂停时光',
      '空格',
      () => {
        paused = !paused
        dialog.close()
      },
    ],
    ['erase', '清空城镇', '保留地貌与水系', () => confirmTown('清空城镇', {})],
    [
      'roof',
      '初见汴河',
      '恢复初始布局',
      () => {
        const old = land
        configure(originLand())
        const init = town()
        configure(old)
        confirmTown('恢复初始布局', init, originLand())
      },
    ],
  ]
  for (let [g, title, info, fn] of rows) {
    const btn = document.createElement('button')
    btn.className = 'row'
    btn.innerHTML = stamp(g) + title + '<small>' + info + '</small>'
    btn.onclick = fn
    c.append(btn)
  }
  const credits = document.createElement('button')
  credits.id = 'copyright'
  credits.textContent = '© 2026 gumgqq　·　MIT 许可'
  credits.onclick = licenses
  c.append(credits)
}
function toggleSky(what) {
  closeList()
  const panel = el('climatePanel')
  openAlmanac(panel.hidden || panel.dataset.focus !== what, what)
}
function plotPhase(p) {
  return flowerStage(view.meshes.get(id(p.x, p.r))?.userData.garden, view.flowerDay)
}
function updateBlooms() {
  showFlowerDate(climate.season, view.flowerDay)
  events.tales.set(map, mode, climate, events.clock)
  syncLife()
  const note = el('hover').querySelector('[data-flower]')
  if (note && !el('hover').hidden && map[note.dataset.flower])
    note.textContent = ' · ' + plotPhase(map[note.dataset.flower])
}
function chooseSky(what, key) {
  if (key == null && cycle.auto[what]) return
  if (what === 'flowerDay') {
    cycle.enable('season', false, mode)
    const day = (quarters[climate.season][0] + key) % 365
    cycle.seek(climate.season, day)
    view.setFlowerDay(day, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.22)
    updateBlooms()
    showClimate(climate, mode, cycle.auto)
    save()
    return
  }
  if (what === 'season' && key && key !== climate.season) cycle.seek(key)
  if (what === 'all') {
    for (const k of Object.keys(cycle.auto)) if (!cycle.auto[k]) cycle.enable(k, true, mode)
  } else cycle.enable(what, key === null, what === 'mode' && key != null ? Number(key) : mode)
  applySky(key == null ? {} : { [what]: what === 'mode' ? Number(key) : key }, false)
}
function applySky(delta, automatic) {
  const previous = mode
  const season = delta.season ?? climate.season,
    weather = cycle.reconcile(season, delta.weather ?? climate.weather)
  const newSeason = season !== climate.season
  const changed = newSeason || weather !== climate.weather
  if (changed) climate = { season, weather }
  mode = delta.mode ?? mode
  if (changed || mode !== previous) {
    const seconds = skySeconds(automatic, matchMedia('(prefers-reduced-motion: reduce)').matches)
    document.body.style.setProperty('--sky-duration', seconds + 's')
    if (mode !== previous) {
      const tracked = view.watching?.person.life
      view.setTown(map, mode, null, climate, layout, undefined, seconds)
      if (tracked) {
        // The night roster may put the same resident in a different rendering slot.
        const person = view.people.find((p) => p.life.name === tracked.name)
        if (person) view.watching.person = person
        else {
          stopFollowing()
          notice(tracked.name + ' 已歇息 · 随行结束')
        }
      }
    } else view.setClimate(climate, mode, seconds)
    if (newSeason) view.setFlowerDay(cycle.day(season), automatic ? 0 : seconds)
    events.set(map, mode, climate)
  }
  syncLife(false, !automatic)
  showFlowerDate(season, cycle.day(season))
  showClimate(climate, mode, cycle.auto)
  save()
}
function controls() {
  brushState = setupEarthPanel({
    exit: () => {
      cancelStroke()
      setSculpt(false)
    },
    undo: () => {
      cancelStroke()
      history(undo, redo)
    },
    redo: () => {
      cancelStroke()
      history(redo, undo)
    },
    change: (key) => {
      cancelStroke()
      view.hover(null)
      notice(
        {
          raise: '每笔抬高一级 · 高台可继续营建',
          lower: '每笔降低一级 · 平地可用挖湖开水面',
          level: '削峰、填湖，平整为可建空地',
          ridge: '连续落笔可逐级叠高山峰',
          lake: '相邻水格会连成湖泊，平整可填回',
          restore: '拖过改动的地块，恢复原始地貌',
        }[key],
      )
    },
  })
  const clicks = {
    sculpt: () => {
      cancelStroke()
      setSculpt(!sculpting)
    },
    paint: setPainting,
    tour: fly,
    land: () => (pickingPerson ? pickPerson(false) : view.watching ? stopFollowing() : fly()),
    lifeOpen: () => journal(),
    lifeClock: () => journal('people'),
    lifeFestival: () => journal('holidays'),
    generate: chooseLand,
    place: chooseLand,
    rename: renameTown,
    citizens: population,
    parcels: chooseLand,
    erase: () => chooseTool('erase'),
    restyle: () => chooseTool('restyle'),
    reset: () => {
      view.hover(null)
      el('hover').hidden = true
      view.reset()
    },
    plus: () => view.magnify(1.262),
    minus: () => view.magnify(1 / 1.262),
    climateToggle: () => toggleSky('season'),
    weatherToggle: () => toggleSky('weather'),
    sun: () => toggleSky('mode'),
    sound: toggleAudio,
    hide,
    menu,
    close: () => dialog.close(),
    show: hide,
    book: () => records(),
    encounter: () => showEncounter(),
  }
  for (let k in clicks) el(k).onclick = clicks[k]
  for (const [key, label] of Object.entries({
    generate: '建城',
    tour: '飞览',
    sound: '乐声',
    hide: '隐藏',
    menu: '设置',
  }))
    el(key).dataset.caption = label
  document.addEventListener('pointerdown', (e) => {
    if (!el('almanac').contains(e.target)) openAlmanac(false)
    if ((!opts.hidden || !el('choices').hidden) && !el('tools').contains(e.target)) {
      closeList()
      tools()
    }
  })
  dialog.onclick = (e) => {
    let r = dialog.getBoundingClientRect()
    if (e.target === dialog && (e.x < r.left || e.x > r.right || e.y < r.top || e.y > r.bottom))
      dialog.close()
  }
  const surface = el('world'),
    contacts = new Map(),
    hint = el('hover')
  surface.oncontextmenu = (e) => e.preventDefault()
  surface.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      if (view.flying || view.watching) return
      hint.hidden = true
      view.hover(null)
      view.magnify(
        Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1) * (e.ctrlKey ? 0.011 : 0.0018), -0.36, 0.36)),
        e.clientX,
        e.clientY,
      )
    },
    { passive: false },
  )
  function startEarth(p) {
    const stroke = terrainStroke(map, protectedSites, brushState.brush, brushState.width)
    stroke.add(p)
    return stroke
  }
  function showEarth(stroke) {
    view.preview([...stroke.cells.values()], true, strokeKind(brushState.brush))
  }
  surface.onpointerdown = (e) => {
    // The first press dismisses the open shelf. Never capture that
    // pointer or turn its release into a building, road or earth stroke.
    if (view.flying || view.watching || !opts.hidden || !el('choices').hidden || !el('climatePanel').hidden) return
    surface.setPointerCapture(e.pointerId)
    hint.hidden = true
    view.hover(null)
    contacts.set(e.pointerId, {
      x: e.x,
      y: e.y,
      sx: e.x,
      sy: e.y,
      pan: e.button !== 0 || e.shiftKey,
      erase: e.button === 2 && e.pointerType === 'mouse',
      moved: false,
    })
    const active = contacts.get(e.pointerId)
    if (sculpting && contacts.size === 1 && !active.pan && !ui.hidden) {
      active.earth = startEarth(view.pick(e.x, e.y, true, true))
      showEarth(active.earth)
      return
    }
    active.road = !sculpting && tool === 'lane' && !painting && !e.ctrlKey && !e.metaKey
    if (
      !sculpting &&
      tool !== 'restyle' &&
      (active.road || painting || e.ctrlKey || e.metaKey) &&
      !active.pan &&
      !ui.hidden
    ) {
      active.start = view.pick(e.x, e.y, true)
      if (active.road && active.start) {
        const { x, r } = active.start
        const hit = occupant(map, x, r)
        if (peak(x, r) || isPier(x, r) || (hit && hit.t !== 'lane')) active.start = null
      }
      active.last = active.start
    }
    if (contacts.size > 1) {
      view.preview([])
      for (let p of contacts.values()) {
        p.moved = true
        p.start = null
        p.earth = null
      }
    }
  }
  function cancelStroke() {
    if (!contacts.size) return
    for (const id of contacts.keys()) if (surface.hasPointerCapture(id)) surface.releasePointerCapture(id)
    contacts.clear()
    hint.hidden = true
    view.preview([])
  }
  addEventListener('blur', cancelStroke)
  let hoverEdit
  surface.onpointermove = (e) => {
    const a = contacts.get(e.pointerId)
    if (!a) {
      if (ui.hidden || e.buttons || e.pointerType === 'touch' || dialog.open || !opts.hidden ||
          !el('choices').hidden || !el('climatePanel').hidden) return
      if (sculpting) {
        const p = view.pick(e.x, e.y, true, true)
        const stroke = startEarth(p)
        showEarth(stroke)
        hint.hidden = !p
        if (p) {
          hint.textContent = stroke.cells.size
            ? surfaceText(p.x, p.r) + ' · ' + brushes[brushState.brush]
            : stroke.finish().error
          hint.style.left = clamp(e.x, 115, innerWidth - 115) + 'px'
          hint.style.top = Math.max(56, e.y - 22) + 'px'
        }
        return
      }
      const p = view.pick(e.x, e.y, painting || tool === 'lane')
      const cell = p && id(p.x, p.r)
      if (
        p &&
        (hoverEdit?.cell !== cell ||
          hoverEdit.map !== map ||
          hoverEdit.land !== land ||
          hoverEdit.tool !== tool ||
          hoverEdit.look !== chosenLook)
      ) {
        hoverEdit = { cell, map, land, tool, look: chosenLook, result: edit(map, p, tool, chosenLook) }
      }
      const result = p && hoverEdit.result
      view.hover(p, result, tool)
      hint.hidden = true
      if (p) {
        const old = occupant(map, p.x, p.r)
        const key = id(p.x, p.r)
        const group = layout.get(key)
        let text = ''
        if (peak(p.x, p.r)) text = '山峰 · 不可营建'
        else if (old) {
          const n = modular(old.t) ? height(old) : 0
          text = old.landmark
            ? sites[old.landmark][0]
            : group
              ? group.name +
                (group.cells.length > 1 ? ' · ' + group.cells.length + ' 格' : '') +
                (n ? ' · ' + n + ' 层' : '')
              : old.t === 'lane'
                ? forms('lane')[form(old)]
                : types[old.t][0]
          if (result.error && isPlanting(tool) && isPlanting(old.t)) text = result.error
          else if (isLook(result.restyled, result.t)) text += ' → ' + forms(old.t)[result.restyled]
          else if (tool === 'erase') text += n > 1 ? ' · 减层' : ' · 移除'
          else if (result.t && old.t !== result.t) text += ' → ' + types[result.t][0]
          else if (result.next?.[key]?.shade !== old.shade && result.next) text += ' · 换瓦'
        } else if (result.t === 'pier') text = '木埠'
        else if (tool === 'auto' && result.t && result.t !== 'home') text = '随街搭配 · ' + types[result.t][0]
        else if (tool === 'fishing') text = result.error || '钓亭 · 临水垂钓'
        else if ((isPlanting(tool) || tool === 'trees') && !isPier(p.x, p.r))
          text = result.error || types[result.t][0]
        else if (tool === 'lane') text = result.error ? '请在陆地铺路' : forms('lane')[chosenRoad]
        if (text && e.y > 85) {
          hint.hidden = false
          const phase = old && text.startsWith(types[old.t][0]) && plotPhase(old)
          if (phase) {
            const title = types[old.t][0]
            hint.textContent = title
            const note = document.createElement('span')
            note.dataset.flower = id(old.x, old.r)
            note.textContent = ' · ' + phase
            hint.append(note, text.slice(title.length))
          } else hint.textContent = text
          hint.style.left = clamp(e.x, 96, innerWidth - 96) + 'px'
          hint.style.top = Math.max(56, e.y - 22) + 'px'
        }
      }
      return
    }
    if (Math.hypot(e.x - a.sx, e.y - a.sy) > 5) a.moved = true
    if (!a.moved) return
    let dx = e.x - a.x,
      dy = e.y - a.y
    if (a.earth) {
      a.earth.add(view.pick(e.x, e.y, true, true))
      showEarth(a.earth)
      hint.hidden = false
      hint.textContent = brushes[brushState.brush] + ' · ' + a.earth.cells.size + ' 格'
      hint.style.left = clamp(e.x, 90, innerWidth - 90) + 'px'
      hint.style.top = Math.max(56, e.y - 22) + 'px'
      return
    }
    if (a.start) {
      const p = view.pick(e.x, e.y, true)
      if (a.road) {
        if (!a.cells || a.last?.x !== p?.x || a.last?.r !== p?.r) {
          a.last = p
          a.cells = traceRoad(map, a.start, p)
          view.preview(a.cells, false, plotMark(tool))
        }
        if (e.pointerType !== 'touch') {
          hint.hidden = false
          hint.textContent = a.cells.length
            ? forms('lane')[chosenRoad] + ' · ' + a.cells.length + ' 格'
            : '路线不通'
          hint.style.left = clamp(e.x, 96, innerWidth - 96) + 'px'
          hint.style.top = Math.max(56, e.y - 22) + 'px'
        }
      } else if (p && (p.x !== a.last?.x || p.r !== a.last?.r || !a.previewed)) {
        a.previewed = true
        a.last = p
        const cells = range(a.start, p)
        view.preview(sitePreview(map, cells, tool, chosenLook), false, plotMark(tool))
      }
    } else if (contacts.size === 1) view.drag(dx, dy, a.pan)
    else {
      const b = [...contacts.values()].find((x) => x !== a),
        old = Math.hypot(a.x - b.x, a.y - b.y)
      if (old > 5)
        view.magnify(
          clamp(Math.hypot(e.x - b.x, e.y - b.y) / old, 0.65, 1.45),
          (a.x + b.x) / 2,
          (a.y + b.y) / 2,
        )
      view.drag(dx / 2, dy / 2, true)
    }
    a.x = e.x
    a.y = e.y
  }
  surface.onpointerup = (e) => {
    const p = contacts.get(e.pointerId)
    contacts.delete(e.pointerId)
    if (pickingPerson && p && !p.moved && !p.pan && Math.hypot(e.x - p.sx, e.y - p.sy) < 6) {
      const person = personAt(e.x, e.y)
      if (!person) return notice('未点到街坊，放大些再试')
      pickPerson(false)
      return walkWith(person)
    }
    if (ui.hidden) return
    if (sculpting || p?.earth) {
      view.preview([])
      hint.hidden = true
      if (!p?.earth || !sculpting) return
      p.earth.add(view.pick(e.x, e.y, true, true))
      const result = p.earth.finish()
      if (result.error) return notice(result.error)
      commit(map, null, result.spec)
      finishStroke(strokeKind(brushState.brush), [...p.earth.cells.values()], true)
      notice(brushes[brushState.brush] + ' · ' + result.count + ' 格')
      return
    }
    if (p?.start && p.moved) {
      view.preview([])
      hint.hidden = true
      if (p.road && tool !== 'lane') return
      const cells = p.road ? traceRoad(map, p.start, view.pick(e.x, e.y, true)) : range(p.start, p.last)
      if (p.road && !cells.length) return notice('路线不通，请沿相连的空地或道路铺设')
      if (cells.length === 1) {
        place(cells[0])
        return
      }
      const res = fill(map, cells, tool, edit, chosenLook)
      if (!res.next) {
        notice(res.error)
        return
      }
      const touched = new Set()
      if (res.changed <= 24) for (const { x, r } of cells) {
        const before = occupant(map, x, r)
        const after = occupant(res.next, x, r)
        if (before !== after) touched.add(after ?? before)
      }
      const announced = commit(res.next, id(p.start.x, p.start.r))
      finishStroke(plotMark(tool), [...touched])
      if (announced) return
      notice(
        (tool === 'erase' ? '减建' : tool === 'lane' ? forms('lane')[chosenRoad] : '连建') +
          ' · ' +
          res.changed +
          ' 格',
      )
      return
    }
    if (p && !p.moved && (!p.pan || p.erase) && !ui.hidden && Math.hypot(e.x - p.sx, e.y - p.sy) < 6) {
      const cell = p.start || view.pick(e.x, e.y, !p.erase && (painting || tool === 'lane'))
      if (p.erase && (!cell || !occupant(map, cell.x, cell.r))) return
      place(cell, p.erase ? 'erase' : tool)
    }
  }
  surface.onpointercancel = surface.onlostpointercapture = (e) => {
    if (!contacts.delete(e.pointerId)) return
    hint.hidden = true
    view.preview([])
  }
  surface.onpointerleave = () => {
    view.hover(null)
    hint.hidden = true
  }
  addEventListener('keydown', (e) => {
    if (dialog.open) return
    let k = e.key.toLowerCase()
    if (pickingPerson) {
      if (['escape', 'p', 'l'].includes(k)) pickPerson(false)
      return
    }
    if (e.repeat && [' ', 'd', 'b', 'e', 'f', 'h', 'm', 't', 'v'].includes(k)) return
    if (k === ' ' && !el('climatePanel').hidden && e.target.closest?.('#almanac button:focus-visible')) return
    // A shortcut can switch the active tool before the captured pointer is
    // released. Never apply that new tool to a selection from the old one.
    if (k === 'escape' || /^[1-9bdvfegpjlhcrz]$/.test(k)) cancelStroke()
    if (view.watching) {
      if (k === 'm' && !e.metaKey && !e.ctrlKey) toggleAudio()
      if (['escape', 'p', 'r'].includes(k)) stopFollowing()
      return
    }
    if (view.flying && !['v', 'escape', 'h', 't', 'm', ' '].includes(k)) return
    if (e.metaKey || e.ctrlKey) {
      if (k === 'z') {
        e.preventDefault()
        if (e.shiftKey) history(redo, undo)
        else history(undo, redo)
      }
      return
    }
    if (!el('climatePanel').hidden && k !== 'c' && k !== 't' && k !== ' ') {
      if (k === 'tab' || k === 'enter' || (e.target.id === 'flowerDate' && k !== 'escape')) return
      openAlmanac(false)
      if (k === 'escape') return
    }
    if (sculpting && !ui.hidden && k === 'escape') return setSculpt(false)
    if (sculpting && /^[1-9bgpevfj]$/.test(k)) setSculpt(false)
    if (k === 'escape') {
      if (ui.hidden) hide()
      else {
        closeList()
        view.hover(null)
        hint.hidden = true
        tool = 'auto'
        chosenLook = null
        if (painting) setPainting()
        tools()
      }
      return
    }
    if (k === ' ') {
      e.preventDefault()
      if (!e.repeat) {
        paused = !paused
        notice(paused ? '时光已停' : '时光流转')
      }
      return
    }
    if (ui.hidden && !['v', 'm', 't', 'r', 'h'].includes(k)) return
    if (/^[1-9]$/.test(k)) el('tray').children[Number(k) - 1].click()
    const keys = {
      d: clicks.sculpt,
      b: setPainting,
      v: fly,
      g: chooseLand,
      p: population,
      l: () => journal(),
      j: () => (events.tales.active ? showEncounter() : records(true)),
      m: toggleAudio,
      t: () => {
        chooseSky('mode', (mode + 1) % 3)
        notice(hours[mode] + ' · 已固定')
      },
      c: () => {
        closeList()
        openAlmanac(el('climatePanel').hidden)
      },
      h: hide,
      r: clicks.reset,
      e: () => el('erase').click(),
      f: () => el('restyle').click(),
      '+': clicks.plus,
      '=': clicks.plus,
      '-': clicks.minus,
    }
    if (Object.hasOwn(keys, k)) keys[k]()
  })
  addEventListener('resize', () => {
    view.resize()
    view.hover(null)
    hint.hidden = true
    closeList()
    tools()
  })
}
async function init(intro) {
  const loading = Promise.all([loadArt(), document.fonts.load('24px Brush')])
  restore()
  paper()
  for (let n of document.querySelectorAll('[data-icon]')) n.innerHTML = stamp(n.dataset.icon)
  const startWidth = innerWidth,
    startHeight = innerHeight,
    startRatio = devicePixelRatio
  try {
    view = new Model(el('model'), boardSpace)
  } catch (e) {
    intro.stop()
    console.warn('无法初始化立体画面', e)
    el('loading').innerHTML = '<small>请启用硬件加速，并使用支持 WebGL 2 的浏览器打开小城。</small>'
    return
  }
  await loading
  await intro.firstPaint
  showClimate = almanac(chooseSky, (type) => {
    const body = view.scene.getObjectByName(species[type].name)
    if (!body) return
    beginFollowing({ body, type }, species[type].name + ' · 随飞观景', '结束观鸟')
  })
  events.tales.inBloom = (p) => ['初开', '盛花'].includes(plotPhase(p))
  sync(null, false)
  addEventListener('pagehide', save)
  addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) checkOtherPage()
  })
  document.addEventListener('visibilitychange', () => {
    music.visibility(document.hidden)
    if (document.hidden) save()
    else checkOtherPage()
  })
  tools()
  let previous = 0,
    t = 0
  function frame(ms) {
    requestAnimationFrame(frame)
    if (ms - previous < 16) return
    const still = paused || (dialog.open && dialog.classList.contains('lifeDialog'))
    if (document.hidden || (still && !view.dirty && !view.animating && !view.flying)) {
      previous = ms
      return
    }
    if (!still) {
      const dt = Math.min(0.085, (ms - previous) / 1000)
      t += dt
      if (!dialog.open && (!view.watching || view.watching.person.life)) {
        const next = cycle.step(dt, climate, mode)
        if (next) applySky(next, true)
        syncPeriod()
        if (cycle.auto.season) {
          const d = cycle.day(climate.season)
          const day = dayIndex(d)
          const changed = day !== dayIndex(view.flowerDay)
          view.flowerDay = d
          if (changed) {
            updateBlooms()
            if (day % 5 === 0) save()
          }
        }
      }
    }
    previous = ms
    const event = events.update(t)
    updateEncounter()
    if (event) notice(event, 0)
    view.showGrid(
      !ui.hidden && (sculpting || painting || tool === 'fishing'),
      !sculpting && tool === 'fishing' ? map : null,
      sculpting,
    )
    view.render(t, events)
    const p = view.watching?.person
    if (p?.life) {
      const note = el('walkNote')
      const text =
        periods[view.period] + ' · ' + p.life.name + ' · ' + trades[p.job][0] + '　' + walkingText(p)
      if (note.textContent !== text) note.textContent = text
      note.hidden = false
    }
  }
  events.update(0)
  view.resize()
  view.render(0, events)
  const fadeIn = await intro.finish(view.paintScene.reveal)
  if (innerWidth !== startWidth || innerHeight !== startHeight || devicePixelRatio !== startRatio) {
    view.resize()
    view.render(0, events)
  }
  controls()
  ui.hidden = false
  if (!canSave && !startupNotice) startupNotice = '本局暂时无法保存，请检查本机存储空间和权限'
  if (startupNotice) notice(startupNotice, 2)
  if (fadeIn) ui.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' })
  requestAnimationFrame(frame)
}
const intro = startOpening(el('loading'))
init(intro).catch((e) => {
  intro.stop()
  console.error(e)
  el('loading').textContent = '请在完整的游戏目录中打开此页'
})
