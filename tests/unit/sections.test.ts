import { describe, expect, it } from 'vitest'

import { isDroppablePath } from '@/lib/site/outage'
import { sectionAddress, sectionIdFrom } from '@/lib/site/sections'

describe('section addresses', () => {
  it('are the English name and the number', () => {
    expect(sectionAddress(3, 'Valentine')).toBe('valentine-3')
    expect(sectionAddress(12, '  Mother’s Day 2027! ')).toBe('mother-s-day-2027-12')
    expect(sectionAddress(4, 'ڤالەنتاین')).toBe('section-4')
    expect(sectionAddress(4, null)).toBe('section-4')
  })

  it('stay short, and can always be read back', () => {
    for (const name of ['Valentine', 'Top 10', 'a'.repeat(80), `${'ab '.repeat(26)}`, 'هدايا']) {
      const address = sectionAddress(27, name)
      expect(address.length).toBeLessThanOrEqual(63)
      expect(sectionIdFrom(address), address).toBe(27)
      expect(isDroppablePath(`/ckb/collections/${address}`), address).toBe(true)
    }
  })

  it('refuse anything that is not one', () => {
    for (const address of ['valentine', '3', '-3', 'x-0', 'x-03', 'X-3', 'a--3', 'x-3/y', '']) {
      expect(sectionIdFrom(address), address).toBeNull()
    }
  })
})
