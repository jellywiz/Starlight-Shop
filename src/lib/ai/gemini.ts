import {
  fetchFailure,
  modelList,
  parseJson,
  short,
  type AiPart,
  type ProviderAdapter,
} from './core'

/**
 * Google Gemini on the Gemini API free tier (Google AI Studio key, no card).
 * The "latest" aliases follow Google's current Flash models, so a retired model name never
 * breaks the buttons; each model has its own free daily allowance. Both read photos.
 * Flash-Lite first: measured on the free tier it answers in about a second, while Flash
 * often gave no answer within 60 seconds (docs/decisions.md).
 */
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models'
const DEFAULT_MODELS = ['gemini-flash-lite-latest', 'gemini-flash-latest']

type GeminiResponse = {
  candidates?: {
    content?: { parts?: { text?: unknown; thought?: unknown }[] }
    finishReason?: unknown
  }[]
  promptFeedback?: { blockReason?: unknown }
  error?: { status?: unknown; message?: unknown; details?: { reason?: unknown }[] }
}

const toGeminiPart = (part: AiPart) =>
  'image' in part ? { inlineData: part.image } : { text: part.text }

export const gemini: ProviderAdapter = {
  id: 'gemini',
  settings: () => {
    const key = process.env.GEMINI_API_KEY?.trim()
    return key ? { key, models: modelList(process.env.GEMINI_MODEL, DEFAULT_MODELS) } : null
  },
  call: async ({ model, key, request, timeoutMs, fetchImpl }) => {
    let response: Response
    try {
      response = await fetchImpl(`${ENDPOINT}/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: request.instructions }] },
          contents: [{ role: 'user', parts: request.parts.map(toGeminiPart) }],
          generationConfig: {
            temperature: request.temperature ?? 0.2,
            responseMimeType: 'application/json',
            responseJsonSchema: request.schema,
          },
        }),
        signal: AbortSignal.timeout(timeoutMs),
      })
    } catch (error) {
      return fetchFailure(model, error, timeoutMs)
    }
    const payload = (await response.json().catch(() => null)) as GeminiResponse | null
    if (!response.ok) {
      const reasons = (payload?.error?.details ?? []).map((detail) => detail?.reason)
      const note =
        `${model}: HTTP ${response.status} ${short(payload?.error?.status, 40)} ${short(payload?.error?.message)}`.trim()
      if (
        response.status === 401 ||
        response.status === 403 ||
        reasons.includes('API_KEY_INVALID')
      ) {
        return { ok: false, code: 'NOT_CONFIGURED', note, fatal: true }
      }
      // 429 = this model's free allowance is used up; 404 = model retired; 5xx = busy
      // (often for a moment only, so the same model is asked once more).
      return {
        ok: false,
        code: response.status === 429 ? 'QUOTA' : 'FAILED',
        note,
        retry: response.status >= 500,
      }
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
