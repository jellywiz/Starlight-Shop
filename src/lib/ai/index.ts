import { claude } from './claude'
import {
  AiError,
  PROVIDER_NAME,
  short,
  type AiErrorCode,
  type AiProvider,
  type AiRequest,
  type ProviderAdapter,
  type ProviderSettings,
} from './core'
import { gemini } from './gemini'

export * from './core'

const ADAPTERS: Record<AiProvider, ProviderAdapter> = { gemini, claude }

/** One model's answer when none is set by the caller. */
const TIMEOUT_MS = 25_000
/** Everything together stays inside the host's 60-second request limit. */
const TOTAL_MS = 52_000
/** The provider she tapped may use this much when the other one is waiting behind it. */
const FIRST_PROVIDER_MS = 32_000
/** Pause before asking a busy model once more. */
const RETRY_PAUSE_MS = 800

export type AiResult<T> = {
  result: T
  /** The provider that answered. */
  provider: AiProvider
  /** The provider tapped first, when it failed and the other one answered. */
  fellBackFrom: AiProvider | null
}

export type AiOptions = {
  /** The button she tapped; the other provider answers when this one fails. */
  first?: AiProvider
  /** Tests: keys and models per provider (null = not set up). Default: the environment. */
  settings?: Partial<Record<AiProvider, ProviderSettings | null>>
  fetchImpl?: typeof fetch
}

/**
 * Sends one request to the tapped provider, then to the other one if it fails; inside a
 * provider, its models are tried in order. Returns the first usable answer.
 */
export async function aiJson<T>(
  request: AiRequest<T>,
  options: AiOptions = {},
): Promise<AiResult<T>> {
  const first = options.first ?? 'gemini'
  const order: AiProvider[] = [first, first === 'gemini' ? 'claude' : 'gemini']
  const started = Date.now()
  const errors: Partial<Record<AiProvider, AiErrorCode>> = {}
  const notes: string[] = []

  const configured = order.filter((id) => settingsOf(id, options) !== null)
  for (const id of order) {
    const settings = settingsOf(id, options)
    if (!settings) {
      errors[id] = 'NOT_CONFIGURED'
      notes.push(`${PROVIDER_NAME[id]}: not set up`)
      continue
    }
    // Leave the other provider time to answer when it is waiting behind this one.
    const othersWaiting = configured.indexOf(id) < configured.length - 1
    const budgetEnd = started + (othersWaiting ? FIRST_PROVIDER_MS : TOTAL_MS)
    const providerNotes: string[] = []
    let code: AiErrorCode = 'FAILED'
    // A model that was busy for a moment is asked once more, right after.
    const attempts = settings.models.flatMap((model) => [model, model])
    let retried = false
    for (const [index, model] of attempts.entries()) {
      const isRepeat = index % 2 === 1
      if (isRepeat && !retried) {
        continue
      }
      retried = false
      const left = Math.min(budgetEnd, started + TOTAL_MS) - Date.now()
      if (left < 5_000) {
        providerNotes.push(`${model}: skipped, no time left`)
        break
      }
      if (isRepeat) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_PAUSE_MS))
      }
      const timeoutMs = Math.min(request.timeoutMs ?? TIMEOUT_MS, left)
      const outcome = await ADAPTERS[id].call({
        model,
        key: settings.key,
        request: request as AiRequest<unknown>,
        timeoutMs,
        fetchImpl: options.fetchImpl ?? fetch,
      })
      if (outcome.ok) {
        const result = request.accept(outcome.answer)
        if (result !== null) {
          return {
            result,
            provider: id,
            fellBackFrom: id === first ? null : first,
          }
        }
        providerNotes.push(
          `${model}: answer incomplete${outcome.why ? ` (${outcome.why})` : ''}: ${short(outcome.raw, 120)}`,
        )
        code = 'FAILED'
        continue
      }
      providerNotes.push(outcome.note)
      code = outcome.code
      if (outcome.fatal) {
        break
      }
      retried = Boolean(outcome.retry) && !isRepeat
    }
    errors[id] = code
    notes.push(`${PROVIDER_NAME[id]}: ${providerNotes.join('; ')}`)
  }
  throw new AiError(overallCode(order, errors), notes.join(' | '))
}

function settingsOf(id: AiProvider, options: AiOptions): ProviderSettings | null {
  if (options.settings && id in options.settings) {
    return options.settings[id] ?? null
  }
  return ADAPTERS[id].settings()
}

/**
 * The reason shown to her: the tapped provider's, unless it simply is not set up (then
 * the other's). Only "not set up" when neither has a key.
 */
function overallCode(
  order: AiProvider[],
  errors: Partial<Record<AiProvider, AiErrorCode>>,
): AiErrorCode {
  for (const id of order) {
    const code = errors[id]
    if (code && code !== 'NOT_CONFIGURED') {
      return code
    }
  }
  return 'NOT_CONFIGURED'
}
