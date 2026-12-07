import { describe, expect, it, vi } from 'vitest'

import { AiError, type ProviderSettings } from '@/lib/ai'
import { translateText, translationPrompt } from '@/lib/translate'

const geminiKey = { key: 'gemini-test-key', models: ['model-a', 'model-b'] }
const claudeKey = { key: 'claude-test-key', models: ['haiku', 'sonnet'] }
const onlyGemini = { gemini: geminiKey, claude: null }

type Reply = { status: number; body: unknown }
type FetchMock = typeof fetch & ReturnType<typeof vi.fn>

/** Answers in order, the last one repeating. */
function replies(...list: Reply[]): FetchMock {
  let call = 0
  return vi.fn(async () => {
    const reply = list[Math.min(call++, list.length - 1)]
    return new Response(JSON.stringify(reply.body), { status: reply.status })
  }) as unknown as FetchMock
}

const geminiAnswer = (json: unknown, extraParts: unknown[] = []): Reply => ({
  status: 200,
  body: {
    candidates: [{ content: { parts: [...extraParts, { text: JSON.stringify(json) }] } }],
  },
})

const claudeAnswer = (json: unknown): Reply => ({
  status: 200,
  body: {
    content: [
      { type: 'thinking', thinking: '…' },
      { type: 'text', text: JSON.stringify(json) },
    ],
    stop_reason: 'end_turn',
  },
})

const run = (
  fetchImpl: typeof fetch,
  settings: Partial<Record<'gemini' | 'claude', ProviderSettings | null>> = onlyGemini,
  first: 'gemini' | 'claude' = 'gemini',
) =>
  translateText({
    text: 'Ring',
    from: 'en',
    to: ['ar'],
    options: { first, settings, fetchImpl },
  }).then((answer) => answer.result)

