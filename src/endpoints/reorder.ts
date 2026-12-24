import { commitTransaction, type Endpoint, initTransaction, killTransaction } from 'payload'

import { isOwnerUser } from '@/access'
import { OrderChangedError, type OrderedCollection, saveOrder } from '@/lib/reorder'

const NO_STORE = { 'Cache-Control': 'no-store' }
/** Far more than the shop will ever have; refuses absurd bodies. */
const MAX_ITEMS = 500

/**
 * POST /api/<categories|cities|customers|sections>/reorder  {"ids": [3, 1, 2, …]}
 * Saves the order arranged in the admin list (A11). Owner only; one transaction. The list
 * must name every document exactly once, otherwise 409 (it changed meanwhile).
 */
export function reorderEndpoint(collection: OrderedCollection): Endpoint {
  return {
    path: '/reorder',
    method: 'post',
    handler: async (req) => {
      if (!isOwnerUser(req.user)) {
        return Response.json({ error: 'FORBIDDEN' }, { status: 403, headers: NO_STORE })
      }
      const body = (await req.json?.().catch(() => null)) as { ids?: unknown } | null
      const ids = body?.ids
      if (
        !Array.isArray(ids) ||
        ids.length > MAX_ITEMS ||
        !ids.every((id) => Number.isSafeInteger(id) && (id as number) > 0)
      ) {
        return Response.json({ error: 'INVALID_REQUEST' }, { status: 400, headers: NO_STORE })
      }

      const shouldCommit = await initTransaction(req)
      try {
        const result = await saveOrder({ payload: req.payload, req, collection, ids })
        if (shouldCommit) {
          await commitTransaction(req)
        }
        return Response.json(result, { status: 200, headers: NO_STORE })
      } catch (error) {
        if (shouldCommit) {
          await killTransaction(req)
        }
        if (error instanceof OrderChangedError) {
          return Response.json({ error: 'LIST_CHANGED' }, { status: 409, headers: NO_STORE })
        }
        throw error
      }
    },
  }
}
