import { describe, expect, it } from 'vitest'

import { pickTranslationWithLocale } from '@/hooks/localized'
import type { HappyCustomer } from '@/lib/catalog/types'
import { CUSTOMERS_ON_PRODUCT, customersForPiece } from '@/lib/site/customers'

const customer = (id: number, slug?: string): HappyCustomer => ({
  id,
  name: null,
  comment: { text: `Comment ${id}`, locale: 'en' },
  photo: null,
  piece: slug ? { slug, name: slug } : null,
})

describe('happy customers', () => {
  it('puts the customers of the piece first on its page and stops at the limit', () => {
    const all = [customer(1), customer(2, 'ring'), customer(3, 'star'), customer(4, 'star')]
    expect(customersForPiece(all, 'star').map((c) => c.id)).toEqual([3, 4, 1])
    expect(customersForPiece(all, 'other')).toHaveLength(CUSTOMERS_ON_PRODUCT)
    expect(customersForPiece([], 'star')).toEqual([])
  })

  it('shows a comment in the page language, else as it was written, with its language', () => {
    const both = { ckb: ' سوپاس ', ar: '', en: 'Thanks' }
    expect(pickTranslationWithLocale(both, 'en')).toEqual({ text: 'Thanks', locale: 'en' })
    expect(pickTranslationWithLocale(both, 'ar')).toEqual({ text: 'سوپاس', locale: 'ckb' })
    expect(pickTranslationWithLocale({ ckb: ' ', ar: null }, 'en')).toBeNull()
    expect(pickTranslationWithLocale(null, 'en')).toBeNull()
  })
})
