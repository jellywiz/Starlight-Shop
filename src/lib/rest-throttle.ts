import { getPayload } from 'payload'

import { isOwnerUser } from '@/access'
import { clientKey, createThrottle, rateLimitedResponse } from '@/endpoints/throttle'

/**
 * Rate limit for everything under /api that is not the signed-in owner (P2-12): 60
 * requests a minute per client, best effort per server instance like the catalogue's
 * limit (the free hosting plan has no platform rate limiting, docs/decisions.md).
 *
 * Not counted here:
 *  - the public catalogue endpoints, which have their own, higher limit;
 *  - photo files (`/api/<collection>/file/…`), which a page loads many at once when
 *    photos are stored on disk (development and tests; production uses the bucket);
 *  - the owner, so the admin never slows down.
 */
export const PUBLIC_API_MAX_PER_MINUTE = 60

const OWN_LIMIT = new Set(['/api/catalog', '/api/favourites', '/api/delivery-cities'])

export function countsTowardsApiLimit(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, '')
  if (OWN_LIMIT.has(path)) {
    return false
  }
  return !/^\/api\/[^/]+\/file\//.test(path)
}

function carriesSession(headers: Headers): boolean {
  return (
    Boolean(headers.get('authorization')) ||
    /(?:^|;\s*)payload-token=/.test(headers.get('cookie') ?? '')
  )
}

async function isOwnerRequest(headers: Headers): Promise<boolean> {
  if (!carriesSession(headers)) {
    return false
  }
  try {
    // Loaded here, not at the top, so the path rules can be tested without a database.
    const { default: config } = await import('@payload-config')
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers })
    return isOwnerUser(user)
  } catch {
    return false
  }
}

const apiThrottle = createThrottle(PUBLIC_API_MAX_PER_MINUTE)

type RestHandler<C> = (request: Request, context: C) => Promise<Response>

/** Wraps one of Payload's REST route handlers with the limit above. */
export function withApiRateLimit<C>(handler: RestHandler<C>): RestHandler<C> {
  return async (request, context) => {
    const { pathname } = new URL(request.url)
    if (countsTowardsApiLimit(pathname) && !(await isOwnerRequest(request.headers))) {
      if (apiThrottle(clientKey(request.headers))) {
        return rateLimitedResponse()
      }
    }
    return handler(request, context)
  }
}
