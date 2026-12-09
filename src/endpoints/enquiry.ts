import type { Endpoint } from 'payload'

import { recordEnquiry } from '@/lib/enquiries'
import { siteUrl } from '@/lib/env'

const NO_STORE = { 'Cache-Control': 'no-store' }
const MAX_SLUGS = 20

/**
 * POST /api/enquiry  {"slugs": ["moon-necklace"]}  → 204
 * Counts one "Enquire on Instagram" tap for each published piece named (the favourites
 * list sends several). Anonymous; only taps from the site's own pages are counted (the
 * browser's Origin header), which keeps out casual scripts. Unknown or unpublished pieces
 * are ignored. Always answers 204, so the page never waits on it or shows an error.
 */
export const enquiryEndpoint: Endpoint = {
  path: '/enquiry',
  method: 'post',
  handler: async (req) => {
    const done = new Response(null, { status: 204, headers: NO_STORE })
    const origin = req.headers.get('origin')
    if (!origin || origin.replace(/\/+$/, '') !== siteUrl()) {
      return done
    }
    const body = (await req.json?.().catch(() => null)) as { slugs?: unknown } | null
    const slugs = Array.isArray(body?.slugs)
      ? [
          ...new Set(
            body.slugs.filter((s): s is string => typeof s === 'string' && s.length <= 200),
          ),
        ]
      : []
    if (slugs.length === 0 || slugs.length > MAX_SLUGS) {
      return done
    }
    try {
      const found = await req.payload.find({
        collection: 'products',
        where: { and: [{ slug: { in: slugs } }, { _status: { equals: 'published' } }] },
        limit: MAX_SLUGS,
        depth: 0,
        pagination: false,
        overrideAccess: true,
        select: { slug: true },
      })
      for (const product of found.docs) {
        await recordEnquiry(req.payload, Number(product.id))
      }
    } catch (error) {
      req.payload.logger.warn(`[enquiry] not counted: ${String(error)}`)
    }
    return done
  },
}
