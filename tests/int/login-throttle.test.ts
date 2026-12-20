import type { PayloadRequest } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { RESET_EMAILS_PER_HOUR } from '@/collections/Users'
import {
  LOGIN_WINDOW_MS,
  MAX_LOGIN_ATTEMPTS_PER_NETWORK,
  limitKey,
  networkKey,
  registerLoginAttempt,
  takeAllowance,
} from '@/lib/login-throttle'

import { createOwner, expectFailure, resetDatabase, testPayload } from './helpers'

const EMAIL = 'owner@example.com'
const PASSWORD = 'Owner-password-1'

function fromNetwork(ip: string) {
  return { headers: new Headers({ 'x-nf-client-connection-ip': ip }) }
}

async function login(ip: string, password: string) {
  const payload = await testPayload()
  return payload.login({
    collection: 'users',
    data: { email: EMAIL, password },
    req: fromNetwork(ip),
  })
}

describe('sign-in throttle per network (P1-1)', () => {
  beforeAll(async () => {
    const payload = await testPayload()
    await resetDatabase(payload)
    await createOwner(payload, EMAIL, PASSWORD)
  })

  it('blocks a network after too many attempts, without locking the owner out elsewhere', async () => {
    const attacker = '203.0.113.66'
    for (let i = 0; i < MAX_LOGIN_ATTEMPTS_PER_NETWORK; i += 1) {
      const message = await expectFailure(() => login(attacker, 'wrong-password-123'))
      expect(message).not.toMatch(/too many sign-in attempts/i)
    }
    // The attacker's network is now blocked, even with the right password …
    expect(await expectFailure(() => login(attacker, PASSWORD))).toMatch(
      /too many sign-in attempts from this network/i,
    )
    // … but the account is not locked: the owner signs in from her own network.
    const result = await login('198.51.100.20', PASSWORD)
    expect(result.user?.email).toBe(EMAIL)
  })

  it('a successful sign-in clears the count for that network', async () => {
    const owner = '198.51.100.30'
    for (let i = 0; i < MAX_LOGIN_ATTEMPTS_PER_NETWORK - 1; i += 1) {
      await expectFailure(() => login(owner, 'typo-password-123'))
    }
    expect((await login(owner, PASSWORD)).user?.email).toBe(EMAIL)
    // Count restarted: more mistakes are allowed again before any block.
    for (let i = 0; i < MAX_LOGIN_ATTEMPTS_PER_NETWORK - 1; i += 1) {
      const message = await expectFailure(() => login(owner, 'typo-password-123'))
      expect(message).not.toMatch(/too many sign-in attempts/i)
    }
    expect((await login(owner, PASSWORD)).user?.email).toBe(EMAIL)
  })

  it('keeps the throttle table closed to API callers', async () => {
    const payload = await testPayload()
    await expect(
      payload.find({ collection: 'login-throttle', overrideAccess: false }),
    ).rejects.toThrow()
  })

  it('other limits share the table: allowances, windows and pruning that keeps them', async () => {
    const payload = await testPayload()
    const opts = { max: 3, windowMs: 60 * 60 * 1000 }
    expect(await takeAllowance(payload, 'test-limit', 'a', { ...opts, amount: 2 })).toBe(2)
    expect(await takeAllowance(payload, 'test-limit', 'a', { ...opts, amount: 5 })).toBe(1)
    expect(await takeAllowance(payload, 'test-limit', 'a', opts)).toBe(0)
    expect(await takeAllowance(payload, 'test-limit', 'b', opts)).toBe(1)
    // A new sign-in row prunes old sign-in rows, but not this hour-long limit.
    await expectFailure(() => login('192.0.2.200', 'wrong-password-123'))
    expect(await takeAllowance(payload, 'test-limit', 'a', opts)).toBe(0)
  })

  it('simultaneous sign-in attempts cannot pass the limit', async () => {
    const payload = await testPayload()
    const req = {
      payload,
      headers: fromNetwork('203.0.113.77').headers,
    } as unknown as PayloadRequest
    // The first round starts with no row for this network, the second with a full one.
    for (const expected of [MAX_LOGIN_ATTEMPTS_PER_NETWORK, 0]) {
      const waits = await Promise.all(Array.from({ length: 30 }, () => registerLoginAttempt(req)))
      expect(waits.filter((wait) => wait === null)).toHaveLength(expected)
      for (const wait of waits.filter((value) => value !== null)) {
        expect(wait).toBeGreaterThan(0)
        expect(wait).toBeLessThanOrEqual(LOGIN_WINDOW_MS)
      }
    }
  })

  it('simultaneous uses of an allowance never add up to more than the maximum', async () => {
    const payload = await testPayload()
    const opts = { max: 10, windowMs: 60 * 60 * 1000, amount: 3 }
    for (const expected of [10, 0]) {
      const granted = await Promise.all(
        Array.from({ length: 20 }, () => takeAllowance(payload, 'race', 'same', opts)),
      )
      expect(granted.reduce((sum, value) => sum + value, 0)).toBe(expected)
    }
  })

  it('simultaneous uses after an expired window share one new window', async () => {
    const payload = await testPayload()
    const opts = { max: 3, windowMs: 60 * 60 * 1000 }
    await payload.create({
      collection: 'login-throttle',
      data: {
        key: limitKey('race', 'expired', payload.secret),
        attempts: 3,
        windowStart: new Date(Date.now() - opts.windowMs - 1000).toISOString(),
      },
      overrideAccess: true,
    })
    const granted = await Promise.all(
      Array.from({ length: 20 }, () => takeAllowance(payload, 'race', 'expired', opts)),
    )
    expect(granted.reduce((sum, value) => sum + value, 0)).toBe(3)
  })

  it('tells a blocked network the time left, and lets it in again once the window ends', async () => {
    const payload = await testPayload()
    const ip = '203.0.113.88'
    const req = { payload, headers: fromNetwork(ip).headers } as unknown as PayloadRequest
    const row = await payload.create({
      collection: 'login-throttle',
      data: {
        key: networkKey(ip, payload.secret),
        attempts: MAX_LOGIN_ATTEMPTS_PER_NETWORK,
        windowStart: new Date(Date.now() - 5 * 60_000).toISOString(),
      },
      overrideAccess: true,
    })
    const wait = await registerLoginAttempt(req)
    expect(wait).toBeLessThanOrEqual(LOGIN_WINDOW_MS - 5 * 60_000)
    expect(wait).toBeGreaterThan(LOGIN_WINDOW_MS - 6 * 60_000)

    await payload.update({
      collection: 'login-throttle',
      id: row.id,
      data: { windowStart: new Date(Date.now() - LOGIN_WINDOW_MS - 1000).toISOString() },
      overrideAccess: true,
    })
    expect(await registerLoginAttempt(req)).toBeNull()
    const renewed = await payload.findByID({
      collection: 'login-throttle',
      id: row.id,
      overrideAccess: true,
    })
    expect(renewed.attempts).toBe(1)
  })

  it('taking nothing records nothing', async () => {
    const payload = await testPayload()
    const opts = { max: 3, windowMs: 60_000, amount: 0 }
    expect(await takeAllowance(payload, 'race', 'nothing', opts)).toBe(0)
    const rows = await payload.count({
      collection: 'login-throttle',
      where: { key: { equals: limitKey('race', 'nothing', payload.secret) } },
      overrideAccess: true,
    })
    expect(rows.totalDocs).toBe(0)
  })

  it('reset emails to one address are limited whichever network asks', async () => {
    const payload = await testPayload()
    const saved = { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    process.env.SMTP_USER = 'shop@example.com'
    process.env.SMTP_PASS = 'app-password'
    try {
      const ask = (ip: string) =>
        payload.forgotPassword({
          collection: 'users',
          data: { email: EMAIL },
          disableEmail: true,
          req: fromNetwork(ip),
        })
      for (let i = 0; i < RESET_EMAILS_PER_HOUR; i += 1) {
        await ask(`192.0.2.${10 + i}`)
      }
      expect(await expectFailure(() => ask('192.0.2.99'))).toMatch(/too many/i)
      // Another address is unaffected.
      await payload.forgotPassword({
        collection: 'users',
        data: { email: 'someone-else@example.com' },
        disableEmail: true,
        req: fromNetwork('192.0.2.98'),
      })
    } finally {
      for (const [name, value] of [
        ['SMTP_USER', saved.user],
        ['SMTP_PASS', saved.pass],
      ] as const) {
        if (value === undefined) delete process.env[name]
        else process.env[name] = value
      }
    }
  })
})
