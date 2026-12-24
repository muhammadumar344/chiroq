import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  DAY_OF,
  clock,
  daylight,
  duration,
  isSunlit,
  sunAt,
  sunlitMinutes,
  sunlitSpans,
} from './sun.ts'

const near = (value: number, target: number, by: number): void => {
  assert.ok(Math.abs(value - target) <= by, `${value} is not within ${by} of ${target}`)
}

const highest = (day: number): { minute: number; height: number; azimuth: number } => {
  let best = { minute: 0, height: -90, azimuth: 0 }
  for (let minute = 0; minute < 1440; minute += 1) {
    const place = sunAt(day, minute)
    if (place.height > best.height) best = { minute, ...place }
  }
  return best
}

void test('at noon the sun stands due south at the height the latitude gives', () => {
  // 90 - 41.31 + 23.44 in June, 90 - 41.31 - 23.44 in December
  const june = highest(DAY_OF.summer)
  const december = highest(DAY_OF.winter)
  near(june.height, 72.13, 0.1)
  near(december.height, 25.25, 0.1)
  near(june.azimuth, 180, 1)
  near(december.azimuth, 180, 1)
  // Tashkent lives a little ahead of the sun: noon comes about 12:20
  near(december.minute, 12 * 60 + 21, 3)
})

void test('day length matches the sunrise equation, worked out separately', () => {
  // cos(half day) = (sin(-0.833) - sin(latitude) sin(tilt)) / (cos(latitude) cos(tilt))
  const dayLength = (tilt: number): number => {
    const rad = Math.PI / 180
    const [lat, dec] = [41.31 * rad, tilt * rad]
    const cosHalf =
      (Math.sin(-0.833 * rad) - Math.sin(lat) * Math.sin(dec)) / (Math.cos(lat) * Math.cos(dec))
    return (Math.acos(cosHalf) / rad / 15) * 2 * 60
  }
  const june = daylight(DAY_OF.summer)
  const december = daylight(DAY_OF.winter)

  near(june.to - june.from, dayLength(23.44), 3)
  near(december.to - december.from, dayLength(-23.44), 3)
  // Noon is halfway between sunrise and sunset
  near((june.from + june.to) / 2, highest(DAY_OF.summer).minute, 3)
  near((december.from + december.to) / 2, highest(DAY_OF.winter).minute, 3)
})

void test('in the morning the sun is in the east, in the evening in the west', () => {
  assert.ok(sunAt(DAY_OF.winter, 9 * 60).azimuth < 180)
  assert.ok(sunAt(DAY_OF.winter, 16 * 60).azimuth > 180)
})

void test('the side of the house gets the morning, the front gets the afternoon', () => {
  const morning = sunAt(DAY_OF.summer, 8 * 60)
  const evening = sunAt(DAY_OF.summer, 18 * 60)
  assert.equal(isSunlit('S', morning), true)
  assert.equal(isSunlit('F', morning), false)
  assert.equal(isSunlit('S', evening), false)
  assert.equal(isSunlit('F', evening), true)
})

void test('no room is sunlit at night', () => {
  for (const side of ['F', 'S'] as const) {
    assert.equal(isSunlit(side, sunAt(DAY_OF.summer, 0)), false)
    assert.equal(isSunlit(side, sunAt(DAY_OF.winter, 19 * 60)), false)
  }
})

void test('each side has one unbroken stretch of sun inside the daylight hours', () => {
  for (const day of Object.values(DAY_OF)) {
    const light = daylight(day)
    for (const side of ['F', 'S'] as const) {
      const spans = sunlitSpans(side, day)
      assert.equal(spans.length, 1)
      assert.ok(spans.every(({ from, to }) => from >= light.from && to <= light.to))
    }
  }
})

void test('a corner flat gets at least as much sun as its better side, counted once', () => {
  const day = DAY_OF.winter
  const front = sunlitMinutes(['F'], day)
  const side = sunlitMinutes(['S'], day)
  const both = sunlitMinutes(['F', 'S'], day)
  assert.ok(both >= Math.max(front, side))
  assert.ok(both < front + side)
})

void test('times and lengths are written for people', () => {
  assert.equal(clock(7 * 60 + 5), '07:05')
  assert.equal(clock(12 * 60 + 59.7), '13:00')
  assert.equal(duration(438), '7 soat 20 daqiqa')
  assert.equal(duration(419), '7 soat')
  assert.equal(duration(34), '30 daqiqa')
})
