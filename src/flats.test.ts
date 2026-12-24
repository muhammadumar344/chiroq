import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  FLATS,
  FREE_FLATS,
  PLANS,
  ROOM_COUNTS,
  findFlat,
  formatArea,
  formatNumber,
  freeWith,
  neighbour,
  planArea,
  sidesOf,
  type PlanId,
} from './flats.ts'

const cellKey = (floor: number, side: string, bay: number): string => `${floor}${side}${bay}`

void test('no window belongs to two flats and no window is left without one', () => {
  const keys = FLATS.flatMap((flat) =>
    flat.cells.map((cell) => cellKey(flat.floor, cell.side, cell.bay)),
  )
  const expected: string[] = []

  for (let floor = 2; floor <= 11; floor += 1) {
    const frontBays = floor <= 8 ? 8 : 5
    for (let bay = 0; bay < frontBays; bay += 1) expected.push(cellKey(floor, 'F', bay))
    for (let bay = 0; bay < 6; bay += 1) expected.push(cellKey(floor, 'S', bay))
  }

  assert.equal(new Set(keys).size, keys.length)
  assert.deepEqual([...keys].sort(), expected.sort())
})

void test('flats are numbered from 1 upwards without gaps', () => {
  assert.deepEqual(
    FLATS.map((flat) => flat.id),
    FLATS.map((_, index) => index + 1),
  )
})

void test('the area of a flat is the sum of its rooms', () => {
  for (const plan of Object.keys(PLANS) as PlanId[]) {
    const sum = PLANS[plan].areas.reduce((total, room) => total + room.area, 0)
    assert.ok(Math.abs(planArea(plan) - sum) < 0.051, plan)
  }
  assert.equal(planArea('1'), 42.3)
  assert.equal(planArea('4'), 92)
})

void test('each flat has as many living rooms and bedrooms as its plan promises', () => {
  for (const flat of FLATS) {
    const bedrooms = flat.cells.filter((cell) => cell.shape === 'pills').length
    const kitchens = flat.cells.filter((cell) => cell.shape === 'round').length
    assert.equal(kitchens, 1, `flat ${flat.id}`)
    assert.equal(flat.rooms, bedrooms + 1, `flat ${flat.id}`)
  }
})

void test('a mirrored flat has its windows in the opposite order', () => {
  const mirrored = FLATS.find((flat) => flat.plan === '2' && flat.mirrored)
  const straight = FLATS.find((flat) => flat.plan === '2' && !flat.mirrored)
  assert.deepEqual(
    mirrored?.cells.map((cell) => cell.shape),
    straight?.cells.map((cell) => cell.shape).reverse(),
  )
})

void test('the same flat costs more on a higher floor, in whole millions', () => {
  const sameFlat = FLATS.filter((flat) => flat.plan === '1')
  sameFlat.forEach((flat, index) => {
    const below = sameFlat[index - 1]
    assert.equal(flat.price % 1_000_000, 0)
    if (below) assert.ok(flat.price > below.price)
  })
})

void test('every number of rooms on offer has a free flat', () => {
  for (const rooms of ROOM_COUNTS) {
    const found = freeWith(rooms)
    assert.ok(found.length > 0, `${rooms}`)
    assert.ok(found.every((flat) => flat.rooms === rooms && !flat.sold))
  }
  assert.equal(freeWith(null).length, FREE_FLATS.length)
})

void test('the list of free flats starts with the cheapest', () => {
  const prices = freeWith(null).map((flat) => flat.price)
  assert.deepEqual(
    prices,
    [...prices].sort((a, b) => a - b),
  )
})

void test('walking through the free flats goes round and skips the sold ones', () => {
  const first = FREE_FLATS[0]
  const last = FREE_FLATS[FREE_FLATS.length - 1]
  assert.ok(first && last)
  assert.equal(neighbour(last.id, 1).id, first.id)
  assert.equal(neighbour(first.id, -1).id, last.id)
  assert.ok(FREE_FLATS.every((flat) => !neighbour(flat.id, 1).sold))
})

void test('a corner flat has windows on both sides', () => {
  assert.deepEqual(sidesOf(FLATS.find((flat) => flat.plan === '4')!), ['F', 'S'])
  assert.deepEqual(sidesOf(FLATS.find((flat) => flat.plan === '3')!), ['S'])
})

void test('an unknown number finds nothing', () => {
  assert.equal(findFlat(0), null)
  assert.equal(findFlat(null), null)
  assert.equal(findFlat(1)?.floor, 2)
})

void test('numbers are written the Uzbek way', () => {
  assert.equal(formatNumber(1_247_000_000), '1\u00a0247\u00a0000\u00a0000')
  assert.equal(formatNumber(900), '900')
  assert.equal(formatArea(42.3), '42,3')
  assert.equal(formatArea(92), '92')
})

void test('the picture knows where every window is', () => {
  const quads = JSON.parse(readFileSync(new URL('./quads.json', import.meta.url), 'utf8')) as {
    id: number
    cells: { side: string; bay: number; at: number[] }[]
  }[]

  assert.deepEqual(
    quads.map((flat) => flat.cells.map((cell) => `${flat.id}${cell.side}${cell.bay}`)),
    FLATS.map((flat) => flat.cells.map((cell) => `${flat.id}${cell.side}${cell.bay}`)),
  )
  for (const cell of quads.flatMap((flat) => flat.cells)) {
    assert.equal(cell.at.length, 8)
    assert.ok(cell.at.every((value) => value > 0 && value < 1))
  }
})
