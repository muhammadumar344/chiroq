import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FLATS } from './flats.ts'
import { FIRST_SHARE, MONTHS, splitPrice } from './payment.ts'

void test('all payments together are exactly the price, for every flat and every plan', () => {
  for (const { price } of FLATS) {
    for (let share = FIRST_SHARE.min; share <= FIRST_SHARE.max; share += FIRST_SHARE.step) {
      for (let months = MONTHS.min; months <= MONTHS.max; months += 1) {
        const pay = splitPrice(price, share, months)
        assert.equal(pay.first + pay.monthly * (pay.months - 1) + pay.last, price)
      }
    }
  }
})

void test('the last month is never larger than the others and never empty', () => {
  for (const { price } of FLATS) {
    for (let months = MONTHS.min; months <= MONTHS.max; months += 1) {
      const pay = splitPrice(price, FIRST_SHARE.max, months)
      assert.ok(pay.last > 0 && pay.last <= pay.monthly, `${price} / ${months}`)
    }
  }
})

void test('a longer plan costs less each month', () => {
  assert.ok(splitPrice(800_000_000, 30, 36).monthly < splitPrice(800_000_000, 30, 12).monthly)
})

void test('the first payment is at least the share that was asked for', () => {
  const pay = splitPrice(516_000_000, 30, 24)
  assert.equal(pay.first, 155_000_000)
  assert.equal(pay.monthly, 15_050_000)
})

void test('values outside the sliders are pulled back to their ends', () => {
  assert.deepEqual(splitPrice(500_000_000, 0, 100), splitPrice(500_000_000, 20, 36))
  assert.deepEqual(splitPrice(500_000_000, 200, 1), splitPrice(500_000_000, 80, 6))
})
