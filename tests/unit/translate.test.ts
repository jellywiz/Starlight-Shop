import { describe, expect, it, vi } from 'vitest'

import { TranslateError, translateText, translationPrompt } from '@/lib/translate'

const settings = { key: 'test-key', models: ['model-a', 'model-b'] }

type Reply = { status: number; body: unknown }
type FetchMock = typeof fetch & ReturnType<typeof vi.fn>

function gemini(...replies: Reply[]): FetchMock {
  let call = 0
  return vi.fn(async () => {
    const reply = replies[Math.min(call++, replies.length - 1)]
    return new Response(JSON.stringify(reply.body), { status: reply.status })
  }) as unknown as FetchMock
}

const answer = (json: unknown, extraParts: unknown[] = []): Reply => ({
  status: 200,
  body: {
    candidates: [{ content: { parts: [...extraParts, { text: JSON.stringify(json) }] } }],
  },
})

const run = (fetchImpl: typeof fetch, s: typeof settings | null = settings) =>
  translateText({ text: 'Ring', from: 'en', to: ['ar'], settings: s, fetchImpl })

describe('translateText (the admin Translate button, Gemini)', () => {
  it('asks for every target language in one structured answer', async () => {
    const fetchImpl = gemini(
      answer({ ckb: 'ئەڵقەی زیو', ar: 'خاتم فضة' }, [{ text: 'thinking…', thought: true }]),
    )
    const result = await translateText({
      text: 'Silver ring',
      from: 'en',
      to: ['ckb', 'ar'],
      settings,
      fetchImpl,
    })
    expect(result).toEqual({ ckb: 'ئەڵقەی زیو', ar: 'خاتم فضة' })
    const [url, init] = fetchImpl.mock.calls[0]
    expect(url).toContain('/models/model-a:generateContent')
    expect(init.headers['x-goog-api-key']).toBe('test-key')
    const body = JSON.parse(init.body)
    expect(body.contents[0].parts[0].text).toBe('Silver ring')
    expect(body.generationConfig.responseJsonSchema.required).toEqual(['ckb', 'ar'])
    expect(body.systemInstruction.parts[0].text).toContain('Central Kurdish (Sorani)')
  })

  it('never translates into the source language', async () => {
    const fetchImpl = gemini(answer({ en: 'Silver ring' }))
    const result = await translateText({
      text: 'خاتم فضة',
      from: 'ar',
      to: ['ar', 'en'],
      settings,
      fetchImpl,
    })
    expect(result).toEqual({ en: 'Silver ring' })
    const body = JSON.parse(fetchImpl.mock.calls[0][1].body)
    expect(body.generationConfig.responseJsonSchema.required).toEqual(['en'])
  })

  it('tells the model it is a jewellery shop', () => {
    expect(translationPrompt('en', ['ckb'])).toContain('"ring" is a finger ring')
  })

  it('moves to the next model when one is used up, retired or busy', async () => {
    for (const status of [429, 404, 503]) {
      const fetchImpl = gemini({ status, body: { error: {} } }, answer({ ar: 'خاتم' }))
      await expect(run(fetchImpl)).resolves.toEqual({ ar: 'خاتم' })
      expect(fetchImpl.mock.calls[1][0]).toContain('/models/model-b:')
    }
  })

  it('says what each model answered, for the screen and the log', async () => {
    const error = await run(
      gemini(
        {
          status: 429,
          body: { error: { status: 'RESOURCE_EXHAUSTED', message: 'Quota exceeded' } },
        },
        answer({ nope: 1 }),
      ),
    ).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(TranslateError)
    expect((error as TranslateError).detail).toBe(
      'model-a: HTTP 429 RESOURCE_EXHAUSTED Quota exceeded | model-b: answer incomplete: {"nope":1}',
    )
    expect((error as TranslateError).detail).not.toContain('test-key')
  })

  it('explains each failure', async () => {
    await expect(run(gemini(answer({})), null)).rejects.toMatchObject({ code: 'NOT_CONFIGURED' })
    const badKey = gemini({
      status: 400,
      body: { error: { details: [{ reason: 'API_KEY_INVALID' }] } },
    })
    await expect(run(badKey)).rejects.toMatchObject({ code: 'NOT_CONFIGURED' })
    expect(badKey.mock.calls).toHaveLength(1)
    await expect(run(gemini({ status: 403, body: {} }))).rejects.toMatchObject({
      code: 'NOT_CONFIGURED',
    })
    await expect(run(gemini({ status: 429, body: {} }))).rejects.toMatchObject({ code: 'QUOTA' })
    await expect(run(gemini({ status: 500, body: {} }))).rejects.toMatchObject({ code: 'FAILED' })
    await expect(run(gemini(answer('not an object')))).rejects.toBeInstanceOf(TranslateError)
    await expect(
      run(gemini({ status: 200, body: { candidates: [{ content: { parts: [{ text: '{' }] } }] } })),
    ).rejects.toMatchObject({ code: 'FAILED' })
    const offline = vi.fn(async () => {
      throw new Error('offline')
    }) as unknown as typeof fetch
    await expect(run(offline)).rejects.toMatchObject({ code: 'FAILED' })
  })
})
