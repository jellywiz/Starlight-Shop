import { type AdminLanguage, adminCount } from '@/i18n/admin'
import { createHmac } from 'node:crypto'

import type { Payload, PayloadRequest } from 'payload'

/**
 * Sign-in throttle per network (IP address), shared by every server instance through the
 * `login-throttle` table (src/collections/LoginThrottle.ts).
 *
 * Payload's own lockout counts failures per ACCOUNT, so anyone who knows the owner's email
 * could keep her locked out by typing wrong passwords. Here the limit is per network: a
 * stranger's attempts block only the stranger's network, and the owner signs in from hers.
 * Payload's account lockout stays as a high backstop (src/collections/Users.ts).
 *
 * Every attempt counts; a successful sign-in clears its network's count, so the owner
 * mistyping a few times is never a problem.
 */
export const LOGIN_WINDOW_MS = 15 * 60 * 1000
export const MAX_LOGIN_ATTEMPTS_PER_NETWORK = 10

export const LOGIN_THROTTLE_SLUG = 'login-throttle'

/** Netlify sets x-nf-client-connection-ip itself; x-forwarded-for is the fallback elsewhere. */
export function clientAddress(headers: Headers): string {
  return (
    headers.get('x-nf-client-connection-ip')?.trim() ||
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  )
}

/** Keyed hash of the address: raw IP addresses are never stored. */
export function networkKey(address: string, secret: string): string {
  return createHmac('sha256', secret).update(`login-throttle:${address}`).digest('hex').slice(0, 40)
}

export type ThrottleRecord = { attempts: number; windowStart: string }

export type ThrottleDecision =
  { blocked: true; retryAfterMs: number } | { blocked: false; next: ThrottleRecord }

/** Pure decision: block, or record this attempt (new window when the old one expired). */
export function decide(record: ThrottleRecord | null, now: number): ThrottleDecision {
  const start = record ? Date.parse(record.windowStart) : NaN
  const windowOpen = Number.isFinite(start) && now - start < LOGIN_WINDOW_MS
  if (!record || !windowOpen) {
    return { blocked: false, next: { attempts: 1, windowStart: new Date(now).toISOString() } }
  }
  if (record.attempts >= MAX_LOGIN_ATTEMPTS_PER_NETWORK) {
    return { blocked: true, retryAfterMs: start + LOGIN_WINDOW_MS - now }
  }
  return {
    blocked: false,
    next: { attempts: record.attempts + 1, windowStart: record.windowStart },
  }
}

/**
 * Called before every sign-in. Returns the wait in ms when this network is blocked,
 * otherwise records the attempt and returns null. Uses its own database calls (no `req`)
 * so the count survives the failed sign-in's rolled-back transaction.
 */
export async function registerLoginAttempt(req: PayloadRequest): Promise<number | null> {
  const payload = req.payload
  const key = networkKey(clientAddress(req.headers), payload.secret)
  const now = Date.now()
  const found = await payload.find({
    collection: LOGIN_THROTTLE_SLUG,
    where: { key: { equals: key } },
    limit: 1,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  const existing = found.docs[0]
  const decision = decide(
    existing ? { attempts: existing.attempts, windowStart: existing.windowStart } : null,
    now,
  )
  if (decision.blocked) {
    return decision.retryAfterMs
  }
  if (existing) {
    await payload.update({
      collection: LOGIN_THROTTLE_SLUG,
      id: existing.id,
      data: decision.next,
      depth: 0,
      overrideAccess: true,
    })
  } else {
    await payload.create({
      collection: LOGIN_THROTTLE_SLUG,
      data: { key, ...decision.next },
      depth: 0,
      overrideAccess: true,
    })
    await pruneExpired(payload, now)
  }
  return null
}

/**
 * Other limits share the same table (no new table, no migration): "reset emails per
 * address", "enquiries per network" and so on. Their keys start with the scope name and a
 * colon (`reset-email:<hash>`), which login keys never contain, so each kind is pruned by its
 * own window. The window is at most LONGEST_LIMIT_WINDOW_MS.
 */
export const LONGEST_LIMIT_WINDOW_MS = 24 * 60 * 60 * 1000

export function limitKey(scope: string, id: string, secret: string): string {
  return `${scope}:${createHmac('sha256', secret).update(`${scope}:${id}`).digest('hex').slice(0, 40)}`
}

/**
 * How many of `amount` uses are allowed now (0 to `amount`), and records them. For
 * example `takeAllowance(payload, 'reset-email', email, { max: 3, windowMs: HOUR })`
 * returns 1 for the first three emails to an address in an hour, then 0. Fails closed: if
 * the count cannot be read or written, nothing is allowed.
 */
export async function takeAllowance(
  payload: Payload,
  scope: string,
  id: string,
  { max, windowMs, amount = 1 }: { max: number; windowMs: number; amount?: number },
): Promise<number> {
  const key = limitKey(scope, id, payload.secret)
  const now = Date.now()
  try {
    const found = await payload.find({
      collection: LOGIN_THROTTLE_SLUG,
      where: { key: { equals: key } },
      limit: 1,
      depth: 0,
      pagination: false,
      overrideAccess: true,
    })
    const existing = found.docs[0]
    const start = existing ? Date.parse(existing.windowStart) : NaN
    const windowOpen = Number.isFinite(start) && now - start < windowMs
    const used = existing && windowOpen ? existing.attempts : 0
    const allowed = Math.max(0, Math.min(amount, max - used))
    if (allowed === 0) {
      return 0
    }
    const next = {
      attempts: used + allowed,
      windowStart: windowOpen ? existing!.windowStart : new Date(now).toISOString(),
    }
    if (existing) {
      await payload.update({
        collection: LOGIN_THROTTLE_SLUG,
        id: existing.id,
        data: next,
        depth: 0,
        overrideAccess: true,
      })
    } else {
      await payload.create({
        collection: LOGIN_THROTTLE_SLUG,
        data: { key, ...next },
        depth: 0,
        overrideAccess: true,
      })
      await pruneExpired(payload, now)
    }
    return allowed
  } catch (error) {
    payload.logger.warn(`[limit] ${scope}: not counted, refused: ${String(error)}`)
    return 0
  }
}

/** A successful sign-in clears its network's count. */
export async function clearLoginAttempts(req: PayloadRequest): Promise<void> {
  const payload = req.payload
  await payload.delete({
    collection: LOGIN_THROTTLE_SLUG,
    where: { key: { equals: networkKey(clientAddress(req.headers), payload.secret) } },
    overrideAccess: true,
  })
}

/**
 * Keeps the table tiny: sign-in rows whose 15-minute window ended, and other limits' rows
 * older than the longest window (takeAllowance).
 */
async function pruneExpired(payload: Payload, now: number): Promise<void> {
  await payload.delete({
    collection: LOGIN_THROTTLE_SLUG,
    where: {
      or: [
        {
          and: [
            { windowStart: { less_than: new Date(now - LOGIN_WINDOW_MS).toISOString() } },
            { key: { not_like: ':' } },
          ],
        },
        {
          windowStart: {
            less_than: new Date(now - LONGEST_LIMIT_WINDOW_MS).toISOString(),
          },
        },
      ],
    },
    overrideAccess: true,
  })
}

export function blockedMessage(retryAfterMs: number, lang: AdminLanguage = 'en'): string {
  const minutes = Math.max(1, Math.ceil(retryAfterMs / 60_000))
  return adminCount(lang, 'users.error.throttled', minutes)
}
