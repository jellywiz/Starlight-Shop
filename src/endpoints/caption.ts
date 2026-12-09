import type { Endpoint } from 'payload'

import { isOwnerUser } from '@/access'
import { isLocale, type Locale, LOCALES } from '@/i18n/config'
import { writeCaptions } from '@/lib/caption-ai'
import { LIMITS } from '@/lib/catalog/publication'

import { aiErrorResponse, NO_STORE, requestedProvider } from './aiResponse'

/** The product's name and description as sent by the form, length-checked. */
function texts(value: unknown, max: number): Partial<Record<Locale, string>> | null {
  if (!value || typeof value !== 'object') {
    return {}
  }
  const result: Partial<Record<Locale, string>> = {}
  for (const locale of LOCALES) {
    const text = (value as Record<string, unknown>)[locale]
    if (text === undefined || text === null) {
      continue
    }
    if (typeof text !== 'string' || text.length > max) {
      return null
    }
    result[locale] = text
  }
  return result
}

/**
 * POST /api/caption  {"languages": ["ckb", "en"], "name": {…}, "description": {…},
 *                     "provider": "gemini" | "claude"}
 * → {"captions": {"ckb": "…", "en": "…"}, "provider": "gemini", "fellBackFrom": null}
 * Instagram post wording for the admin's "Post text for Instagram" (owner only; nothing is
 * saved). The price and link are added by the admin, never by the AI.
 */
export const captionEndpoint: Endpoint = {
  path: '/caption',
  method: 'post',
  handler: async (req) => {
    if (!isOwnerUser(req.user)) {
      return Response.json({ error: 'FORBIDDEN' }, { status: 403, headers: NO_STORE })
    }
    const body = (await req.json?.().catch(() => null)) as {
      languages?: unknown
      name?: unknown
      description?: unknown
      provider?: unknown
    } | null
    const languages = body?.languages
    const name = texts(body?.name, LIMITS.name)
    const description = texts(body?.description, LIMITS.description)
    if (
      !Array.isArray(languages) ||
      languages.length === 0 ||
      languages.length > LOCALES.length ||
      !languages.every(isLocale) ||
      !name ||
      !description ||
      !Object.values(name).some((value) => value?.trim())
    ) {
      return Response.json({ error: 'INVALID_REQUEST' }, { status: 400, headers: NO_STORE })
    }
    try {
      const answer = await writeCaptions({
        languages: [...new Set(languages as Locale[])],
        source: { name, description },
        options: { first: requestedProvider(body?.provider) },
      })
      return Response.json(
        { captions: answer.result, provider: answer.provider, fellBackFrom: answer.fellBackFrom },
        { status: 200, headers: NO_STORE },
      )
    } catch (error) {
      return aiErrorResponse(req, 'caption', error)
    }
  },
}
