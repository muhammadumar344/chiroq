import assert from 'node:assert/strict'
import { test } from 'node:test'
import { normalizePhone } from './phone.ts'

void test('accepts the ways people type an Uzbek number', () => {
  for (const raw of ['+998 90 123 45 67', '901234567', '998901234567', '(90) 123-45-67']) {
    assert.equal(normalizePhone(raw), '+998901234567', raw)
  }
})

void test('refuses anything that is not a full number', () => {
  for (const raw of ['', '12345', 'telefon yo‘q', '90 123 45 6a', '+7 901 234 56 789']) {
    assert.equal(normalizePhone(raw), null, raw)
  }
})
