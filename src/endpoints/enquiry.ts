import type { Endpoint } from 'payload'

import { recordEnquiry } from '@/lib/enquiries'
import { clientAddress, takeAllowance } from '@/lib/login-throttle'
import { siteUrl } from '@/lib/env'

const NO_STORE = { 'Cache-Control': 'no-store' }
const MAX_SLUGS = 20
const DAY_MS = 24 * 60 * 60 * 1000
/** Pieces one network can be counted for in a day (a real visitor asks about a few). */
export const ENQUIRIES_PER_NETWORK_PER_DAY = 30

/**
 * POST /api/enquiry  {"slugs": ["moon-necklace"]}  → 204
 * Counts one "Enquire on Instagram" tap for each published piece named (the favourites
 * list sends several). Anonymous; only taps from the site's own pages are counted (the
 * browser's Origin header), which keeps out casual scripts; a script that fakes it can add
 * at most one count per piece per network per day, and 30 a day in all (security review
 * 2026-12-09). Unknown or unpublished pieces are ignored. Always answers 204, so the page
 * never waits on it or shows an error.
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
      const network = clientAddress(req.headers)
      // Cheap daily cap per network first, so a script cannot make the database do much.
      const budget = await takeAllowance(req.payload, 'enquiry', network, {
        max: ENQUIRIES_PER_NETWORK_PER_DAY,
        windowMs: DAY_MS,
        amount: found.docs.length,
      })
      for (const product of found.docs.slice(0, budget)) {
        // Each network counts once a day per piece, whatever the browser remembers.
        const fresh = await takeAllowance(
          req.payload,
          'enquiry-piece',
          `${network}|${product.id}`,
          {
            max: 1,
            windowMs: DAY_MS,
          },
        )
        if (fresh) {
          await recordEnquiry(req.payload, Number(product.id))
        }
      }
    } catch (error) {
      req.payload.logger.warn(`[enquiry] not counted: ${String(error)}`)
    }
    return done
  },
}
