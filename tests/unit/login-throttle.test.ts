import { describe, expect, it } from 'vitest'

import { blockedMessage, clientAddress, limitKey, networkKey } from '@/lib/login-throttle'

describe('login throttle per network', () => {
  it('prefers the address Netlify sets over x-forwarded-for', () => {
    const headers = new Headers({
      'x-nf-client-connection-ip': '203.0.113.7',
      'x-forwarded-for': '198.51.100.1, 10.0.0.1',
    })
    expect(clientAddress(headers)).toBe('203.0.113.7')
    expect(clientAddress(new Headers({ 'x-forwarded-for': '198.51.100.1, 10.0.0.1' }))).toBe(
      '198.51.100.1',
    )
    expect(clientAddress(new Headers())).toBe('unknown')
  })

  it('never stores the raw address', () => {
    const key = networkKey('203.0.113.7', 'secret')
    expect(key).toMatch(/^[0-9a-f]{40}$/)
    expect(key).not.toContain('203')
    expect(networkKey('203.0.113.7', 'other-secret')).not.toBe(key)
  })

  it('tells the visitor how long to wait', () => {
    expect(blockedMessage(14 * 60_000 + 1)).toBe(
      'Too many sign-in attempts from this network. Please wait 15 minutes and try again.',
    )
    expect(blockedMessage(10_000)).toMatch(/wait 1 minute and/)
  })
})

describe('other limits sharing the table', () => {
  it('keys carry their scope, never the raw address or email, and never clash with sign-in keys', () => {
    const key = limitKey('reset-email', 'owner@example.com', 'secret')
    expect(key).toMatch(/^reset-email:[0-9a-f]{40}$/)
    expect(key).not.toContain('owner')
    expect(limitKey('enquiry', 'owner@example.com', 'secret')).not.toBe(key)
    // Sign-in keys have no colon, so pruning can tell the kinds apart.
    expect(networkKey('203.0.113.7', 'secret')).not.toContain(':')
  })
})
