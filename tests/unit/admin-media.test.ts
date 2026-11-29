import { describe, expect, it } from 'vitest'

import { adminThumb, moveItem, relationIdOf } from '@/lib/admin-media'

describe('adminThumb', () => {
  it('prefers the smallest generated copy', () => {
    expect(
      adminThumb({
        url: '/o.jpg',
        width: 3000,
        height: 4000,
        sizes: {
          w320: { url: '/320.jpg', width: 320, height: 427 },
          w640: { url: '/640.jpg', width: 640, height: 853 },
        },
      }),
    ).toEqual({ src: '/320.jpg', width: 320, height: 427 })
  })

  it('falls back to the next size, then to the original (a small photo has no sizes)', () => {
    expect(
      adminThumb({ url: '/o.jpg', sizes: { w320: { url: null }, w640: { url: '/640.jpg' } } }),
    ).toMatchObject({ src: '/640.jpg' })
    expect(adminThumb({ url: '/o.jpg', width: 200, height: 250, sizes: {} })).toEqual({
      src: '/o.jpg',
      width: 200,
      height: 250,
    })
  })

  it('returns null without a document or any address', () => {
    expect(adminThumb(null)).toBeNull()
    expect(adminThumb({ sizes: {} })).toBeNull()
  })
})

describe('relationIdOf', () => {
  it('reads bare ids and populated documents', () => {
    expect(relationIdOf(4)).toBe(4)
    expect(relationIdOf('7')).toBe('7')
    expect(relationIdOf({ id: 9, url: '/x.jpg' })).toBe(9)
    expect(relationIdOf(null)).toBeNull()
    expect(relationIdOf({ url: '/x.jpg' })).toBeNull()
  })
})

describe('moveItem', () => {
  it('moves an item and leaves the input untouched', () => {
    const list = [1, 2, 3, 4]
    expect(moveItem(list, 2, 0)).toEqual([3, 1, 2, 4])
    expect(moveItem(list, 0, 3)).toEqual([2, 3, 4, 1])
    expect(list).toEqual([1, 2, 3, 4])
  })

  it('ignores moves outside the list', () => {
    expect(moveItem([1, 2], 0, 5)).toEqual([1, 2])
    expect(moveItem([1, 2], -1, 0)).toEqual([1, 2])
  })
})
