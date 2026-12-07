import type { Endpoint, PayloadRequest } from 'payload'

import { isOwnerUser } from '@/access'
import { SUGGEST_PHOTOS, suggestFromPhotos } from '@/lib/suggest'

import { aiErrorResponse, NO_STORE, requestedProvider } from './aiResponse'

/** A photo larger than this is not sent (the 640 px copy is normally 30–120 kB). */
const MAX_PHOTO_BYTES = 4 * 1024 * 1024
const PHOTO_TIMEOUT_MS = 10_000
const MAX_WRITTEN = 500

type SizeEntry = { url?: string | null; mimeType?: string | null }
type MediaDoc = {
  url?: string | null
  mimeType?: string | null
  sizes?: Record<string, SizeEntry | null | undefined> | null
}

const isId = (value: unknown): value is number | string =>
  (typeof value === 'number' && Number.isInteger(value) && value > 0) ||
  (typeof value === 'string' && /^[1-9]\d{0,9}$/.test(value))

/** The 640 px copy when there is one (plenty for the AI, small to send), else the original. */
function photoUrl(media: MediaDoc): { url: string; mimeType: string | null } | null {
  for (const name of ['w640', 'w1280', 'w320']) {
    const size = media.sizes?.[name]
    if (size?.url) {
      return { url: size.url, mimeType: size.mimeType ?? media.mimeType ?? null }
    }
  }
  return media.url ? { url: media.url, mimeType: media.mimeType ?? null } : null
}

async function loadPhoto(
  req: PayloadRequest,
  id: number | string,
): Promise<{ mimeType: string; data: string } | null> {
  const media = (await req.payload
    .findByID({ collection: 'media', id, depth: 0, req, overrideAccess: false })
    .catch(() => null)) as MediaDoc | null
  const source = media ? photoUrl(media) : null
  if (!source) {
    return null
  }
  // Local files are served by this same app (relative URL); production photos are public.
  const url = new URL(source.url, req.url ?? 'http://localhost').toString()
  const response = await fetch(url, { signal: AbortSignal.timeout(PHOTO_TIMEOUT_MS) }).catch(
    () => null,
  )
  if (!response?.ok) {
    return null
  }
  const mimeType = (response.headers.get('content-type') ?? source.mimeType ?? '')
    .split(';')[0]
    .trim()
  if (!mimeType.startsWith('image/')) {
    return null
  }
  const bytes = new Uint8Array(await response.arrayBuffer())
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_PHOTO_BYTES) {
    return null
  }
  return { mimeType, data: Buffer.from(bytes).toString('base64') }
}

async function categoryName(req: PayloadRequest, id: unknown): Promise<string | null> {
  if (!isId(id)) {
    return null
  }
  const category = (await req.payload
    .findByID({ collection: 'categories', id, depth: 0, req, overrideAccess: false })
    .catch(() => null)) as { name?: { en?: unknown } } | null
  const name = category?.name?.en
  return typeof name === 'string' && name.trim() ? name.trim() : null
}

/**
 * POST /api/suggest-product  {"photos": [12, 7], "category": 3, "written": "…",
 *                             "provider": "gemini" | "claude"}
 * → {"suggestion": {"name": {ckb, ar, en}, "description": {ckb, ar, en}},
 *    "provider": "gemini", "fellBackFrom": null}
 * The provider named first is tried first, the other one when it fails.
 * The product form's "Suggest from the photos" (src/components/admin/SuggestFromPhotos.tsx).
 * Owner only; nothing is saved here.
 */
export const suggestProductEndpoint: Endpoint = {
  path: '/suggest-product',
  method: 'post',
  handler: async (req) => {
    if (!isOwnerUser(req.user)) {
      return Response.json({ error: 'FORBIDDEN' }, { status: 403, headers: NO_STORE })
    }
    const body = (await req.json?.().catch(() => null)) as {
      photos?: unknown
      category?: unknown
      written?: unknown
      provider?: unknown
    } | null
    const photos = body?.photos
    const written = body?.written
    if (
      !Array.isArray(photos) ||
      photos.length === 0 ||
      photos.length > 8 ||
      !photos.every(isId) ||
      (written !== undefined && (typeof written !== 'string' || written.length > MAX_WRITTEN))
    ) {
      return Response.json({ error: 'INVALID_REQUEST' }, { status: 400, headers: NO_STORE })
    }

    const loaded = await Promise.all(
      photos.slice(0, SUGGEST_PHOTOS).map((id) =>
        loadPhoto(req, id).catch((error: unknown) => {
          req.payload.logger.warn(`[suggest] photo ${String(id)} not loaded: ${String(error)}`)
          return null
        }),
      ),
    )
    const images = loaded.filter((photo) => photo !== null)
    if (images.length === 0) {
      return Response.json({ error: 'NO_PHOTO' }, { status: 422, headers: NO_STORE })
    }
    try {
      const answer = await suggestFromPhotos({
        photos: images,
        hints: {
          category: await categoryName(req, body?.category),
          written: typeof written === 'string' ? written.trim() : null,
        },
        options: { first: requestedProvider(body?.provider) },
      })
      return Response.json(
        {
          suggestion: answer.result,
          provider: answer.provider,
          fellBackFrom: answer.fellBackFrom,
        },
        { status: 200, headers: NO_STORE },
      )
    } catch (error) {
      return aiErrorResponse(req, 'suggest', error)
    }
  },
}
