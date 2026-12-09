import { describe, expect, it, vi } from 'vitest'

import { ar } from '@/i18n/dictionaries/ar'
import { ckb } from '@/i18n/dictionaries/ckb'
import { en } from '@/i18n/dictionaries/en'
import { captionInput, captionPrompt, writeCaptions } from '@/lib/caption-ai'
import { buildCaption, CAPTION_CURRENCY, templateBody } from '@/lib/caption'
import { planTranslations, type TextValues } from '@/lib/translate-all'

const empty = { ckb: '', ar: '', en: '' }
const values = (overrides: Partial<TextValues>): TextValues => ({
  name: empty,
  description: empty,
  material: empty,
  colour: empty,
  size: empty,
  ...overrides,
})

describe('Translate the whole product', () => {
  it('fills only empty languages, field by field, from the language written most', () => {
    const steps = planTranslations(
      values({
        name: { ckb: 'ملوانکەی مانگ', ar: '', en: 'Moon necklace' },
        description: { ckb: 'وەسف', ar: '', en: '' },
        material: { ckb: '', ar: '', en: '' },
        colour: { ckb: 'زیو', ar: 'فضي', en: 'Silver' },
      }),
    )
    // Kurdish is written in three fields, English in two: Kurdish is the source.
    expect(steps).toEqual([
      { field: 'name', from: 'ckb', to: ['ar'] },
      { field: 'description', from: 'ckb', to: ['ar', 'en'] },
    ])
  })

  it('prefers English when languages are equally complete, and skips full or empty fields', () => {
    const steps = planTranslations(
      values({ name: { ckb: 'ئەنگوستیلە', ar: '', en: 'Ring' }, size: empty }),
    )
    expect(steps).toEqual([{ field: 'name', from: 'en', to: ['ar'] }])
    expect(planTranslations(values({}))).toEqual([])
  })
})

describe('Instagram post text', () => {
  it('uses the site’s own price format in every language', () => {
    expect(CAPTION_CURRENCY).toEqual({
      ckb: ckb.common.currencyFormat,
      ar: ar.common.currencyFormat,
      en: en.common.currencyFormat,
    })
  })

  it('one block per chosen language in Kurdish, Arabic, English order, then the link', () => {
    const caption = buildCaption({
      languages: ['en', 'ckb'],
      bodies: {
        ckb: templateBody('ملوانکەی مانگ', 'جوان'),
        ar: 'should not appear',
        en: templateBody('Moon necklace ', ''),
      },
      priceIqd: 25000,
      link: 'https://example.com/ckb/products/moon',
    })
    expect(caption).toBe(
      'ملوانکەی مانگ\nجوان\n25,000 دینار\n\nMoon necklace\nIQD 25,000\n\nhttps://example.com/ckb/products/moon',
    )
  })

  it('leaves out a missing price and link', () => {
    expect(buildCaption({ languages: ['ar'], bodies: { ar: 'قلادة' } })).toBe('قلادة')
  })

  it('the AI writes the words only: no price or link, nothing invented, Sorani rules', async () => {
    const prompt = captionPrompt(['ckb', 'en'])
    expect(prompt).toContain('Do not write any price, link')
    expect(prompt).toContain('never add the metal')
    expect(prompt).toContain('necklace = ملوانکە')
    expect(captionPrompt(['en'])).not.toContain('Sorani) rules')
    expect(
      captionInput({ name: { en: 'Moon necklace', ckb: '' }, description: { en: 'Pretty.' } }),
    ).toBe('English:\nName: Moon necklace\nDescription: Pretty.')

    const fetchImpl = vi.fn(async () =>
      Response.json({
        candidates: [
          { content: { parts: [{ text: JSON.stringify({ ckb: 'ملوانکە ✨', en: 'Moon ✨' }) }] } },
        ],
      }),
    )
    const answer = await writeCaptions({
      languages: ['en', 'ckb'],
      source: { name: { en: 'Moon necklace' }, description: {} },
      options: {
        settings: { gemini: { key: 'test', models: ['model-a'] }, claude: null },
        fetchImpl: fetchImpl as unknown as typeof fetch,
      },
    })
    expect(answer.result).toEqual({ ckb: 'ملوانکە ✨', en: 'Moon ✨' })
    expect(answer.provider).toBe('gemini')
  })
})
