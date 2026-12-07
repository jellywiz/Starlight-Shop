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
/** One model's answer; reading photos and writing six texts takes longer than translating. */
const TIMEOUT_MS = 25_000
/** All models together stay inside the host's 60-second request limit. */
const TOTAL_MS = 52_000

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
  /** What each model answered, for the owner's screen and the server log (never the key). */
  readonly detail: string
  constructor(
    readonly code: GeminiErrorCode,
    detail = '',
  ) {
    super(`gemini ${code}${detail ? `: ${detail}` : ''}`)
    this.name = 'GeminiError'
    this.detail = detail
  }
}

export type GeminiPart = { text: string } | { inlineData: { mimeType: string; data: string } }

type GeminiResponse = {
  candidates?: {
    content?: { parts?: { text?: unknown; thought?: unknown }[] }
    finishReason?: unknown
  }[]
  promptFeedback?: { blockReason?: unknown }
  error?: { status?: unknown; message?: unknown; details?: { reason?: unknown }[] }
}

const short = (value: unknown, max = 160) =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''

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
  /** Per model; the whole call also stops before the host's limit. */
  timeoutMs?: number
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

  // The last problem seen, reported when no model answers, and what each model did.
  let failure: GeminiErrorCode = 'FAILED'
  const notes: string[] = []
  const started = Date.now()
  for (const model of settings.models) {
    const left = TOTAL_MS - (Date.now() - started)
    if (left < 5_000) {
      notes.push(`${model}: skipped, no time left`)
      break
    }
    const timeout = Math.min(args.timeoutMs ?? TIMEOUT_MS, left)
    let response: Response
    try {
      response = await (args.fetchImpl ?? fetch)(
        `${ENDPOINT}/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': settings.key },
          body,
          signal: AbortSignal.timeout(timeout),
        },
      )
    } catch (error) {
      const timedOut = error instanceof Error && error.name === 'TimeoutError'
      notes.push(
        `${model}: ${timedOut ? `no answer within ${Math.round(timeout / 1000)} s` : `network error (${short(String(error), 80)})`}`,
      )
      failure = 'FAILED'
      continue
    }
    const payload = (await response.json().catch(() => null)) as GeminiResponse | null
    if (!response.ok) {
      const reasons = (payload?.error?.details ?? []).map((detail) => detail?.reason)
      notes.push(
        `${model}: HTTP ${response.status} ${short(payload?.error?.status, 40)} ${short(payload?.error?.message)}`.trim(),
      )
      if (
        response.status === 401 ||
        response.status === 403 ||
        reasons.includes('API_KEY_INVALID')
      ) {
        // A wrong or disabled key: no other model will do better.
        throw new GeminiError('NOT_CONFIGURED', notes.join(' | '))
      }
      // 429 = this model's free allowance is used up; 404 = model retired; 5xx = busy.
      failure = response.status === 429 ? 'QUOTA' : 'FAILED'
      continue
    }
    const candidate = payload?.candidates?.[0]
    const raw = (candidate?.content?.parts ?? [])
      .filter((part) => part.thought !== true && typeof part.text === 'string')
      .map((part) => part.text as string)
      .join('')
    const why = [
      short(candidate?.finishReason, 40) && `finish ${short(candidate?.finishReason, 40)}`,
      short(payload?.promptFeedback?.blockReason, 40) &&
        `blocked ${short(payload?.promptFeedback?.blockReason, 40)}`,
    ]
      .filter(Boolean)
      .join(', ')
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      notes.push(`${model}: answer was not JSON${why ? ` (${why})` : ''}: ${short(raw, 80)}`)
      failure = 'FAILED'
      continue
    }
    const result = args.accept(parsed)
    if (result !== null) {
      return result
    }
    notes.push(`${model}: answer incomplete${why ? ` (${why})` : ''}: ${short(raw, 120)}`)
    failure = 'FAILED'
  }
  throw new GeminiError(failure, notes.join(' | '))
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
