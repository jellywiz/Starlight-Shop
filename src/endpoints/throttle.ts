import type { PayloadRequest } from 'payload'

/**
 * Lightweight, best-effort request throttle per server instance (spec section 10:
 * rate-limited requests return 429). Platform-level limits, where available, are the
 * real protection; this only smooths bursts from one client.
 */
const WINDOW_MS = 60_000
const MAX_PER_WINDOW = 120

/** The client's address as Netlify (or a local proxy) reports it. */
export function clientKey(headers: Headers): string {
  return (
    headers.get('x-nf-client-connection-ip') ??
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'anonymous'
  )
}

/**
 * A fixed-window counter per client key, kept in this server instance's memory. Returns a
 * function that counts one request and says whether the client is over the limit.
 */
export function createThrottle(max: number, windowMs = WINDOW_MS): (key: string) => boolean {
  const buckets = new Map<string, { count: number; reset: number }>()
  return (key) => {
    const now = Date.now()
    const bucket = buckets.get(key)
    if (!bucket || bucket.reset < now) {
      buckets.set(key, { count: 1, reset: now + windowMs })
      if (buckets.size > 5000) {
        for (const [k, v] of buckets) {
          if (v.reset < now) {
            buckets.delete(k)
          }
        }
      }
      return false
    }
    bucket.count += 1
    return bucket.count > max
  }
}

const catalogThrottle = createThrottle(MAX_PER_WINDOW)

/** The public catalogue endpoints' shared limit: 120 requests a minute per client. */
export function throttled(req: PayloadRequest): boolean {
  return catalogThrottle(clientKey(req.headers))
}

export const NO_STORE = {
  'Cache-Control': 'no-store',
  'Content-Type': 'application/json; charset=utf-8',
}

export function rateLimitedResponse(): Response {
  return Response.json(
    {
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please wait a moment and try again.',
      },
    },
    { status: 429, headers: { ...NO_STORE, 'Retry-After': '30' } },
  )
}

export function unavailableResponse(instagramUrl: string): Response {
  return Response.json(
    {
      error: {
        code: 'CATALOG_UNAVAILABLE',
        message: 'The catalog is temporarily unavailable. Please try again in a few minutes.',
        contact: { instagram: instagramUrl },
      },
    },
    { status: 503, headers: { ...NO_STORE, 'Retry-After': '120' } },
  )
}
