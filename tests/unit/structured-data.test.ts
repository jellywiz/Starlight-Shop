import { describe, expect, it } from 'vitest'

import { getDictionary } from '@/i18n/dictionary'
import type { ProductDetail } from '@/lib/catalog/types'
import { productBreadcrumbJsonLd, productJsonLd } from '@/lib/site/structured-data'

const product = (overrides: Partial<ProductDetail> = {}): ProductDetail => ({
  id: 1,
  slug: 'silver-ring',
  name: 'Silver ring',
  category: { name: 'Rings', slug: 'rings' },
  priceIqd: 25000,
  oldPriceIqd: null,
  currency: 'IQD',
  isAvailable: true,
  isNew: false,
  cover: null,
  hoverPhoto: null,
  details: { material: null, colour: null, size: null, madeToOrder: false },
  description: 'Handmade.',
  photos: [],
  publishedAt: null,
  updatedAt: '2026-12-01T00:00:00Z',
  ...overrides,
})

describe('product structured data (P2-5)', () => {
  it('offers the price in dinars with the availability shown on the page', () => {
    const data = productJsonLd(product(), 'en')
    expect(data.offers).toEqual({
      '@type': 'Offer',
      url: 'http://localhost:3000/en/products/silver-ring',
      price: 25000,
      priceCurrency: 'IQD',
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
    })
  })

  it('marks sold-out and made-to-order pieces', () => {
    expect(productJsonLd(product({ isAvailable: false }), 'en').offers?.availability).toBe(
      'https://schema.org/OutOfStock',
    )
    const madeToOrder = product({
      details: { material: null, colour: null, size: null, madeToOrder: true },
    })
    expect(productJsonLd(madeToOrder, 'en').offers?.availability).toBe(
      'https://schema.org/BackOrder',
    )
  })

  it('leaves the offer out when there is no price', () => {
    expect(productJsonLd(product({ priceIqd: 0 }), 'en')).not.toHaveProperty('offers')
  })

  it('lists the breadcrumb in the page language', () => {
    const dict = getDictionary('ar')
    const data = productBreadcrumbJsonLd(product(), 'ar', dict)
    expect(data.itemListElement.map((step) => [step.position, step.name, step.item])).toEqual([
      [1, dict.nav.home, 'http://localhost:3000/ar'],
      [2, dict.nav.products, 'http://localhost:3000/ar/products'],
      [3, 'Rings', 'http://localhost:3000/ar/products?category=rings'],
      [4, 'Silver ring', 'http://localhost:3000/ar/products/silver-ring'],
    ])
  })
})
