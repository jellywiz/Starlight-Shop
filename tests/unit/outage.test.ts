import { beforeAll, describe, expect, it } from 'vitest'

import {
  DROP_TOKEN_TTL_SECONDS,
  isDroppablePath,
  signDropRequest,
  verifyDropRequest,
} from '@/lib/site/outage'

beforeAll(() => {
  process.env.PAYLOAD_SECRET = 'unit-test-secret-that-is-long-enough-for-production-rules'
})

describe('isDroppablePath', () => {
  it('accepts the cached public routes only', () => {
    expect(isDroppablePath('/en/about')).toBe(true)
    expect(isDroppablePath('/ckb/contact')).toBe(true)
    expect(isDroppablePath('/ar/products/pink-heart-necklace')).toBe(true)
    expect(isDroppablePath('/ar/products/item-a1b2c3')).toBe(true)
    expect(isDroppablePath('/start/home')).toBe(true)
    expect(isDroppablePath('/en')).toBe(true)
    expect(isDroppablePath('/ckb/city/12')).toBe(true)
    expect(isDroppablePath('/ar/favourites')).toBe(true)
  })

  it('rejects everything else', () => {
    for (const path of [
      '/',
      '/en/',
      '/start/other',
      '/en/city/0',
      '/en/city/x',
      '/en/products',
      '/en/products/',
      '/en/products/x/preview',
      '/de/about',
      '/admin',
      '/api/products',
      '/en/products/Bad Slug',
      '/en/products/..%2F',
      'en/about',
      '/(site)/[locale]',
    ]) {
      expect(isDroppablePath(path), path).toBe(false)
    }
  })
})

describe('drop request signatures', () => {
  const now = 1_780_000_000_000

  it('round-trips for the same path within the TTL window', () => {
    const signature = signDropRequest('/en/about', now)
    expect(signature).toMatch(/^\d{10}\.[0-9a-f]{64}$/)
    expect(verifyDropRequest('/en/about', signature, now)).toBe(true)
    expect(
      verifyDropRequest('/en/about', signature, now + (DROP_TOKEN_TTL_SECONDS - 1) * 1000),
    ).toBe(true)
  })

  it('rejects expired and far-future tokens', () => {
    const signature = signDropRequest('/en/about', now)
    expect(
      verifyDropRequest('/en/about', signature, now + (DROP_TOKEN_TTL_SECONDS + 1) * 1000),
    ).toBe(false)
    expect(verifyDropRequest('/en/about', signature, now - 120_000)).toBe(false)
  })

  it('does not transfer to another path and rejects tampered or malformed values', () => {
    const signature = signDropRequest('/en/about', now)
    const [ts, hex] = signature.split('.')
    expect(verifyDropRequest('/en/contact', signature, now)).toBe(false)
    expect(
      verifyDropRequest(
        '/en/about',
        `${ts}.${hex!.replace(/^./, (c) => (c === '0' ? '1' : '0'))}`,
        now,
      ),
    ).toBe(false)
    expect(verifyDropRequest('/en/about', `${Number(ts) + 1}.${hex}`, now)).toBe(false)
    expect(verifyDropRequest('/en/about', '', now)).toBe(false)
    expect(verifyDropRequest('/en/about', 'not-hex', now)).toBe(false)
    expect(verifyDropRequest('/en/about', signature.slice(0, -1), now)).toBe(false)
  })
})
