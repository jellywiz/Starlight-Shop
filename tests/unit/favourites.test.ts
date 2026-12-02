import { describe, expect, it } from 'vitest'

import { MAX_FAVOURITES, parseFavourites } from '@/lib/site/favourites'

describe('parseFavourites (the Saved list in this browser, U14)', () => {
  it('keeps valid product slugs, once each, in order', () => {
    expect(parseFavourites(JSON.stringify(['moon-ring', 'star-a1', 'moon-ring']))).toEqual([
      'moon-ring',
      'star-a1',
    ])
  })

  it('ignores anything that is not a slug list', () => {
    expect(parseFavourites(null)).toEqual([])
    expect(parseFavourites('not json')).toEqual([])
    expect(parseFavourites('{"a":1}')).toEqual([])
    expect(parseFavourites(JSON.stringify(['ok', 3, '../etc', 'Upper', '<b>', 'a--b']))).toEqual([
      'ok',
    ])
  })

  it('holds at most MAX_FAVOURITES pieces', () => {
    const many = Array.from({ length: MAX_FAVOURITES + 10 }, (_, i) => `piece-${i}`)
    expect(parseFavourites(JSON.stringify(many))).toHaveLength(MAX_FAVOURITES)
  })
})
