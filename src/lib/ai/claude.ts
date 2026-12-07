import {
  fetchFailure,
  modelList,
  parseJson,
  short,
  type AiPart,
  type ProviderAdapter,
} from './core'

/**
 * Anthropic Claude (the owner's paid API key; a monthly spend limit is set in the
 * Anthropic console). Haiku first: the fastest and cheapest, it reads photos and writes
 * Arabic and Kurdish well enough for drafts; Sonnet answers when Haiku cannot.
 */
const ENDPOINT = 'https://api.anthropic.com/v1/messages'
const API_VERSION = '2023-06-01'
const DEFAULT_MODELS = ['claude-haiku-5-5', 'claude-sonnet-5-5']
/** Image types Claude reads. */
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp'])

type ClaudeResponse = {
  content?: { type?: unknown; text?: unknown }[]
  stop_reason?: unknown
  error?: { type?: unknown; message?: unknown }
}

/** Claude's structured output needs `additionalProperties: false` on every object. */
export function strictSchema(schema: unknown): unknown {
  if (Array.isArray(schema)) {
    return schema.map(strictSchema)
  }
  if (!schema || typeof schema !== 'object') {
    return schema
  }
  const copy = Object.fromEntries(
    Object.entries(schema as Record<string, unknown>).map(([key, value]) => [
      key,
      strictSchema(value),
    ]),
  )
  if (copy.type === 'object') {
    copy.additionalProperties = false
  }
  return copy
}

const toClaudeBlock = (part: AiPart) =>
  'image' in part
    ? {
        type: 'image',
        source: { type: 'base64', media_type: part.image.mimeType, data: part.image.data },
      }
    : { type: 'text', text: part.text }

export const claude: ProviderAdapter = {
  id: 'claude',
  settings: () => {
    const key = process.env.ANTHROPIC_API_KEY?.trim()
    return key ? { key, models: modelList(process.env.ANTHROPIC_MODEL, DEFAULT_MODELS) } : null
  },
  call: async ({ model, key, request, timeoutMs, fetchImpl }) => {
    const parts = request.parts.filter(
      (part) => !('image' in part) || IMAGE_TYPES.has(part.image.mimeType),
    )
    if (request.parts.some((part) => 'image' in part) && !parts.some((part) => 'image' in part)) {
      return {
        ok: false,
        code: 'FAILED',
        note: `${model}: photo type not readable by Claude`,
        fatal: true,
      }
    }
    let response: Response
    try {
      response = await fetchImpl(ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': key,
          'anthropic-version': API_VERSION,
        },
        body: JSON.stringify({
          model,
          max_tokens: request.maxTokens ?? 4096,
          system: request.instructions,
          messages: [{ role: 'user', content: parts.map(toClaudeBlock) }],
          output_config: { format: { type: 'json_schema', schema: strictSchema(request.schema) } },
        }),
        signal: AbortSignal.timeout(timeoutMs),
      })
    } catch (error) {
      return fetchFailure(model, error, timeoutMs)
    }
    const payload = (await response.json().catch(() => null)) as ClaudeResponse | null
    if (!response.ok) {
      const type = short(payload?.error?.type, 40)
      const message = short(payload?.error?.message)
      const note = `${model}: HTTP ${response.status} ${type} ${message}`.trim()
      if (response.status === 401 || response.status === 403) {
        return { ok: false, code: 'NOT_CONFIGURED', note, fatal: true }
      }
      if (/credit balance|billing/i.test(message)) {
        return { ok: false, code: 'NO_CREDIT', note, fatal: true }
      }
      // 429 = rate limit; 404 = model retired; 529/5xx = busy (asked once more).
      return {
        ok: false,
        code: response.status === 429 ? 'QUOTA' : 'FAILED',
        note,
        retry: response.status >= 500,
      }
    }
    const raw = (payload?.content ?? [])
      .filter((block) => block.type === 'text' && typeof block.text === 'string')
      .map((block) => block.text as string)
      .join('')
    const why = short(payload?.stop_reason, 40) ? `stop ${short(payload?.stop_reason, 40)}` : ''
    const parsed = parseJson(raw)
    if (!parsed) {
      return {
        ok: false,
        code: 'FAILED',
        note: `${model}: answer was not JSON${why ? ` (${why})` : ''}: ${short(raw, 80)}`,
      }
    }
    return { ok: true, answer: parsed.value, raw, why }
  },
}
