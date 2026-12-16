import { describe, expect, it } from 'vitest'

import { localizedAlternates, trimMetaDescription } from '@/lib/site/metadata'

describe('metadata helpers (P3-2)', () => {
  it('trims long descriptions on a word boundary with an ellipsis', () => {
    expect(trimMetaDescription('  Short   handmade   ring.  ', 160)).toBe('Short handmade ring.')
    const long =
      'Handmade sterling silver necklace with a delicate crescent moon pendant crafted carefully for everyday wear and special occasions.'
    const trimmed = trimMetaDescription(long, 60)
    expect(trimmed.length).toBeLessThanOrEqual(60)
    expect(trimmed.endsWith('…')).toBe(true)
    expect(trimmed).toBe('Handmade sterling silver necklace with a delicate crescent…')
  })

  it('uses the supplied default locale for x-default alternates', () => {
    const enDefault = localizedAlternates('ar', 'products/moon-ring', 'en')
    expect(enDefault.languages?.['x-default']).toMatch(/\/en\/products\/moon-ring$/)
    expect(enDefault.canonical).toMatch(/\/ar\/products\/moon-ring$/)
  })
})
