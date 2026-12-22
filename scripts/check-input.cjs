// Optional browser check. PLAYWRIGHT_PATH can point to a Playwright package
// outside this project. Chromium runs with an ephemeral browser profile.
const assert = require('node:assert/strict')
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require(process.env.PLAYWRIGHT_PATH ? resolve(process.env.PLAYWRIGHT_PATH) : 'playwright')

const url = pathToFileURL(process.argv[2] || resolve(__dirname, '../index.html')).href
const key = 'bianhe.town.1'
const fixture = {
  land: { kind: 0, size: 3, hydro: 'river', seed: 74 },
  plots: [],
  mode: 0,
  climate: { season: 'spring', weather: 'sunny' },
  auto: { season: false, mode: false, weather: false },
  festival: 'off',
}

async function ready(page) {
  await page.locator('#ui').waitFor({ state: 'visible', timeout: 75000 })
  await page.locator('#loading').waitFor({ state: 'hidden' })
  await page.keyboard.press('Space')
}
const read = (page, slot = key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), slot)

async function shelves(page) {
  // On this fixed map and viewport, the same buildable cell is visible
  // above both shelves. Verify the cell with an actual second click.
  for (const [tool, panel] of [['more', '#options'], ['wall', '#choices']]) {
    await page.locator('#tray [data-type=' + tool + ']').click()
    assert.ok(await page.locator(panel).isVisible(), panel)
    await page.mouse.click(550, 210)
    assert.ok(await page.locator(panel).isHidden(), '面板未收起 ' + panel)
    assert.deepEqual((await read(page)).plots, [], '收起面板误建 ' + panel)
  }
  await page.mouse.click(550, 210)
  const { plots } = await read(page)
  assert.equal(plots.length, 1)
  assert.equal(plots[0].t, 'wall')
  await page.keyboard.press('Control+z')
  assert.deepEqual((await read(page)).plots, [])
}

async function stalePage(old) {
  const newer = await old.context().newPage()
  await newer.goto(url)
  await ready(newer)
  await newer.mouse.click(550, 425)
  await newer.locator('#rename').click()
  const name = '乙城新进度'
  await newer.locator('#cityName').fill(name)
  await newer.locator('#cityName').press('Enter')
  const latest = await read(newer)
  assert.equal(latest.land.name, name)
  assert.equal(latest.plots.length, 1)
  await newer.close()
  // Verify shared storage before reloading so independent origins cannot pass.
  assert.equal((await read(old)).land.name, name)
  await old.reload()
  await ready(old)
  for (const slot of [key, key + '.0']) {
    const saved = await read(old, slot)
    assert.equal(saved.land.name, name, '旧页覆盖城名 ' + slot)
    assert.deepEqual(saved.plots, latest.plots, '旧页覆盖地块 ' + slot)
  }
  assert.equal(await old.locator('#biome').textContent(), name)
  assert.equal(await old.locator('#homes').textContent(), '1')
}

// A DOM click bypasses hit testing, and locator clicks may scroll a misplaced
// button into view. Sample its exposed area, then press its displayed centre.
async function pressCentre(page, locator, touch, label) {
  const { x, y, clear } = await locator.evaluate(async (button) => {
    const panel = button.closest('dialog, #options')
    await Promise.all(panel.getAnimations().map((a) => a.finished))
    const { left, top, width, height } = button.getBoundingClientRect()
    const x = left + width / 2
    const y = top + height / 2
    const inset = [-0.25, 0, 0.25]
    const clear = inset.every((u) => inset.every((v) =>
      button.contains(document.elementFromPoint(x + u * width, y + v * height))))
    return { x, y, clear }
  })
  assert.ok(clear, '按钮被挡 ' + label)
  if (touch) await page.touchscreen.tap(x, y)
  else await page.mouse.click(x, y)
}

async function buttons(page, width, height, touch) {
  await page.setViewportSize({ width, height })
  const press = (button) => (touch ? button.tap() : button.click())
  for (const mode of ['#freeCity', '#songCities']) {
    await press(page.locator('#generate'))
    if (mode === '#songCities') await press(page.locator(mode))
    assert.equal(await page.locator(mode).getAttribute('aria-pressed'), 'true')
    const label = width + '×' + height + ' ' + mode
    await pressCentre(page, page.locator('#close'), touch, label)
    assert.ok(await page.locator('#panel').isHidden(), '关闭按钮被挡 ' + label)
  }
  if (!touch) return
  await press(page.locator('#tray [data-type=more]'))
  for (const name of ['市井', '山水', '宫城']) {
    const tab = page.locator('#tabs').getByRole('button', { name, exact: true })
    await pressCentre(page, tab, touch, width + '×' + height + ' ' + name)
    assert.equal(await tab.getAttribute('aria-pressed'), 'true', name)
    assert.ok(await page.locator('#options').isVisible())
    assert.ok(await page.locator('#climatePanel').isHidden(), '误触时令栏 ' + name)
  }
  await page.keyboard.press('Escape')
}

