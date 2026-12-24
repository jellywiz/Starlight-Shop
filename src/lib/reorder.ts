import type { CollectionBeforeChangeHook, Payload, PayloadRequest } from 'payload'

import { revalidatePublicPages } from '@/hooks/revalidate'

/** The collections the owner arranges by hand (A11); all store the order in `sortOrder`. */
export const ORDERED = ['categories', 'cities', 'customers', 'sections'] as const
export type OrderedCollection = (typeof ORDERED)[number]

/** Gap between neighbours, so a number typed through the API can still go in between. */
export const STEP = 10

export class OrderChangedError extends Error {
  constructor() {
    super('The list changed while it was being arranged.')
  }
}

/**
 * Saves the owner's arrangement: `ids` must be every document of the collection, in the
 * new order. Each gets `sortOrder` 10, 20, 30…; only those whose number changes are saved,
 * with the public pages refreshed once at the end. Runs as the signed-in owner (access
 * applies) in the request's transaction (see the endpoint).
 */
export async function saveOrder(args: {
  payload: Payload
  req: PayloadRequest
  collection: OrderedCollection
  ids: readonly (number | string)[]
}): Promise<{ changed: number }> {
  const { payload, req, collection, ids } = args
  const current = await payload.find({
    collection,
    depth: 0,
    limit: 0,
    pagination: false,
    req,
    overrideAccess: false,
    select: { sortOrder: true },
  })
  const stored = new Map(current.docs.map((d) => [String(d.id), d.sortOrder ?? null]))
  const wanted = ids.map(String)
  if (wanted.length !== stored.size || new Set(wanted).size !== wanted.length) {
    throw new OrderChangedError()
  }
  if (wanted.some((id) => !stored.has(id))) {
    throw new OrderChangedError()
  }

  let changed = 0
  for (const [index, id] of wanted.entries()) {
    const sortOrder = (index + 1) * STEP
    if (stored.get(id) === sortOrder) {
      continue
    }
    await payload.update({
      collection,
      id: Number(id),
      data: { sortOrder },
      depth: 0,
      req,
      overrideAccess: false,
      context: { disableRevalidate: true },
    })
    changed += 1
  }
  if (changed > 0) {
    revalidatePublicPages()
  }
  return { changed }
}

/**
 * New categories, cities, customers and sections go to the end of the list (the order number
 * is no longer on the form). An explicit non-zero number from a script or the API is kept.
 */
export function placeLastOnCreate(collection: OrderedCollection): CollectionBeforeChangeHook {
  return async ({ data, operation, req }) => {
    if (operation !== 'create') {
      return data
    }
    if (typeof data.sortOrder === 'number' && data.sortOrder !== 0) {
      return data
    }
    const last = await req.payload.find({
      collection,
      depth: 0,
      limit: 1,
      sort: '-sortOrder',
      req,
      overrideAccess: true,
      select: { sortOrder: true },
    })
    const highest = last.docs[0]?.sortOrder ?? 0
    data.sortOrder = Math.max(0, Math.floor(highest / STEP) * STEP) + STEP
    return data
  }
}
