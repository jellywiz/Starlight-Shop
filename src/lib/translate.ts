import type { Locale } from '@/i18n/config'

/**
 * Machine translation for the admin's Translate button (docs/decisions.md "Translate
 * button"). Microsoft Translator's free tier (F0): 2 million characters a month, Central
 * Kurdish included, and it stops at the limit instead of charging. Server only: the key
 * never reaches the browser.
 */

/** Microsoft's codes: Central (Sorani) Kurdish is `ku`; `kmr` would be Kurmanji. */
const PROVIDER_CODE: Record<Locale, string> = { ckb: 'ku', ar: 'ar', en: 'en' }

const ENDPOINT = 'https://api.cognitive.microsofttranslator.com/translate'
/** One field at a time; the longest field (a description) is 5000 characters. */
export const MAX_TRANSLATE_CHARS = 5000
const TIMEOUT_MS = 15_000

export type TranslatorSettings = { key: string; region?: string }

/** TRANSLATOR_KEY (and TRANSLATOR_REGION for a regional resource); null when not set up. */
export function translatorSettings(): TranslatorSettings | null {
  const key = process.env.TRANSLATOR_KEY?.trim()
  if (!key) {
    return null
  }
  const region = process.env.TRANSLATOR_REGION?.trim()
  return region ? { key, region } : { key }
}

export type TranslateErrorCode = 'NOT_CONFIGURED' | 'QUOTA' | 'FAILED'

export class TranslateError extends Error {
  constructor(readonly code: TranslateErrorCode) {
    super(`translation ${code}`)
    this.name = 'TranslateError'
  }
}

type ProviderResponse = { translations?: { text?: unknown; to?: unknown }[] }[]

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
  const params = new URLSearchParams({
    'api-version': '3.0',
    from: PROVIDER_CODE[args.from],
    textType: 'plain',
  })
  for (const locale of targets) {
    params.append('to', PROVIDER_CODE[locale])
  }
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Ocp-Apim-Subscription-Key': settings.key,
  }
  if (settings.region) {
    headers['Ocp-Apim-Subscription-Region'] = settings.region
  }

  let response: Response
  try {
    response = await (args.fetchImpl ?? fetch)(`${ENDPOINT}?${params}`, {
      method: 'POST',
      headers,
      body: JSON.stringify([{ Text: args.text }]),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    throw new TranslateError('FAILED')
  }
  if (response.status === 403 || response.status === 429) {
    // 403 with the free tier means the monthly characters are used up.
    throw new TranslateError('QUOTA')
  }
  if (response.status === 401) {
    throw new TranslateError('NOT_CONFIGURED')
  }
  if (!response.ok) {
    throw new TranslateError('FAILED')
  }
  const body = (await response.json().catch(() => null)) as ProviderResponse | null
  const translations = Array.isArray(body) ? body[0]?.translations : undefined
  if (!Array.isArray(translations)) {
    throw new TranslateError('FAILED')
  }
  const result: Partial<Record<Locale, string>> = {}
  for (const locale of targets) {
    const match = translations.find((t) => t.to === PROVIDER_CODE[locale])
    if (typeof match?.text === 'string' && match.text.trim()) {
      result[locale] = match.text.trim()
    }
  }
  if (Object.keys(result).length === 0) {
    throw new TranslateError('FAILED')
  }
  return result
}
