import { type Endpoint, NotFound } from 'payload'

import { isOwnerUser } from '@/access'
import { relationIdOf } from '@/lib/admin-media'

const NO_STORE = { 'Cache-Control': 'no-store' }

/** What a similar piece shares with the one it was made from. */
const COPIED = ['name', 'description', 'material', 'colour', 'size', 'madeToOrder'] as const

/**
 * POST /api/products/:id/similar → {"id": 42}
 * "Make a similar piece" on the product form: a new private draft with the same category,
 * price, wording and details, so a matching piece or another colour takes seconds. Not
 * copied: the photos (a different piece), the web address, Featured, and Available (a
 * new piece starts unavailable, spec section 5). Reads the latest saved version, unpublished
 * changes included. Owner only.
 */
export const productSimilarEndpoint: Endpoint = {
  path: '/:id/similar',
  method: 'post',
  handler: async (req) => {
    if (!isOwnerUser(req.user)) {
      return Response.json({ error: 'FORBIDDEN' }, { status: 403, headers: NO_STORE })
    }
    const id = Number(req.routeParams?.id)
    if (!Number.isSafeInteger(id) || id <= 0) {
      return Response.json({ error: 'INVALID_REQUEST' }, { status: 400, headers: NO_STORE })
    }
    try {
      const source = await req.payload.findByID({
        collection: 'products',
        id,
        draft: true,
        depth: 0,
        overrideAccess: false,
        req,
      })
      const data: Record<string, unknown> = {
        category: relationIdOf(source.category),
        // The sale belongs to the original piece, so the copy starts at the full price.
        priceIqd: source.oldPriceIqd ?? source.priceIqd,
        isAvailable: false,
        featured: false,
        photos: [],
        _status: 'draft',
      }
      for (const field of COPIED) {
        if (source[field] !== undefined && source[field] !== null) {
          data[field] = source[field]
        }
      }
      const created = await req.payload.create({
        collection: 'products',
        // The generated types require what only publishing requires; drafts may be partial.
        data: data as never,
        draft: true,
        overrideAccess: false,
        req,
      })
      return Response.json({ id: created.id }, { status: 201, headers: NO_STORE })
    } catch (error) {
      if (error instanceof NotFound) {
        return Response.json({ error: 'NOT_FOUND' }, { status: 404, headers: NO_STORE })
      }
      throw error
    }
  },
}
