import { describe, expect, it } from 'vitest'

import { isNewProduct, NEW_FOR_DAYS } from '@/lib/catalog/projection'

const DAY = 24 * 60 * 60 * 1000
const NOW = Date.parse('2026-12-02T12:00:00Z')

describe('isNewProduct (the "New" badge, U12)', () => {
  it('is new for three weeks after the first publication', () => {
    expect(NEW_FOR_DAYS).toBe(21)
    expect(isNewProduct(new Date(NOW - DAY).toISOString(), NOW)).toBe(true)
    expect(isNewProduct(new Date(NOW - 20.9 * DAY).toISOString(), NOW)).toBe(true)
    expect(isNewProduct(new Date(NOW - 21 * DAY).toISOString(), NOW)).toBe(false)
    expect(isNewProduct(new Date(NOW - 200 * DAY).toISOString(), NOW)).toBe(false)
  })

  it('is never new without a valid publication date', () => {
    expect(isNewProduct(null, NOW)).toBe(false)
    expect(isNewProduct(undefined, NOW)).toBe(false)
    expect(isNewProduct('not a date', NOW)).toBe(false)
  })
})
