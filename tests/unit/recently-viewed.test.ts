import { describe, expect, it } from 'vitest'

import {
  MAX_RECENTLY_VIEWED,
  parseRecentlyViewed,
  prependRecentlyViewed,
} from '@/lib/site/recently-viewed'

describe('recently viewed helpers (sessionStorage product strip)', () => {
  it('parses valid product slugs, once each, in order', () => {
    expect(parseRecentlyViewed(JSON.stringify(['moon-ring', 'star-a1', 'moon-ring']))).toEqual([
      'moon-ring',
      'star-a1',
    ])
  })

  it('ignores malformed JSON and invalid slug values', () => {
    expect(parseRecentlyViewed(null)).toEqual([])
    expect(parseRecentlyViewed('not json')).toEqual([])
    expect(parseRecentlyViewed('{"a":1}')).toEqual([])
    expect(
      parseRecentlyViewed(JSON.stringify(['ok-1', 42, '../etc', 'Upper', '<b>', 'a--b'])),
    ).toEqual(['ok-1'])
  })

  it('caps parsed slugs at MAX_RECENTLY_VIEWED', () => {
    const many = Array.from({ length: MAX_RECENTLY_VIEWED + 5 }, (_, i) => `piece-${i}`)
    expect(parseRecentlyViewed(JSON.stringify(many))).toHaveLength(MAX_RECENTLY_VIEWED)
  })

  it('prepends a viewed slug to the front, deduplicating and capping', () => {
    expect(prependRecentlyViewed(['a', 'b', 'c'], 'b')).toEqual(['b', 'a', 'c'])
    expect(prependRecentlyViewed(['a', 'b', 'c', 'd', 'e'], 'f')).toEqual(['f', 'a', 'b', 'c', 'd'])
    expect(prependRecentlyViewed(['a', 'b'], 'INVALID!')).toEqual(['a', 'b'])
  })
})
