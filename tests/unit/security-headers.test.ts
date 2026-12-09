import { describe, expect, it } from 'vitest'

import {
  contentSecurityPolicy,
  originOf,
  requireMediaOrigin,
  securityHeaders,
} from '@/lib/security-headers'

const value = (headers: { key: string; value: string }[], key: string) =>
  headers.find((h) => h.key === key)?.value

describe('security headers', () => {
  it('reduces the media base URL to its origin', () => {
    expect(originOf('https://abc.supabase.co/storage/v1/object/public/media/')).toBe(
      'https://abc.supabase.co',
    )
    expect(originOf('')).toBeNull()
    expect(originOf('not a url')).toBeNull()
  })

  it('allows product photos from storage and nothing else off-site', () => {
    const csp = contentSecurityPolicy({ mediaBaseUrl: 'https://cdn.example.com/media' })
    expect(csp).toContain("img-src 'self' data: blob: https://cdn.example.com;")
    expect(csp).toContain("default-src 'self'")
    expect(csp).toContain("connect-src 'self';")
    expect(csp).toContain("frame-ancestors 'self'")
    expect(csp).toContain("object-src 'none'")
    expect(csp).toContain("base-uri 'self'")
    expect(csp).not.toContain('unsafe-eval')
    expect(csp).not.toContain('upgrade-insecure-requests')
  })

  it('adds eval only in development and the HTTPS upgrade only when deployed', () => {
    expect(contentSecurityPolicy({ dev: true })).toContain("'unsafe-eval'")
    expect(contentSecurityPolicy({ https: true })).toContain('upgrade-insecure-requests')
  })

  it('enforces the full policy on the site and only reports it on the admin', () => {
    const { site, admin } = securityHeaders({
      mediaBaseUrl: 'https://cdn.example.com',
      https: true,
    })
    expect(value(site, 'Strict-Transport-Security')).toBe('max-age=31536000')
    expect(value(site, 'Content-Security-Policy')).toContain('img-src')
    expect(value(site, 'Content-Security-Policy-Report-Only')).toBeUndefined()
    expect(value(admin, 'Content-Security-Policy')).toBe(
      "frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
    )
    expect(value(admin, 'Content-Security-Policy-Report-Only')).toContain('img-src')
  })

  it('sends HSTS only when deployed over HTTPS', () => {
    expect(value(securityHeaders().site, 'Strict-Transport-Security')).toBeUndefined()
  })

  it('fails a hosted build without a usable storage address', () => {
    expect(requireMediaOrigin('https://abc.supabase.co/storage/v1')).toBe('https://abc.supabase.co')
    expect(() => requireMediaOrigin(undefined)).toThrow(/MEDIA_PUBLIC_BASE_URL/)
    expect(() => requireMediaOrigin('supabase.co/storage')).toThrow(/MEDIA_PUBLIC_BASE_URL/)
  })
})
