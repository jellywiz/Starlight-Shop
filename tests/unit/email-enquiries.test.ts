import { afterEach, describe, expect, it } from 'vitest'

import {
  DEFAULT_FROM_ADDRESS,
  emailSettings,
  passwordResetEnabled,
  resetEmailHtml,
} from '@/lib/email'
import { daysAgo, enquiryDay, enquiryKey, totalsByProduct } from '@/lib/enquiries'

describe('Most asked about (enquiry counts)', () => {
  it('counts by the day in Iraq (UTC+3)', () => {
    // 22:30 UTC on 6 December is 01:30 on 7 December in Erbil.
    expect(enquiryDay(new Date('2026-12-06T22:30:00Z'))).toBe('2026-12-07')
    expect(enquiryDay(new Date('2026-12-06T20:59:00Z'))).toBe('2026-12-06')
    expect(daysAgo(29, new Date('2026-12-07T09:00:00Z'))).toBe('2026-11-08')
    expect(enquiryKey(12, '2026-12-07')).toBe('12:2026-12-07')
  })

  it('adds up the days per piece, most asked first, skipping deleted pieces', () => {
    expect(
      totalsByProduct([
        { product: 1, count: 2 },
        { product: { id: 2 }, count: 5 },
        { product: 1, count: 4 },
        { product: null, count: 9 },
        { product: 3, count: 6 },
      ]),
      // Equal counts: the newer piece first.
    ).toEqual([
      { id: '3', count: 6 },
      { id: '1', count: 6 },
      { id: '2', count: 5 },
    ])
  })
})

describe('Forgot password email', () => {
  const saved = { key: process.env.RESEND_API_KEY, from: process.env.EMAIL_FROM }
  afterEach(() => {
    process.env.RESEND_API_KEY = saved.key
    process.env.EMAIL_FROM = saved.from
  })

  it('is switched on only by the Resend key; the sender defaults to Resend’s test address', () => {
    process.env.RESEND_API_KEY = ''
    expect(emailSettings()).toBeNull()
    expect(passwordResetEnabled()).toBe(false)
    process.env.RESEND_API_KEY = 're_test'
    process.env.EMAIL_FROM = ''
    expect(emailSettings()).toEqual({
      apiKey: 're_test',
      fromAddress: DEFAULT_FROM_ADDRESS,
      fromName: 'Starlight Jewellery',
    })
    process.env.EMAIL_FROM = 'shop@example.com'
    expect(emailSettings()?.fromAddress).toBe('shop@example.com')
    expect(passwordResetEnabled()).toBe(true)
  })

  it('has the link in Kurdish, Arabic and English, safely written', () => {
    const html = resetEmailHtml('https://shop.example/admin/reset/abc"<x>')
    expect(html.match(/admin\/reset\/abc&#34;&#60;x&#62;/g)).toHaveLength(4)
    expect(html).not.toContain('abc"<x>')
    expect(html).toContain('وشەی نهێنی نوێ دابنێ')
    expect(html).toContain('تعيين كلمة مرور جديدة')
    expect(html).toContain('Set a new password')
  })
})
