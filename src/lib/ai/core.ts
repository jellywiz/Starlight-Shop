/**
 * Shared pieces of the admin's AI helpers (Translate, Suggest from the photos): two
 * providers, Gemini (free tier) and Claude (paid, the owner's key), behind one call that
 * tries the provider she tapped first and the other one when it fails
 * (docs/decisions.md "Gemini and Claude buttons"). Server only: keys never reach the
 * browser.
 */

export const AI_PROVIDERS = ['gemini', 'claude'] as const
export type AiProvider = (typeof AI_PROVIDERS)[number]
export const PROVIDER_NAME: Record<AiProvider, string> = { gemini: 'Gemini', claude: 'Claude' }

export function isAiProvider(value: unknown): value is AiProvider {
  return typeof value === 'string' && (AI_PROVIDERS as readonly string[]).includes(value)
}

/**
 * NOT_CONFIGURED: no key or a wrong key. QUOTA: Gemini's free daily allowance or a rate
 * limit. NO_CREDIT: the Claude account has no credit left. FAILED: anything else.
 */
export type AiErrorCode = 'NOT_CONFIGURED' | 'QUOTA' | 'NO_CREDIT' | 'FAILED'

export class AiError extends Error {
  /** What each provider and model answered, for the owner's screen and the log (no keys). */
  readonly detail: string
  constructor(
    readonly code: AiErrorCode,
    detail = '',
  ) {
    super(`ai ${code}${detail ? `: ${detail}` : ''}`)
    this.name = 'AiError'
    this.detail = detail
  }
}

export type AiImage = { mimeType: string; data: string }
export type AiPart = { text: string } | { image: AiImage }

export type AiRequest<T> = {
  instructions: string
  parts: AiPart[]
  /** JSON schema of the answer (plain objects and strings). */
  schema: Record<string, unknown>
  /** Turns the parsed answer into the result; null = unusable answer (try the next). */
  accept: (answer: unknown) => T | null
  temperature?: number
  /** Per model; every call also stops before the host's 60-second limit. */
  timeoutMs?: number
  /** Longest answer allowed (Claude needs one; long Kurdish and Arabic text is many tokens). */
  maxTokens?: number
}

export type ProviderSettings = { key: string; models: string[] }

/** One model's attempt. `fatal`: no other model of this provider will do better. */
export type ModelOutcome =
  | { ok: true; answer: unknown; raw: string; why: string }
  | {
      ok: false
      code: AiErrorCode
      note: string
      /** No other model of this provider will do better (wrong key, no credit). */
      fatal?: boolean
      /** Busy for a moment: worth asking the same model once more. */
      retry?: boolean
    }

export type ProviderAdapter = {
  id: AiProvider
  settings: () => ProviderSettings | null
  call: (args: {
    model: string
    key: string
    request: AiRequest<unknown>
    timeoutMs: number
    fetchImpl: typeof fetch
  }) => Promise<ModelOutcome>
}

export const short = (value: unknown, max = 160): string =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''

/** The models to try: the one named in the environment first, then the defaults. */
export function modelList(preferred: string | undefined, defaults: string[]): string[] {
  const first = preferred?.trim()
  return first ? [first, ...defaults.filter((model) => model !== first)] : defaults
}

/** Parses a model's text answer; `null` when it is not JSON. */
export function parseJson(raw: string): { value: unknown } | null {
  try {
    return { value: JSON.parse(raw) }
  } catch {
    return null
  }
}

/** A network failure or our own timeout, as a note. */
export function fetchFailure(model: string, error: unknown, timeoutMs: number): ModelOutcome {
  const timedOut = error instanceof Error && error.name === 'TimeoutError'
  return {
    ok: false,
    code: 'FAILED',
    note: `${model}: ${
      timedOut
        ? `no answer within ${Math.round(timeoutMs / 1000)} s`
        : `network error (${short(String(error), 80)})`
    }`,
  }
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
