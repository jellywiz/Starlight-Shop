import { describe, expect, it, vi } from 'vitest'

import { strictSchema } from '@/lib/ai/claude'
import { suggestFromPhotos, suggestionPrompt } from '@/lib/suggest'

const geminiKey = { key: 'gemini-test-key', models: ['model-a', 'model-b'] }
const claudeKey = { key: 'claude-test-key', models: ['haiku', 'sonnet'] }
const onlyGemini = { gemini: geminiKey, claude: null }
type FetchMock = typeof fetch & ReturnType<typeof vi.fn>

function gemini(...answers: unknown[]): FetchMock {
  let call = 0
  return vi.fn(async () => {
    const answer = answers[Math.min(call++, answers.length - 1)]
    return new Response(
      JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] } }] }),
      { status: 200 },
    )
  }) as unknown as FetchMock
}

const full = {
  name: { ckb: 'ملوانکەی ئەستێرە', ar: 'قلادة نجمة', en: 'Star necklace' },
  description: {
    ckb: 'ملوانکەیەکی ناسک.',
    ar: 'قلادة رقيقة.',
    en: 'A delicate necklace.',
  },
}
const photo = (n: number, mimeType = 'image/jpeg') => ({ mimeType, data: `cGhvdG8${n}` })

describe('suggestFromPhotos (the product form "Suggest" buttons)', () => {
  it('sends the first two photos to Gemini and returns every language', async () => {
    const fetchImpl = gemini(full)
    const answer = await suggestFromPhotos({
      photos: [photo(1), photo(2), photo(3)],
      hints: { category: 'Necklaces', written: 'Star necklace' },
      options: { settings: onlyGemini, fetchImpl },
    })
    expect(answer).toEqual({ result: full, provider: 'gemini', fellBackFrom: null })
    const body = JSON.parse(fetchImpl.mock.calls[0][1].body)
    const parts = body.contents[0].parts
    expect(parts.filter((p: { inlineData?: unknown }) => p.inlineData)).toEqual([
      { inlineData: photo(1) },
      { inlineData: photo(2) },
    ])
    expect(body.generationConfig.responseJsonSchema.required).toEqual(['name', 'description'])
    const prompt = body.systemInstruction.parts[0].text
    expect(prompt).toContain('category: Necklaces')
    expect(prompt).toContain(
      "owner's own notes or name (use them; they win over what you see): Star necklace",
    )
  })

  it('sends the photos to Claude as image blocks', async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(full) }] }), {
          status: 200,
        }),
    ) as unknown as FetchMock
    const answer = await suggestFromPhotos({
      photos: [photo(1), photo(2, 'image/webp')],
      options: { first: 'claude', settings: { gemini: null, claude: claudeKey }, fetchImpl },
    })
    expect(answer.provider).toBe('claude')
    const body = JSON.parse(fetchImpl.mock.calls[0][1].body)
    expect(body.messages[0].content.slice(0, 2)).toEqual([
      { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'cGhvdG81' } },
      { type: 'image', source: { type: 'base64', media_type: 'image/webp', data: 'cGhvdG82' } },
    ])
    expect(body.max_tokens).toBe(4096)
  })

  it('makes every object in the schema strict for Claude', () => {
    expect(
      strictSchema({
        type: 'object',
        properties: { name: { type: 'object', properties: { en: { type: 'string' } } } },
      }),
    ).toEqual({
      type: 'object',
      additionalProperties: false,
      properties: {
        name: {
          type: 'object',
          additionalProperties: false,
          properties: { en: { type: 'string' } },
        },
      },
    })
  })

  it('never claims metal, gemstones, weight or price', () => {
    const prompt = suggestionPrompt({})
    expect(prompt).toContain('Never claim the metal or its purity')
    expect(prompt).toContain('"gold-tone"')
    expect(prompt).not.toContain('category:')
    expect(prompt).toContain('ring = ئەنگوستیلە')
  })

  it('asks the next model when an answer misses a language', async () => {
    const partial = { ...full, description: { ...full.description, ckb: '' } }
    const fetchImpl = gemini(partial, full)
    const answer = await suggestFromPhotos({
      photos: [photo(1)],
      options: { settings: onlyGemini, fetchImpl },
    })
    expect(answer.result).toEqual(full)
    expect(fetchImpl.mock.calls[1][0]).toContain('/models/model-b:')
  })

  it('cuts an over-long name to the field limit', async () => {
    const long = { ...full, name: { ...full.name, en: 'x'.repeat(400) } }
    const answer = await suggestFromPhotos({
      photos: [photo(1)],
      options: { settings: onlyGemini, fetchImpl: gemini(long) },
    })
    expect(answer.result.name.en).toHaveLength(160)
  })

  it('reports a missing key when neither is set up', async () => {
    await expect(
      suggestFromPhotos({
        photos: [photo(1)],
        options: { settings: { gemini: null, claude: null }, fetchImpl: gemini(full) },
      }),
    ).rejects.toMatchObject({ code: 'NOT_CONFIGURED' })
  })
})
