import test from 'node:test'
import assert from 'node:assert/strict'
import { capitalSpec } from '../src/capitals.js'
import { configure, grade, peakHeight, plots, terrainMark } from '../src/land.js'
import { LandscapeInk, paintedPeak, terrace, terraceFoot, terraceProfile } from '../src/terraces.js'
import { rowAt, valid } from '../src/world.js'

test('西湖西南山脚从屋基平顺接入山体，保留原有地块标高', () => {
  configure(capitalSpec('linan'))
  // Each of these terraces meets a crag on both its east and south sides.
  for (const [x, r] of [
    [-18, 6],
    [-20, 9],
  ]) {
    const h = grade(x, r)
    assert.equal(h, 5 / 8)
    assert.ok(terraceFoot(x, r) > 0)
    const ink = new LandscapeInk()
    terrace(ink, x, r)
    for (const [dx, dr] of [
      [1, 0],
      [0, 1],
    ]) {
      assert.equal(grade(x + dx, r + dr), 0)
      const grid = terrace(ink, x + dx, r + dr, true)
      const section = [0, 1, 2, 3, 4].map((i) => grid[4 - i * dx][4 - i * dr].pos[1])
      assert.equal(section.at(-1), h)
      assert.ok(Math.min(...section) >= Math.min(h, section[0]) - 0.08)
    }
  }
})

test('临安、应天、顺天的山脚与台地共用同一条边及两端转角', () => {
  for (const city of ['linan', 'nanjing', 'shuntian']) {
    configure(capitalSpec(city))
    const ink = new LandscapeInk()
    const cells = new Map()
    for (const { x, r } of plots) {
      if (!paintedPeak(x, r) && !grade(x, r)) continue
      terrace(ink, x, r, paintedPeak(x, r))
      cells.set(x + ',' + r, [...new Set(ink.patches.at(-1).points)])
    }
    let edges = 0
    for (const { x, r } of plots) {
      if (!paintedPeak(x, r)) continue
      const surface = terraceProfile(x, r)
      for (const [dx, dr] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const u = x + dx,
          v = r + dr
        if (!valid(u, v) || !grade(u, v)) continue
        const rim = Math.min(peakHeight(x, r), grade(u, v))
        assert.equal(surface(dx / 2, dr / 2), rim)
        const shared = ({ pos: [a, , z] }) => Math.abs(dx ? a - x - dx / 2 : rowAt(a, z) - r - dr / 2) < 1e-7
        const ridge = cells.get(x + ',' + r).filter(shared)
        const plot = new Set(cells.get(u + ',' + v).filter(shared))
        assert.ok(ridge.length >= 3 && ridge.length === plot.size)
        assert.ok(ridge.every((p) => plot.has(p)))
        edges++
      }
    }
    assert.ok(edges > 0)
  }
})

test('旧城中手绘的山基保留零高或明确记录的标高，还原后重新衔接天然坡脚', () => {
  const city = capitalSpec('linan')
  for (const base of [0, 2]) {
    configure({ ...city, terrain: { '-17,6': -3 }, ridgeBase: base ? { '-17,6': base } : undefined })
    assert.equal(terraceProfile(-18, 6)(0.5, 0), base / 8)
    assert.equal(terraceProfile(-17, 6)(-0.5, 0), base / 8)
  }
  configure(city)
  assert.equal(terrainMark(-17, 6), -2)
  assert.equal(terraceProfile(-17, 6)(-0.5, 0), grade(-18, 6))
})