describe('translateText with Gemini', () => {
  it('asks for every target language in one structured answer', async () => {
    const fetchImpl = replies(
      geminiAnswer({ ckb: 'ئەڵقەی زیو', ar: 'خاتم فضة' }, [{ text: 'thinking…', thought: true }]),
    )
    const answer = await translateText({
      text: 'Silver ring',
      from: 'en',
      to: ['ckb', 'ar'],
      options: { settings: onlyGemini, fetchImpl },
    })
    expect(answer).toEqual({
      result: { ckb: 'ئەڵقەی زیو', ar: 'خاتم فضة' },
      provider: 'gemini',
      fellBackFrom: null,
    })
    const [url, init] = fetchImpl.mock.calls[0]
    expect(url).toContain('/models/model-a:generateContent')
    expect(init.headers['x-goog-api-key']).toBe('gemini-test-key')
    const body = JSON.parse(init.body)
    expect(body.contents[0].parts[0].text).toBe('Silver ring')
    expect(body.generationConfig.responseJsonSchema.required).toEqual(['ckb', 'ar'])
    expect(body.systemInstruction.parts[0].text).toContain('Central Kurdish (Sorani)')
  })

  it('never translates into the source language', async () => {
    const fetchImpl = replies(geminiAnswer({ en: 'Silver ring' }))
    const answer = await translateText({
      text: 'خاتم فضة',
      from: 'ar',
      to: ['ar', 'en'],
      options: { settings: onlyGemini, fetchImpl },
    })
    expect(answer.result).toEqual({ en: 'Silver ring' })
    const body = JSON.parse(fetchImpl.mock.calls[0][1].body)
    expect(body.generationConfig.responseJsonSchema.required).toEqual(['en'])
  })

  it('tells the model it is a jewellery shop', () => {
    expect(translationPrompt('en', ['ckb'])).toContain('"ring" is a finger ring')
  })

  it('moves to the next model when one is used up or retired', async () => {
    for (const status of [429, 404]) {
      const fetchImpl = replies({ status, body: { error: {} } }, geminiAnswer({ ar: 'خاتم' }))
      await expect(run(fetchImpl)).resolves.toEqual({ ar: 'خاتم' })
      expect(fetchImpl.mock.calls[1][0]).toContain('/models/model-b:')
    }
  })

  it('asks a busy model once more before moving on', async () => {
    const fetchImpl = replies({ status: 503, body: { error: {} } }, geminiAnswer({ ar: 'خاتم' }))
    await expect(run(fetchImpl)).resolves.toEqual({ ar: 'خاتم' })
    expect(fetchImpl.mock.calls.map((call) => String(call[0]))).toEqual([
      expect.stringContaining('/models/model-a:'),
      expect.stringContaining('/models/model-a:'),
    ])
    const stillBusy = replies(
      { status: 503, body: {} },
      { status: 503, body: {} },
      geminiAnswer({ ar: 'خاتم' }),
    )
    await expect(run(stillBusy)).resolves.toEqual({ ar: 'خاتم' })
    expect(String(stillBusy.mock.calls[2][0])).toContain('/models/model-b:')
  })

  it('tells the AI how to write Sorani, only when Kurdish is asked for', () => {
    expect(translationPrompt('en', ['ckb', 'ar'])).toContain('necklace = ملوانکە')
    expect(translationPrompt('en', ['ckb'])).toContain('not أڵقە')
    expect(translationPrompt('ckb', ['ar', 'en'])).not.toContain('Sorani) rules')
  })

  it('says what each model answered, for the screen and the log', async () => {
    const error = await run(
      replies(
        {
          status: 429,
          body: { error: { status: 'RESOURCE_EXHAUSTED', message: 'Quota exceeded' } },
        },
        geminiAnswer({ nope: 1 }),
      ),
    ).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(AiError)
    expect((error as AiError).detail).toBe(
      'Gemini: model-a: HTTP 429 RESOURCE_EXHAUSTED Quota exceeded; model-b: answer incomplete: {"nope":1} | Claude: not set up',
    )
    expect((error as AiError).detail).not.toContain('test-key')
  })

  it('explains each failure', async () => {
    await expect(
      run(replies(geminiAnswer({})), { gemini: null, claude: null }),
    ).rejects.toMatchObject({ code: 'NOT_CONFIGURED' })
    const badKey = replies({
      status: 400,
      body: { error: { details: [{ reason: 'API_KEY_INVALID' }] } },
    })
    await expect(run(badKey)).rejects.toMatchObject({ code: 'NOT_CONFIGURED' })
    expect(badKey.mock.calls).toHaveLength(1)
    await expect(run(replies({ status: 403, body: {} }))).rejects.toMatchObject({
      code: 'NOT_CONFIGURED',
    })
    await expect(run(replies({ status: 429, body: {} }))).rejects.toMatchObject({ code: 'QUOTA' })
    await expect(run(replies({ status: 500, body: {} }))).rejects.toMatchObject({ code: 'FAILED' })
    await expect(run(replies(geminiAnswer('not an object')))).rejects.toBeInstanceOf(AiError)
    await expect(
      run(
        replies({ status: 200, body: { candidates: [{ content: { parts: [{ text: '{' }] } }] } }),
      ),
    ).rejects.toMatchObject({ code: 'FAILED' })
    const offline = vi.fn(async () => {
      throw new Error('offline')
    }) as unknown as typeof fetch
    await expect(run(offline)).rejects.toMatchObject({ code: 'FAILED' })
  })
})

