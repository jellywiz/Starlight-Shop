import { describe, expect, it, vi } from 'vitest'

import { TranslateError, translateText } from '@/lib/translate'

const settings = { key: 'test-key', region: 'westeurope' }

function provider(status: number, body: unknown) {
  return vi.fn(
    async () => new Response(JSON.stringify(body), { status }),
  ) as unknown as typeof fetch
}

describe('translateText (the admin Translate button)', () => {
  it('asks Microsoft for Central Kurdish as "ku" and maps the answer back', async () => {
    const fetchImpl = provider(200, [
      {
        translations: [
          { text: 'ئەڵقەی زیو', to: 'ku' },
          { text: 'خاتم فضة', to: 'ar' },
        ],
      },
    ])
    const result = await translateText({
      text: 'Silver ring',
      from: 'en',
      to: ['ckb', 'ar'],
      settings,
      fetchImpl,
    })
    expect(result).toEqual({ ckb: 'ئەڵقەی زیو', ar: 'خاتم فضة' })
    const [url, init] = (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(url).toContain('from=en')
    expect(url).toContain('to=ku')
    expect(url).toContain('to=ar')
    expect(init.headers['Ocp-Apim-Subscription-Key']).toBe('test-key')
    expect(init.headers['Ocp-Apim-Subscription-Region']).toBe('westeurope')
    expect(JSON.parse(init.body)).toEqual([{ Text: 'Silver ring' }])
  })

  it('never translates into the source language', async () => {
    const fetchImpl = provider(200, [{ translations: [{ text: 'Silver ring', to: 'en' }] }])
    const result = await translateText({
      text: 'خاتم فضة',
      from: 'ar',
      to: ['ar', 'en'],
      settings,
      fetchImpl,
    })
    expect(result).toEqual({ en: 'Silver ring' })
    expect((fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]).not.toContain(
      'to=ar',
    )
  })

  it('explains each failure', async () => {
    const run = (fetchImpl: typeof fetch, s: typeof settings | null = settings) =>
      translateText({ text: 'Ring', from: 'en', to: ['ar'], settings: s, fetchImpl })
    await expect(run(provider(200, []), null)).rejects.toMatchObject({ code: 'NOT_CONFIGURED' })
    await expect(run(provider(401, {}))).rejects.toMatchObject({ code: 'NOT_CONFIGURED' })
    await expect(run(provider(403, {}))).rejects.toMatchObject({ code: 'QUOTA' })
    await expect(run(provider(429, {}))).rejects.toMatchObject({ code: 'QUOTA' })
    await expect(run(provider(500, {}))).rejects.toMatchObject({ code: 'FAILED' })
    await expect(run(provider(200, { nope: true }))).rejects.toBeInstanceOf(TranslateError)
    const offline = vi.fn(async () => {
      throw new Error('offline')
    }) as unknown as typeof fetch
    await expect(run(offline)).rejects.toMatchObject({ code: 'FAILED' })
  })
})
