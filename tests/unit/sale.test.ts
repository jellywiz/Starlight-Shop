import { describe, expect, it } from 'vitest'

import { isSalePrice } from '@/lib/catalog/dinar'
import { catalogUrl } from '@/lib/catalog/form-url'
import { catalogPath, parseCatalogParams } from '@/lib/catalog/params'

const sale = (qs: string) => {
  const parsed = parseCatalogParams('en', new URLSearchParams(qs))
  if (!parsed.ok) {
    throw new Error('invalid')
  }
  return parsed.query
}

describe('sale prices', () => {
  it('counts as a sale only with an old price above the price', () => {
    expect(isSalePrice(30000, 25000)).toBe(true)
    for (const old of [25000, 20000, 0, -1, 30000.5, null, undefined, '30000']) {
      expect(isSalePrice(old, 25000), String(old)).toBe(false)
    }
    expect(isSalePrice(30000, null)).toBe(false)
  })

  it('reads sale=1 and ignores anything else', () => {
    expect(sale('sale=1').sale).toBe(true)
    for (const qs of ['', 'sale=', 'sale=0', 'sale=yes']) {
      expect(sale(qs).sale, qs).toBe(false)
    }
  })

  it('writes the same address from the form and from the links', () => {
    const query = sale('category=rings&availability=available&sale=1&sort=price-asc&page=2')
    expect(catalogPath('en', { ...query, page: 1 })).toBe(
      '/en/products?category=rings&availability=available&sale=1&sort=price-asc',
    )
    expect(
      catalogUrl(
        {
          q: '',
          category: 'rings',
          min: '',
          max: '',
          availability: 'available',
          sale: '1',
          sort: 'price-asc',
        },
        'en',
      ),
    ).toBe('/en/products?category=rings&availability=available&sale=1&sort=price-asc')
    expect(catalogPath('en', { ...query, page: 1, sale: false })).not.toContain('sale')
  })
})
