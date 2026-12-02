import {
  APIError,
  commitTransaction,
  type Endpoint,
  initTransaction,
  killTransaction,
  NotFound,
  ValidationError,
} from 'payload'

import { isOwnerUser } from '@/access'
import { isQuickField, quickSwitchProduct } from '@/lib/quick-switch'

const NO_STORE = { 'Cache-Control': 'no-store' }

/**
 * POST /api/products/:id/quick-switch  {"field": "isAvailable" | "featured", "value": boolean}
 * One-tap Available / Featured from the products list (A9). Owner only; all saves of one
 * switch happen in one transaction (src/lib/quick-switch.ts).
 */
export const productQuickSwitchEndpoint: Endpoint = {
  path: '/:id/quick-switch',
  method: 'post',
  handler: async (req) => {
    if (!isOwnerUser(req.user)) {
      return Response.json({ error: 'FORBIDDEN' }, { status: 403, headers: NO_STORE })
    }
    const id = req.routeParams?.id
    const body = (await req.json?.().catch(() => null)) as {
      field?: unknown
      value?: unknown
    } | null
    if (
      (typeof id !== 'string' && typeof id !== 'number') ||
      !body ||
      !isQuickField(body.field) ||
      typeof body.value !== 'boolean'
    ) {
      return Response.json({ error: 'INVALID_REQUEST' }, { status: 400, headers: NO_STORE })
    }
    const numericId = Number(id)
    if (!Number.isSafeInteger(numericId) || numericId <= 0) {
      return Response.json({ error: 'INVALID_REQUEST' }, { status: 400, headers: NO_STORE })
    }

    const shouldCommit = await initTransaction(req)
    try {
      const result = await quickSwitchProduct({
        payload: req.payload,
        req,
        id: numericId,
        field: body.field,
        value: body.value,
      })
      if (shouldCommit) {
        await commitTransaction(req)
      }
      return Response.json(result, { status: 200, headers: NO_STORE })
    } catch (error) {
      if (shouldCommit) {
        await killTransaction(req)
      }
      if (error instanceof NotFound) {
        return Response.json({ error: 'NOT_FOUND' }, { status: 404, headers: NO_STORE })
      }
      if (error instanceof ValidationError || error instanceof APIError) {
        const messages =
          error instanceof ValidationError
            ? error.data.errors.map((e) => e.message)
            : [error.message]
        return Response.json(
          { error: 'NOT_SAVED', messages },
          { status: error.status && error.status < 500 ? error.status : 400, headers: NO_STORE },
        )
      }
      throw error
    }
  },
}
