import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PICTURE, boxAround, ease, fitInto, homeView, isWide, mixViews, type Box } from './view.ts'

const HOUSE: Box = { x: 1800, y: 60, width: 1300, height: 1700 }

const onScreen = (box: Box, view: { x: number; y: number; scale: number }): Box => ({
  x: view.x + box.x * view.scale,
  y: view.y + box.y * view.scale,
  width: box.width * view.scale,
  height: box.height * view.scale,
})

void test('on a wide screen the picture fills the height and leaves the left side to the text', () => {
  for (const [width, height] of [
    [1366, 768],
    [1440, 900],
    [1920, 1080],
    [2560, 1080],
  ] as const) {
    const view = homeView({ width, height }, HOUSE, 300)
    const house = onScreen(HOUSE, view)
    assert.equal(PICTURE.height * view.scale, height)
    assert.ok(view.x + PICTURE.width * view.scale >= width, 'no gap on the right')
    assert.ok(house.x > width * 0.4, `${width}: ${house.x}`)
    assert.ok(house.x + house.width < width, `${width}`)
  }
})

void test('on a phone the whole house stands below the text and inside the screen', () => {
  for (const [width, height] of [
    [390, 844],
    [360, 640],
    [768, 1024],
  ] as const) {
    const house = onScreen(HOUSE, homeView({ width, height }, HOUSE, 300))
    assert.ok(house.x >= 0 && house.x + house.width <= width, `${width}`)
    assert.ok(house.y >= 299 && house.y + house.height <= height, `${width}`)
    const view = homeView({ width, height }, HOUSE, 300)
    assert.ok(view.x + PICTURE.width * view.scale >= width - 0.01, `${width}: gap on the right`)
  }
})

void test('a target is centred in its frame and never blown up past the limit', () => {
  const target = { x: 2000, y: 500, width: 200, height: 100 }
  const frame = { x: 0, y: 0, width: 800, height: 900 }
  const free = onScreen(target, fitInto(target, frame))
  const limited = fitInto(target, frame, 2)

  assert.equal(free.width, 800)
  assert.equal(free.x + free.width / 2, 400)
  assert.equal(free.y + free.height / 2, 450)
  assert.equal(limited.scale, 2)
})

void test('the box holds every corner', () => {
  assert.deepEqual(boxAround([0.5, 0.25, 0.75, 0.3, 0.7, 0.5, 0.55, 0.45]), {
    x: 1760,
    y: 450,
    width: 880,
    height: 450,
  })
})

void test('a flight starts and ends exactly where it should', () => {
  const from = { x: -320, y: 0, scale: 0.5 }
  const to = { x: -3000, y: -900, scale: 2 }
  assert.deepEqual(mixViews(from, to, 0), from)
  assert.deepEqual(mixViews(from, to, 1), to)
  assert.equal(mixViews(from, to, 0.5).scale, 1)
  assert.deepEqual(mixViews(from, from, 0.4), from)
})

void test('easing runs from 0 to 1 without going back', () => {
  let last = 0
  for (let share = 0; share <= 1; share += 0.05) {
    assert.ok(ease(share) >= last)
    last = ease(share)
  }
  assert.equal(ease(0), 0)
  assert.equal(ease(1), 1)
})

void test('a tablet held upright is not wide, a laptop is', () => {
  assert.equal(isWide({ width: 820, height: 1180 }), false)
  assert.equal(isWide({ width: 1366, height: 768 }), true)
})