describe('translateText with Claude, and falling back between the two', () => {
  it('asks Claude for strict JSON and reads the text block', async () => {
    const fetchImpl = replies(claudeAnswer({ ar: 'خاتم' }))
    const answer = await translateText({
      text: 'Ring',
      from: 'en',
      to: ['ar'],
      options: { first: 'claude', settings: { gemini: null, claude: claudeKey }, fetchImpl },
    })
    expect(answer).toEqual({ result: { ar: 'خاتم' }, provider: 'claude', fellBackFrom: null })
    const [url, init] = fetchImpl.mock.calls[0]
    expect(url).toBe('https://api.anthropic.com/v1/messages')
    expect(init.headers['x-api-key']).toBe('claude-test-key')
    expect(init.headers['anthropic-version']).toBe('2023-06-01')
    const body = JSON.parse(init.body)
    expect(body.model).toBe('haiku')
    expect(body.system).toContain('jewellery shop')
    expect(body.messages[0].content).toEqual([{ type: 'text', text: 'Ring' }])
    expect(body.output_config.format.type).toBe('json_schema')
    expect(body.output_config.format.schema.additionalProperties).toBe(false)
  })

  it('uses Claude when Gemini (tapped) fails, and says so', async () => {
    const fetchImpl = replies(
      { status: 429, body: { error: {} } },
      { status: 429, body: { error: {} } },
      claudeAnswer({ ar: 'خاتم' }),
    )
    const answer = await translateText({
      text: 'Ring',
      from: 'en',
      to: ['ar'],
      options: { first: 'gemini', settings: { gemini: geminiKey, claude: claudeKey }, fetchImpl },
    })
    expect(answer).toEqual({ result: { ar: 'خاتم' }, provider: 'claude', fellBackFrom: 'gemini' })
    expect(fetchImpl.mock.calls.map((call) => String(call[0]))).toEqual([
      expect.stringContaining('/models/model-a:'),
      expect.stringContaining('/models/model-b:'),
      'https://api.anthropic.com/v1/messages',
    ])
  })

  it('uses Gemini when Claude (tapped) has no credit, without trying another Claude model', async () => {
    const fetchImpl = replies(
      {
        status: 400,
        body: {
          type: 'error',
          error: {
            type: 'invalid_request_error',
            message: 'Your credit balance is too low to access the Anthropic API.',
          },
        },
      },
      geminiAnswer({ ar: 'خاتم' }),
    )
    const answer = await translateText({
      text: 'Ring',
      from: 'en',
      to: ['ar'],
      options: { first: 'claude', settings: { gemini: geminiKey, claude: claudeKey }, fetchImpl },
    })
    expect(answer.provider).toBe('gemini')
    expect(answer.fellBackFrom).toBe('claude')
    expect(fetchImpl.mock.calls).toHaveLength(2)
  })

  it('goes straight to the other one when the tapped one has no key', async () => {
    const fetchImpl = replies(geminiAnswer({ ar: 'خاتم' }))
    const answer = await translateText({
      text: 'Ring',
      from: 'en',
      to: ['ar'],
      options: { first: 'claude', settings: { gemini: geminiKey, claude: null }, fetchImpl },
    })
    expect(answer).toEqual({ result: { ar: 'خاتم' }, provider: 'gemini', fellBackFrom: 'claude' })
  })

  it("reports the tapped one's reason when both fail", async () => {
    const noCredit = {
      status: 400,
      body: { error: { type: 'invalid_request_error', message: 'credit balance is too low' } },
    }
    const error = await run(
      replies(noCredit, { status: 503, body: {} }),
      { gemini: geminiKey, claude: claudeKey },
      'claude',
    ).catch((e: unknown) => e)
    expect(error).toMatchObject({ code: 'NO_CREDIT' })
    expect((error as AiError).detail).toContain('Claude: haiku: HTTP 400')
    expect((error as AiError).detail).toContain('Gemini: model-a: HTTP 503')
    expect((error as AiError).detail).not.toMatch(/test-key/)
  })

  it('a wrong Claude key does not hide a working Gemini', async () => {
    const fetchImpl = replies(
      {
        status: 401,
        body: { error: { type: 'authentication_error', message: 'invalid x-api-key' } },
      },
      geminiAnswer({ ar: 'خاتم' }),
    )
    await expect(
      run(fetchImpl, { gemini: geminiKey, claude: claudeKey }, 'claude'),
    ).resolves.toEqual({
      ar: 'خاتم',
    })
  })
})
