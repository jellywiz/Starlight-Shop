/**
 * The Gemini API (free tier, Google AI Studio key) behind the admin's Translate and
 * Suggest buttons (docs/decisions.md "Translate button", "Suggest from the photos").
 * Server only: the key never reaches the browser.
 */

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models'
/**
 * Tried in order: when one model's free daily allowance is used up (or Google retires it)
 * the next one answers. The "latest" aliases follow Google's current Flash models, so a
 * retired model name never breaks the buttons. GEMINI_MODEL, when set, is tried first.
 * Both read photos as well as text.
 */
const DEFAULT_MODELS = ['gemini-flash-latest', 'gemini-flash-lite-latest']
const TIMEOUT_MS = 25_000

export type GeminiSettings = { key: string; models: string[] }

/** GEMINI_API_KEY (and optional GEMINI_MODEL); null when not set up. */
export function geminiSettings(): GeminiSettings | null {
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

export type GeminiErrorCode = 'NOT_CONFIGURED' | 'QUOTA' | 'FAILED'

export class GeminiError extends Error {
  constructor(readonly code: GeminiErrorCode) {
    super(`gemini ${code}`)
    this.name = 'GeminiError'
  }
}

export type GeminiPart = { text: string } | { inlineData: { mimeType: string; data: string } }

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: unknown; thought?: unknown }[] } }[]
  error?: { details?: { reason?: unknown }[] }
}

/**
 * Sends one request (instructions, text and photos) and returns the JSON answer that
 * `accept` turns into a result; `accept` returns null for an unusable answer, which counts
 * as a failure of that model.
 */
export async function geminiJson<T>(args: {
  instructions: string
  parts: GeminiPart[]
  schema: Record<string, unknown>
  accept: (answer: unknown) => T | null
  temperature?: number
  settings?: GeminiSettings | null
  fetchImpl?: typeof fetch
}): Promise<T> {
  const settings = args.settings === undefined ? geminiSettings() : args.settings
  if (!settings) {
    throw new GeminiError('NOT_CONFIGURED')
  }
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: args.instructions }] },
    contents: [{ role: 'user', parts: args.parts }],
    generationConfig: {
      temperature: args.temperature ?? 0.2,
      responseMimeType: 'application/json',
      responseJsonSchema: args.schema,
    },
  })

  // The last problem seen, reported when no model answers.
  let failure: GeminiErrorCode = 'FAILED'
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
        throw new GeminiError('NOT_CONFIGURED')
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
    const result = args.accept(parsed)
    if (result !== null) {
      return result
    }
    failure = 'FAILED'
  }
  throw new GeminiError(failure)
}

/** The trimmed, non-empty string at `key` of a JSON object, cut to `max` characters. */
export function stringAt(value: unknown, key: string, max: number): string | null {
  const found =
    value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)[key]
      : undefined
  if (typeof found !== 'string') {
    return null
  }
  const text = found.trim()
  return text ? text.slice(0, max).trim() : null
}
