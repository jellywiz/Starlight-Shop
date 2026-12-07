import type { Locale } from '@/i18n/config'
import { geminiJson, stringAt, type GeminiSettings } from '@/lib/gemini'

/**
 * Machine translation for the admin's Translate button (docs/decisions.md "Translate
 * button"), through Gemini (src/lib/gemini.ts).
 */

export {
  GeminiError as TranslateError,
  geminiSettings as translatorSettings,
  type GeminiErrorCode as TranslateErrorCode,
  type GeminiSettings as TranslatorSettings,
} from '@/lib/gemini'

/** Told to the model, so Kurdish is Sorani in Arabic script. */
export const LANGUAGE_NAME: Record<Locale, string> = {
  ckb: 'Central Kurdish (Sorani), written in the Kurdish Arabic script',
  ar: 'Arabic (Modern Standard Arabic as used in Iraq)',
  en: 'English',
}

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
  ].join('\n')
}

/** Translates one text from `from` into each of `to`. */
export async function translateText(args: {
  text: string
  from: Locale
  to: Locale[]
  settings?: GeminiSettings | null
  fetchImpl?: typeof fetch
}): Promise<Partial<Record<Locale, string>>> {
  const targets = args.to.filter((locale) => locale !== args.from)
  if (targets.length === 0 || !args.text.trim()) {
    return {}
  }
  return geminiJson({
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
    settings: args.settings,
    fetchImpl: args.fetchImpl,
  })
}
