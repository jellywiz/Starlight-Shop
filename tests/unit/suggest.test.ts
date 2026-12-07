import { describe, expect, it, vi } from 'vitest'

import { suggestFromPhotos, suggestionPrompt } from '@/lib/suggest'

const settings = { key: 'test-key', models: ['model-a', 'model-b'] }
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
const photo = (n: number) => ({ mimeType: 'image/jpeg', data: `cGhvdG8${n}` })

describe('suggestFromPhotos (the product form "Suggest" button)', () => {
  it('sends the first two photos and returns every language', async () => {
    const fetchImpl = gemini(full)
    const result = await suggestFromPhotos({
      photos: [photo(1), photo(2), photo(3)],
      hints: { category: 'Necklaces', written: 'Star necklace' },
      settings,
      fetchImpl,
    })
    expect(result).toEqual(full)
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

  it('never claims metal, gemstones, weight or price', () => {
    const prompt = suggestionPrompt({})
    expect(prompt).toContain('Never claim the metal or its purity')
    expect(prompt).toContain('"gold-tone"')
    expect(prompt).not.toContain('category:')
  })

  it('asks the next model when an answer misses a language', async () => {
    const partial = { ...full, description: { ...full.description, ckb: '' } }
    const fetchImpl = gemini(partial, full)
    await expect(suggestFromPhotos({ photos: [photo(1)], settings, fetchImpl })).resolves.toEqual(
      full,
    )
    expect(fetchImpl.mock.calls[1][0]).toContain('/models/model-b:')
  })

  it('cuts an over-long name to the field limit', async () => {
    const long = { ...full, name: { ...full.name, en: 'x'.repeat(400) } }
    const result = await suggestFromPhotos({
      photos: [photo(1)],
      settings,
      fetchImpl: gemini(long),
    })
    expect(result.name.en).toHaveLength(160)
  })

  it('reports a missing key', async () => {
    await expect(
      suggestFromPhotos({ photos: [photo(1)], settings: null, fetchImpl: gemini(full) }),
    ).rejects.toMatchObject({ code: 'NOT_CONFIGURED' })
  })
})
