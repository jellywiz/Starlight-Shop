import type { Locale } from '@/i18n/config'

/**
 * Machine translation for the admin's Translate button (docs/decisions.md "Translate
 * button"). Google Gemini through the free tier of the Gemini API (Google AI Studio key,
 * no card, no billing). Server only: the key never reaches the browser.
 */

/** Told to the model, so Kurdish is Sorani in Arabic script. */
const LANGUAGE_NAME: Record<Locale, string> = {
  ckb: 'Central Kurdish (Sorani), written in the Kurdish Arabic script',
  ar: 'Arabic (Modern Standard Arabic as used in Iraq)',
  en: 'English',
}

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models'
/**
 * Tried in order: when one model's free daily allowance is used up (or Google retires it)
 * the next one answers. The "latest" aliases follow Google's current Flash models, so a
 * retired model name never breaks the button. GEMINI_MODEL, when set, is tried first.
 */
const DEFAULT_MODELS = ['gemini-flash-latest', 'gemini-flash-lite-latest']
/** One field at a time; the longest field (a description) is 5000 characters. */
export const MAX_TRANSLATE_CHARS = 5000
const TIMEOUT_MS = 25_000

export type TranslatorSettings = { key: string; models: string[] }

/** GEMINI_API_KEY (and optional GEMINI_MODEL); null when not set up. */
export function translatorSettings(): TranslatorSettings | null {
  const key = process.env.GEMINI_API_KEY?.trim()
  if (!key) {
    return null
  }
  const preferred = process.env.GEMINI_MODEL?.trim()
  const models = preferred
    ? [preferred, ...DEFAULT_MODELS.filter((m) => m !== preferred)]
    : DEFAULT_MODELS
  return { key, models }
}

export type TranslateErrorCode = 'NOT_CONFIGURED' | 'QUOTA' | 'FAILED'

export class TranslateError extends Error {
  constructor(readonly code: TranslateErrorCode) {
    super(`translation ${code}`)
    this.name = 'TranslateError'
  }
}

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

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: unknown; thought?: unknown }[] } }[]
  error?: { details?: { reason?: unknown }[] }
}

/** Translates one text from `from` into each of `to`. */
export async function translateText(args: {
  text: string
  from: Locale
  to: Locale[]
  settings?: TranslatorSettings | null
  fetchImpl?: typeof fetch
}): Promise<Partial<Record<Locale, string>>> {
  const settings = args.settings === undefined ? translatorSettings() : args.settings
  if (!settings) {
    throw new TranslateError('NOT_CONFIGURED')
  }
  const targets = args.to.filter((locale) => locale !== args.from)
  if (targets.length === 0 || !args.text.trim()) {
    return {}
  }
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: translationPrompt(args.from, targets) }] },
    contents: [{ role: 'user', parts: [{ text: args.text }] }],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseJsonSchema: {
        type: 'object',
        properties: Object.fromEntries(
          targets.map((locale) => [
            locale,
            { type: 'string', description: `The text in ${LANGUAGE_NAME[locale]}` },
          ]),
        ),
        required: targets,
      },
    },
  })

  // The last problem seen, reported when no model answers.
  let failure: TranslateErrorCode = 'FAILED'
  for (const model of settings.models) {
    let response: Response
    try {
      response = await (args.fetchImpl ?? fetch)(
        `${ENDPOINT}/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': settings.key },
          body,
          signal: AbortSignal.timeout(TIMEOUT_MS),
        },
      )
    } catch {
      failure = 'FAILED'
      continue
    }
    const payload = (await response.json().catch(() => null)) as GeminiResponse | null
    if (!response.ok) {
      const reasons = (payload?.error?.details ?? []).map((detail) => detail?.reason)
      if (
        response.status === 401 ||
        response.status === 403 ||
        reasons.includes('API_KEY_INVALID')
      ) {
        // A wrong or disabled key: no other model will do better.
        throw new TranslateError('NOT_CONFIGURED')
      }
      // 429 = this model's free allowance is used up; 404 = model retired; 5xx = busy.
      failure = response.status === 429 ? 'QUOTA' : 'FAILED'
      continue
    }
    const raw = (payload?.candidates?.[0]?.content?.parts ?? [])
      .filter((part) => part.thought !== true && typeof part.text === 'string')
      .map((part) => part.text as string)
      .join('')
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      failure = 'FAILED'
      continue
    }
    const result: Partial<Record<Locale, string>> = {}
    for (const locale of targets) {
      const value =
        parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>)[locale] : null
      if (typeof value === 'string' && value.trim()) {
        result[locale] = value.trim()
      }
    }
    if (Object.keys(result).length > 0) {
      return result
    }
    failure = 'FAILED'
  }
  throw new TranslateError(failure)
}
