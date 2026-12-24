import { describe, expect, it } from 'vitest'

import { catalogUrl, type FieldValues } from '@/lib/catalog/form-url'
import { catalogPath, parseCatalogParams, withoutSearch } from '@/lib/catalog/params'

function query(qs: string) {
  const parsed = parseCatalogParams('en', new URLSearchParams(qs))
  if (!parsed.ok) {
    throw new Error('invalid')
  }
  return parsed.query
}

const fields = (patch: Partial<FieldValues>): FieldValues => ({
  q: '',
  category: '',
  min: '',
  max: '',
  availability: 'all',
  sale: '',
  sort: '',
  ...patch,
})

describe('removing the search keeps the chosen sort (P2-10)', () => {
  it('keeps price and newest sorts, filters, and goes back to page 1', () => {
    expect(
      catalogPath('en', withoutSearch(query('q=moon&sort=price-asc&category=rings&page=2'))),
    ).toBe('/en/products?category=rings&sort=price-asc')
    expect(catalogPath('en', withoutSearch(query('q=moon&sort=price-desc')))).toBe(
      '/en/products?sort=price-desc',
    )
    expect(catalogPath('en', withoutSearch(query('q=moon&sort=newest')))).toBe('/en/products')
  })

  it('turns relevance (the search default) into the plain catalogue order', () => {
    expect(catalogPath('en', withoutSearch(query('q=moon')))).toBe('/en/products')
    expect(catalogPath('en', withoutSearch(query('q=moon&sort=relevance&max=5000')))).toBe(
      '/en/products?max=5000',
    )
  })
})

describe('filter form URLs', () => {
  it('never writes sort=relevance without a search', () => {
    expect(catalogUrl(fields({ sort: 'relevance' }), 'en')).toBe('/en/products')
    expect(catalogUrl(fields({ sort: 'relevance', category: 'rings' }), 'ckb')).toBe(
      '/ckb/products?category=rings',
    )
  })

  it('keeps a chosen sort when the search box is emptied', () => {
    expect(catalogUrl(fields({ q: 'moon', sort: 'price-asc' }), 'en')).toBe(
      '/en/products?q=moon&sort=price-asc',
    )
    expect(catalogUrl(fields({ q: '', sort: 'price-asc' }), 'en')).toBe(
      '/en/products?sort=price-asc',
    )
  })

  it('omits defaults: relevance while searching, newest otherwise', () => {
    expect(catalogUrl(fields({ q: 'moon', sort: 'relevance' }), 'en')).toBe('/en/products?q=moon')
    expect(catalogUrl(fields({ q: 'moon', sort: 'newest' }), 'en')).toBe(
      '/en/products?q=moon&sort=newest',
    )
    expect(catalogUrl(fields({ sort: 'newest', availability: 'all' }), 'en')).toBe('/en/products')
  })
})
