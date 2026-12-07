import type { Endpoint } from 'payload'

import { isOwnerUser } from '@/access'
import { isLocale, LOCALES } from '@/i18n/config'
import { MAX_TRANSLATE_CHARS, TranslateError, translateText } from '@/lib/translate'

const NO_STORE = { 'Cache-Control': 'no-store' }

const STATUS: Record<TranslateError['code'], number> = {
  NOT_CONFIGURED: 503,
  QUOTA: 429,
  FAILED: 502,
}

/**
 * POST /api/translate  {"from": "en", "to": ["ckb", "ar"], "text": "Silver ring"}
 * → {"translations": {"ckb": "…", "ar": "…"}}
 * The admin's Translate button (src/components/admin/TranslateButton.tsx). Owner only;
 * nothing is saved here: the owner checks the result in the form and saves as usual.
 */
export const translateEndpoint: Endpoint = {
  path: '/translate',
  method: 'post',
  handler: async (req) => {
    if (!isOwnerUser(req.user)) {
      return Response.json({ error: 'FORBIDDEN' }, { status: 403, headers: NO_STORE })
    }
    const body = (await req.json?.().catch(() => null)) as {
      from?: unknown
      to?: unknown
      text?: unknown
    } | null
    const from = body?.from
    const to = body?.to
    const text = body?.text
    if (
      typeof from !== 'string' ||
      !isLocale(from) ||
      !Array.isArray(to) ||
      to.length === 0 ||
      to.length > LOCALES.length ||
      !to.every((locale) => typeof locale === 'string' && isLocale(locale) && locale !== from) ||
      typeof text !== 'string' ||
      !text.trim() ||
      text.length > MAX_TRANSLATE_CHARS
    ) {
      return Response.json({ error: 'INVALID_REQUEST' }, { status: 400, headers: NO_STORE })
    }
    try {
      const translations = await translateText({ text, from, to: [...new Set(to)] })
      return Response.json({ translations }, { status: 200, headers: NO_STORE })
    } catch (error) {
      if (error instanceof TranslateError) {
        req.payload.logger.warn(`[translate] ${error.code}: ${error.detail}`)
        return Response.json(
          { error: error.code, detail: error.detail },
          { status: STATUS[error.code], headers: NO_STORE },
        )
      }
      throw error
    }
  },
}
