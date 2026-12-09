import type { PayloadRequest } from 'payload'
import { describe, expect, it } from 'vitest'

import { capPublicPageSize, isPublicApiRequest, serverOnlyRead } from '@/lib/public-api'
import { countsTowardsApiLimit } from '@/lib/rest-throttle'
import { createThrottle } from '@/endpoints/throttle'

const owner = { collection: 'users', role: 'owner' } as unknown as PayloadRequest['user']
const req = (payloadAPI: PayloadRequest['payloadAPI'], user: PayloadRequest['user'] = null) =>
  ({ payloadAPI, user }) as PayloadRequest

describe('public data API (P2-12)', () => {
  it('treats only non-owner HTTP requests as public', () => {
    expect(isPublicApiRequest(req('REST'))).toBe(true)
    expect(isPublicApiRequest(req('GraphQL'))).toBe(true)
    expect(isPublicApiRequest(req('REST', owner))).toBe(false)
    expect(isPublicApiRequest(req('local'))).toBe(false)
  })

  it('keeps the read rule for the site and the owner, and refuses everyone else', async () => {
    const rule = serverOnlyRead(() => ({ _status: { equals: 'published' } }))
    expect(await rule({ req: req('local') })).toEqual({ _status: { equals: 'published' } })
    expect(await rule({ req: req('REST', owner) })).toEqual({ _status: { equals: 'published' } })
    expect(await rule({ req: req('REST') })).toBe(false)
    expect(await rule({ req: req('REST'), isReadingStaticFile: true })).toBe(false)
  })

  it('caps the page size of public REST reads only', () => {
    const run = (args: Record<string, unknown>, r: PayloadRequest) =>
      capPublicPageSize({ args, operation: 'read', req: r } as never) as Record<string, unknown>
    expect(run({ limit: 0, pagination: false }, req('REST'))).toMatchObject({
      limit: 10,
      pagination: true,
    })
    expect(run({ limit: 5000 }, req('REST'))).toMatchObject({ limit: 50 })
    expect(run({ limit: 20 }, req('REST'))).toMatchObject({ limit: 20 })
    expect(run({ limit: 0, pagination: false }, req('REST', owner))).toEqual({
      limit: 0,
      pagination: false,
    })
    expect(run({ limit: 0, overrideAccess: true }, req('REST'))).toMatchObject({ limit: 0 })
    expect(run({ limit: 0 }, req('local'))).toEqual({ limit: 0 })
  })
})

describe('/api rate limit', () => {
  it('leaves the catalogue endpoints and photo files to their own rules', () => {
    for (const path of ['/api/catalog', '/api/favourites/', '/api/delivery-cities']) {
      expect(countsTowardsApiLimit(path), path).toBe(false)
    }
    expect(countsTowardsApiLimit('/api/media/file/abc.jpg')).toBe(false)
    for (const path of ['/api/media', '/api/products/1', '/api/users/login', '/api/globals/x']) {
      expect(countsTowardsApiLimit(path), path).toBe(true)
    }
  })

  it('refuses a client over the limit until the window passes', () => {
    const limited = createThrottle(2, 1000)
    expect([limited('a'), limited('a'), limited('a')]).toEqual([false, false, true])
    expect(limited('b')).toBe(false)
  })
})
