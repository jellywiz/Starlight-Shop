import { type Locale, LOCALES } from '@/i18n/config'
import { type AiOptions, type AiResult, aiJson, stringAt } from '@/lib/ai'
import { MAX_CAPTION_BODY } from '@/lib/caption'
import { LANGUAGE_NAME, SORANI_GUIDE } from '@/lib/translate'

export type CaptionSource = {
  name: Partial<Record<Locale, string>>
  description: Partial<Record<Locale, string>>
}

/** The instructions: short, warm, nothing invented, no price or link (added afterwards). */
export function captionPrompt(languages: readonly Locale[]): string {
  return [
    'You write Instagram post text for Starlight Jewellery, a jewellery shop in the',
    'Kurdistan Region of Iraq. Customers order by sending a message on Instagram.',
    'From the product name and description below, write one short post text for each',
    `language asked for: ${languages
      .map((locale) => `"${locale}" = ${LANGUAGE_NAME[locale]}`)
      .join('; ')}.`,
    "Each one: 2 to 4 short lines, warm and inviting, starting with the piece's name,",
    'with 1 to 3 fitting emojis, and 2 to 4 hashtags in that language on the last line.',
    'Write each language natively, not word for word. Use only facts from the text below:',
    'never add the metal or its purity, real gemstones, weight, size, delivery or',
    'discounts. Do not write any price, link, phone number or "link in bio".',
    ...(languages.includes('ckb') ? [SORANI_GUIDE] : []),
  ].join('\n')
}

export function captionInput(source: CaptionSource): string {
  return LOCALES.map((locale) => {
    const name = source.name[locale]?.trim()
    const description = source.description[locale]?.trim()
    return name || description
      ? `${LANGUAGE_NAME[locale]}:\nName: ${name ?? ''}\nDescription: ${description ?? ''}`
      : ''
  })
    .filter(Boolean)
    .join('\n\n')
}

/** One AI-written block per language; the caller adds the price and link. */
export async function writeCaptions(args: {
  languages: Locale[]
  source: CaptionSource
  options?: AiOptions
}): Promise<AiResult<Partial<Record<Locale, string>>>> {
  const languages = LOCALES.filter((locale) => args.languages.includes(locale))
  return aiJson(
    {
      instructions: captionPrompt(languages),
      parts: [{ text: captionInput(args.source) }],
      schema: {
        type: 'object',
        properties: Object.fromEntries(
          languages.map((locale) => [
            locale,
            { type: 'string', description: `The post text in ${LANGUAGE_NAME[locale]}` },
          ]),
        ),
        required: languages,
      },
      accept: (answer) => {
        const result: Partial<Record<Locale, string>> = {}
        for (const locale of languages) {
          const value = stringAt(answer, locale, MAX_CAPTION_BODY)
          if (!value) {
            return null
          }
          result[locale] = value
        }
        return result
      },
      temperature: 0.8,
      maxTokens: 2000,
    },
    args.options,
  )
}
