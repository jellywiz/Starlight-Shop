import type {
  Access,
  CollectionBeforeOperationHook,
  CollectionConfig,
  GlobalConfig,
  PayloadRequest,
  Where,
} from 'payload'

import { isOwnerUser } from '@/access'

/**
 * The generated REST API (`/api/<collection>`, `/api/globals/<slug>`) is for the owner's
 * admin only (P2-12, docs/decisions.md "Public data API"). Visitors get their data from
 * the pages and the three bounded public endpoints (`/api/catalog`, `/api/favourites`,
 * `/api/delivery-cities`), which read through the Local API on the server.
 *
 * Payload marks every request that arrives over HTTP as `payloadAPI: 'REST'`; the site's
 * own server-side reads are `'local'` and keep their existing public rules (published
 * products, active categories and cities).
 */

/** Largest page a non-owner REST read may ask for (defence in depth: such reads are denied). */
export const PUBLIC_MAX_LIMIT = 50

/** True for a request over HTTP (REST or GraphQL) from anyone but a signed-in owner. */
export function isPublicApiRequest(req: Pick<PayloadRequest, 'payloadAPI' | 'user'>): boolean {
  return req.payloadAPI !== 'local' && !isOwnerUser(req.user)
}

/**
 * Photos a visitor may download through Payload's own file route (`/api/media/file/…`,
 * used when photos are stored on disk: development, tests, a local `pnpm start`). Only
 * files of published products, happy customers on the site and the shop logo; a photo that
 * belongs only to a draft or an unpublished product stays private. In production photos
 * come straight from the storage bucket under random names, so this route is not used by
 * the site.
 */
export async function publicMediaWhere(req: PayloadRequest): Promise<Where | false> {
  const { payload } = req
  const [products, customers, settings] = await Promise.all([
    payload.find({
      collection: 'products',
      where: { _status: { equals: 'published' } },
      draft: false,
      depth: 0,
      limit: 0,
      pagination: false,
      overrideAccess: true,
      select: { photos: true },
      req,
    }),
    payload.find({
      collection: 'customers',
      where: { isActive: { equals: true } },
      depth: 0,
      limit: 0,
      pagination: false,
      overrideAccess: true,
      select: { photo: true },
      req,
    }),
    payload.findGlobal({ slug: 'shop-settings', depth: 0, overrideAccess: true, req }),
  ])
  const ids = new Set<number>()
  const add = (value: unknown) => {
    const id = typeof value === 'object' && value !== null ? (value as { id?: unknown }).id : value
    if (typeof id === 'number') {
      ids.add(id)
    }
  }
  for (const doc of products.docs) {
    for (const photo of doc.photos ?? []) {
      add(photo)
    }
  }
  if (settings?.showCustomers !== false) {
    for (const doc of customers.docs) {
      add(doc.photo)
    }
  }
  add(settings?.logo)
  return ids.size > 0 ? { id: { in: [...ids] } } : false
}

/**
 * Wraps a read rule so that it applies only to the owner and to the site's server-side
 * reads. Anyone else reading over HTTP is refused, except published photo files.
 */
export function serverOnlyRead(read: Access, options: { mediaFiles?: boolean } = {}): Access {
  return (args) => {
    if (!isPublicApiRequest(args.req)) {
      return read(args)
    }
    if (options.mediaFiles && args.isReadingStaticFile) {
      return publicMediaWhere(args.req)
    }
    return false
  }
}

/**
 * Caps the page size of non-owner REST reads: no `limit=0`, no `pagination=false`,
 * at most PUBLIC_MAX_LIMIT rows. The owner's admin is not capped (it loads whole lists,
 * e.g. "Change order").
 */
export const capPublicPageSize: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  // Server code that bypasses access control on purpose (overrideAccess) is not capped.
  if (operation !== 'read' || args.overrideAccess === true || !isPublicApiRequest(req)) {
    return args
  }
  // `read` also covers findByID, whose arguments have no page size (the extra keys are ignored).
  const requested = (args as { limit?: unknown }).limit
  const limit = typeof requested === 'number' ? requested : undefined
  return {
    ...args,
    pagination: true,
    limit: limit && limit > 0 ? Math.min(limit, PUBLIC_MAX_LIMIT) : 10,
  }
}

/** Applies the public API rules above to every collection (new ones are covered too). */
export function lockCollectionApi(collection: CollectionConfig): CollectionConfig {
  const read = collection.access?.read
  return {
    ...collection,
    access: {
      ...collection.access,
      // No rule means "signed-in users only" in Payload, which is already private.
      ...(read ? { read: serverOnlyRead(read, { mediaFiles: Boolean(collection.upload) }) } : {}),
    },
    hooks: {
      ...collection.hooks,
      beforeOperation: [...(collection.hooks?.beforeOperation ?? []), capPublicPageSize],
    },
  }
}

/** Applies the public API rules to a global (`/api/globals/<slug>`). */
export function lockGlobalApi(global: GlobalConfig): GlobalConfig {
  const read = global.access?.read
  return read ? { ...global, access: { ...global.access, read: serverOnlyRead(read) } } : global
}
