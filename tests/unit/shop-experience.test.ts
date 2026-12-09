import { describe, expect, it } from 'vitest'

import {
  BEFORE_YOU_MESSAGE,
  type QuestionAndAnswer,
  visibleQuestions,
} from '@/content/before-you-message'
import { isCatalogueUrl, parseCatalogueSpot } from '@/lib/site/catalogue-return'
import { instagramChatUrl } from '@/lib/shop'

describe('instagramChatUrl (Enquire opens the chat)', () => {
  it('turns the confirmed profile into an ig.me chat link', () => {
    expect(instagramChatUrl('https://www.instagram.com/sl_.jewellery/')).toBe(
      'https://ig.me/m/sl_.jewellery',
    )
    expect(instagramChatUrl(' https://instagram.com/Someone.Else ')).toBe(
      'https://ig.me/m/Someone.Else',
    )
  })

  it('keeps anything that is not a profile URL unchanged', () => {
    expect(instagramChatUrl('https://example.com/x')).toBe('https://example.com/x')
    expect(instagramChatUrl('https://www.instagram.com/')).toBe('https://www.instagram.com/')
  })
})

describe('catalogue return spot', () => {
  it('accepts only this language’s catalogue list', () => {
    expect(isCatalogueUrl('/en/products', 'en')).toBe(true)
    expect(isCatalogueUrl('/en/products?category=rings&sort=price-asc&page=2', 'en')).toBe(true)
    expect(isCatalogueUrl('/en/products/sample-moon-necklace', 'en')).toBe(false)
    expect(isCatalogueUrl('/ar/products', 'en')).toBe(false)
    expect(isCatalogueUrl('//evil.example/en/products', 'en')).toBe(false)
    expect(isCatalogueUrl('https://evil.example/en/products', 'en')).toBe(false)
  })

  it('reads a saved spot defensively', () => {
    expect(parseCatalogueSpot('{"url":"/ckb/products?sort=price-asc","y":812.4}', 'ckb')).toEqual({
      url: '/ckb/products?sort=price-asc',
      y: 812,
    })
    expect(parseCatalogueSpot('{"url":"/ckb/products","y":-5}', 'ckb')).toEqual({
      url: '/ckb/products',
      y: 0,
    })
    expect(parseCatalogueSpot('{"url":"/ckb/about","y":10}', 'ckb')).toBeNull()
    expect(parseCatalogueSpot('not json', 'ckb')).toBeNull()
    expect(parseCatalogueSpot(null, 'ckb')).toBeNull()
  })
})

describe('before you message us', () => {
  const entries: QuestionAndAnswer[] = [
    {
      id: 'a',
      question: { ckb: 'پ', ar: 'س', en: 'Q' },
      answer: { ckb: 'و', ar: 'ج', en: 'A' },
    },
    {
      id: 'b',
      question: { ckb: 'پ2', ar: 'س2', en: 'Q2' },
      answer: { ckb: 'و2', ar: 'ج2', en: 'A2' },
      draft: true,
    },
    {
      id: 'c',
      question: { ckb: 'پ3', ar: 'س3', en: 'Q3' },
      answer: { ckb: 'و3', ar: '', en: 'A3' },
    },
  ]

  it('hides drafts on the live site and shows them in previews', () => {
    expect(visibleQuestions(entries, 'en', { showDrafts: false }).map((e) => e.id)).toEqual([
      'a',
      'c',
    ])
    expect(visibleQuestions(entries, 'en', { showDrafts: true }).map((e) => e.id)).toEqual([
      'a',
      'b',
      'c',
    ])
  })

  it('skips an entry missing the language being shown', () => {
    expect(visibleQuestions(entries, 'ar', { showDrafts: false }).map((e) => e.id)).toEqual(['a'])
  })

  it('has every question in all three languages, and placeholders only as drafts', () => {
    for (const entry of BEFORE_YOU_MESSAGE) {
      for (const locale of ['ckb', 'ar', 'en'] as const) {
        expect(entry.question[locale].trim()).not.toBe('')
        expect(entry.answer[locale].trim()).not.toBe('')
        if (entry.answer[locale].includes('PLACEHOLDER')) {
          expect(entry.draft).toBe(true)
        }
      }
    }
  })
})