async function manageHistory(page) {
  await page.setViewportSize({ width: 1100, height: 700 })
  const current = await read(page)
  const town = (name, kind = 0) => ({ ...fixture, land: { ...fixture.land, kind, name } })
  const live = town('远山新城', 1), old = town('旧时河埠'), keep = town('柳岸人家')
  // The import backup intentionally matches the landscape being removed.
  await page.evaluate(({ key, live, old, keep }) => {
    localStorage.setItem(key + '.1', JSON.stringify(live))
    localStorage.setItem(key + '.history', JSON.stringify([old, keep]))
    localStorage.setItem(key + '.beforeImport', JSON.stringify(live))
  }, { key, live, old, keep })
  const click = (selector) => page.locator(selector).click()
  const open = async () => {
    await click('#menu')
    await page.locator('#content .row').first().click()
  }
  const selected = page.locator('.townCard[aria-pressed="true"]')
  await open()
  await click('#townManage')
  assert.ok(await page.locator('.townCard[aria-current]').isDisabled())
  await click('#townAll')
  assert.equal(await selected.count(), 3)
  assert.equal(await selected.filter({ hasText: current.land.name }).count(), 0)
  await click('#townAll')
  assert.equal(await selected.count(), 0)
  await page.locator('.townCard[aria-pressed]').filter({ hasText: old.land.name }).click()
  await click('#townDelete')
  await click('#townReturn')
  await click('#townCancel')
  assert.deepEqual(await read(page, key + '.history'), [old, keep])
  assert.deepEqual(await read(page, key + '.1'), live)

  await click('#townManage')
  for (const entry of [live, old])
    await page.locator('.townCard[aria-pressed]').filter({ hasText: entry.land.name }).click()
  await click('#townDelete')
  const names = await page.locator('.albumConfirm li').allTextContents()
  assert.equal(names.length, 2)
  for (const entry of [live, old]) assert.ok(names.some((s) => s.includes(entry.land.name)))
  await click('#townConfirm')
  assert.equal(await read(page, key + '.1'), null)
  assert.deepEqual(await read(page, key + '.history'), [keep])
  await page.reload()
  await ready(page)
  await open()
  assert.deepEqual(await page.locator('.townCard b').allTextContents(), [current.land.name, keep.land.name])
  assert.deepEqual(await read(page, key + '.beforeImport'), live)
  for (const slot of [key, key + '.0']) {
    const saved = await read(page, slot)
    assert.deepEqual(saved.land, current.land)
    assert.deepEqual(saved.plots, current.plots)
  }
}

async function main() {
  const browser = await chromium.launch({
    args: [
      '--enable-unsafe-swiftshader',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--allow-file-access-from-files',
    ],
  })
  try {
    const context = await browser.newContext({
      viewport: { width: 1100, height: 700 },
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    context.setDefaultTimeout(10000)
    const errors = []
    context.on('page', (page) => page.on('pageerror', (e) => errors.push(e.message)))
    const page = await context.newPage()
    await page.addInitScript(({ key, fixture }) => {
      if (location.protocol === 'file:' && !sessionStorage.getItem('seeded')) {
        localStorage.setItem(key, JSON.stringify(fixture))
        sessionStorage.setItem('seeded', '1')
      }
    }, { key, fixture })
    await page.goto(url)
    await ready(page)
    await shelves(page)
    await stalePage(page)
    for (const [w, h] of [[1440, 900], [1280, 720], [980, 670], [900, 660], [761, 561], [630, 402]])
      await buttons(page, w, h, false)
    for (const [w, h] of [[390, 844], [375, 667], [320, 568]]) await buttons(page, w, h, true)
    await manageHistory(page)
    assert.deepEqual(errors, [])
    console.log('输入检查通过 · 面板收起、双标签存档、18 次关闭、3 种触屏尺寸图录、营造历史批量删除')
  } finally {
    await browser.close()
  }
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
