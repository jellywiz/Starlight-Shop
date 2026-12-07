import type { Locale } from '@/i18n/config'
import { aiJson, stringAt, type AiOptions, type AiResult } from '@/lib/ai'

/**
 * Machine translation for the admin's Translate buttons (docs/decisions.md "Translate
 * button"), through Gemini or Claude (src/lib/ai).
 */

/** Told to the model, so Kurdish is Sorani in Arabic script. */
export const LANGUAGE_NAME: Record<Locale, string> = {
  ckb: 'Central Kurdish (Sorani), written in the Kurdish Arabic script',
  ar: 'Arabic (Modern Standard Arabic as used in Iraq)',
  en: 'English',
}

/**
 * Sorani spelling and shop words, told to the AI: without them it wrote "necklace" as
 * ملکەچ ("obedient") and used Arabic letters (أڵقە instead of ئەڵقە). Measured on Gemini
 * Flash-Lite, these lines fixed both (docs/decisions.md).
 */
export const SORANI_GUIDE = [
  'Kurdish (Sorani) rules: write in the Kurdish alphabet (ئ ە ێ ۆ ڵ ڕ ڤ گ چ پ ژ), never',
  'with Arabic-only letters or marks (أ إ ة ى ي ك ـً), and start words that begin with a',
  'vowel with ئ (ئەڵقە, ئەنگوستیلە, not أڵقە).',
  'Shop words in Sorani: necklace = ملوانکە; ring = ئەنگوستیلە; bracelet = بازن;',
  'earrings = گوارە; anklet = خڵخاڵ; pendant = هەڵواسراو; chain = زنجیر; set = سێت;',
  'gold-tone = ڕەنگی زێڕ; silver-tone = ڕەنگی زیو; stones = بەرد; pearl = مرواری;',
  'heart = دڵ; star = ئەستێرە; moon = مانگ; gift = دیاری.',
].join('\n')

/** One field at a time; the longest field (a description) is 5000 characters. */
export const MAX_TRANSLATE_CHARS = 5000

/** The instructions: a jewellery shop, so "ring" is a finger ring. */
export function translationPrompt(from: Locale, to: Locale[]): string {
  return [
    'You translate product and shop text for Starlight Jewellery, a jewellery shop in the',
    'Kurdistan Region of Iraq that sells necklaces, rings, bracelets, earrings and similar',
    'pieces. Words keep their jewellery meaning ("ring" is a finger ring, "set" is a',
    'jewellery set).',
    `The text is in ${LANGUAGE_NAME[from]}. Translate it into: ${to
      .map((locale) => `"${locale}" = ${LANGUAGE_NAME[locale]}`)
      .join('; ')}.`,
    'Write natural, short shop wording a local customer would use, not word-for-word.',
    'Keep numbers, sizes, units (cm, g), the karat or silver grade (e.g. 925, 21K) and',
    'brand names as written. Keep line breaks. If the text is a single word or a short',
    'name, answer with a short name too. Never add explanations, quotes or notes.',
    ...(to.includes('ckb') ? [SORANI_GUIDE] : []),
  ].join('\n')
}

/** Translates one text from `from` into each of `to`. */
export async function translateText(args: {
  text: string
  from: Locale
  to: Locale[]
  options?: AiOptions
}): Promise<AiResult<Partial<Record<Locale, string>>>> {
  const targets = args.to.filter((locale) => locale !== args.from)
  if (targets.length === 0 || !args.text.trim()) {
    return { result: {}, provider: args.options?.first ?? 'gemini', fellBackFrom: null }
  }
  return aiJson(
    {
      instructions: translationPrompt(args.from, targets),
      parts: [{ text: args.text }],
      schema: {
        type: 'object',
        properties: Object.fromEntries(
          targets.map((locale) => [
            locale,
            { type: 'string', description: `The text in ${LANGUAGE_NAME[locale]}` },
          ]),
        ),
        required: targets,
      },
      accept: (answer) => {
        const result: Partial<Record<Locale, string>> = {}
        for (const locale of targets) {
          const value = stringAt(answer, locale, MAX_TRANSLATE_CHARS)
          if (value) {
            result[locale] = value
          }
        }
        return Object.keys(result).length > 0 ? result : null
      },
      // Two languages of up to 5000 characters each; Kurdish and Arabic take many tokens.
      maxTokens: 16_000,
    },
    args.options,
  )
}
