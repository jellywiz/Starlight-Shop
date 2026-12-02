import type { Endpoint } from 'payload'

import { DEFAULT_LOCALE, isLocale } from '@/i18n/config'
import { getProductsBySlugs } from '@/lib/catalog/queries'
import { CatalogUnavailableError } from '@/lib/catalog/types'
import { SHOP_DEFAULTS } from '@/lib/shop'

import { NO_STORE, rateLimitedResponse, throttled, unavailableResponse } from './throttle'

/** Matches src/lib/site/favourites.ts (the list a browser can hold). */
const MAX_SLUGS = 50
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/**
 * GET /api/favourites?locale=en&slugs=a,b — the current card details of a visitor's saved
 * pieces (U14), in the order given; unpublished or unknown slugs are left out. Public
 * data only, the same as the catalogue.
 */
export const favouritesEndpoint: Endpoint = {
  path: '/favourites',
  method: 'get',
  handler: async (req) => {
    if (throttled(req)) {
      return rateLimitedResponse()
    }
    const url = new URL(req.url ?? 'http://localhost/api/favourites')
    const locale = url.searchParams.get('locale') ?? DEFAULT_LOCALE
    if (!isLocale(locale)) {
      return Response.json(
        { error: { code: 'INVALID_LOCALE', field: 'locale' } },
        { status: 400, headers: NO_STORE },
      )
    }
    const slugs = [
      ...new Set(
        (url.searchParams.get('slugs') ?? '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    ]
    if (slugs.length > MAX_SLUGS || slugs.some((s) => s.length > 200 || !SLUG.test(s))) {
      return Response.json(
        { error: { code: 'INVALID_SLUGS', field: 'slugs' } },
        { status: 400, headers: NO_STORE },
      )
    }
    try {
      const items = await getProductsBySlugs(slugs, locale)
      return Response.json({ items }, { status: 200, headers: NO_STORE })
    } catch (error) {
      if (error instanceof CatalogUnavailableError) {
        return unavailableResponse(SHOP_DEFAULTS.instagramUrl)
      }
      throw error
    }
  },
}
