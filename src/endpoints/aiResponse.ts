import type { PayloadRequest } from 'payload'

import { AiError, isAiProvider, type AiErrorCode, type AiProvider } from '@/lib/ai'

export const NO_STORE = { 'Cache-Control': 'no-store' }

const STATUS: Record<AiErrorCode, number> = {
  NOT_CONFIGURED: 503,
  QUOTA: 429,
  NO_CREDIT: 402,
  FAILED: 502,
}

/** The button she tapped ("gemini" or "claude"); Gemini when the request names neither. */
export function requestedProvider(value: unknown): AiProvider {
  return isAiProvider(value) ? value : 'gemini'
}

/** An AI failure as the admin buttons read it: the reason, plus what each model said. */
export function aiErrorResponse(req: PayloadRequest, tag: string, error: unknown): Response {
  if (!(error instanceof AiError)) {
    throw error
  }
  req.payload.logger.warn(`[${tag}] ${error.code}: ${error.detail}`)
  return Response.json(
    { error: error.code, detail: error.detail },
    { status: STATUS[error.code], headers: NO_STORE },
  )
}
