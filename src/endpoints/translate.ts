import type { Endpoint } from 'payload'

import { isOwnerUser } from '@/access'
import { isLocale, LOCALES } from '@/i18n/config'
import { MAX_TRANSLATE_CHARS, translateText } from '@/lib/translate'

import { aiErrorResponse, NO_STORE, requestedProvider } from './aiResponse'

/**
 * POST /api/translate  {"from": "en", "to": ["ckb", "ar"], "text": "Silver ring",
 *                      "provider": "gemini" | "claude"}
 * → {"translations": {"ckb": "…", "ar": "…"}, "provider": "claude", "fellBackFrom": "gemini"}
 * The provider named first is tried first, the other one when it fails.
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
      provider?: unknown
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
      const answer = await translateText({
        text,
        from,
        to: [...new Set(to)],
        options: { first: requestedProvider(body?.provider) },
      })
      return Response.json(
        {
          translations: answer.result,
          provider: answer.provider,
          fellBackFrom: answer.fellBackFrom,
        },
        { status: 200, headers: NO_STORE },
      )
    } catch (error) {
      return aiErrorResponse(req, 'translate', error)
    }
  },
}
