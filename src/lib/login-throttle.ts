import { type AdminLanguage, adminCount } from '@/i18n/admin'
import { SCHEMA_NAME } from '@/lib/db'
import { createHmac } from 'node:crypto'

import { sql } from '@payloadcms/db-postgres'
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

const TABLE = sql`${sql.identifier(SCHEMA_NAME)}.${sql.identifier('login_throttle')}`

/**
 * Takes up to `amount` uses of a limit and returns how many were granted (0 when it is
 * used up). One SQL statement reads and writes the count, so requests arriving at the same
 * moment, on any server instance, queue on the row and can never pass `max` together.
 *
 * The last grant may be smaller than `amount`; the stored count still grows by the full
 * `amount`, which is how the old count is known from the new one. Any stored count of `max`
 * or more means "used up".
 *
 * Runs on its own connection (no `req`), so the count survives a failed sign-in's
 * rolled-back transaction.
 */
async function takeUses(
  payload: Payload,
  key: string,
  { max, windowMs, amount }: { max: number; windowMs: number; amount: number },
  now: number,
): Promise<number> {
  if (amount <= 0 || max <= 0) {
    return 0
  }
  const start = new Date(now).toISOString()
  const windowOpen = sql`t."window_start" > ${new Date(now - windowMs).toISOString()}::timestamptz`
  const { rows } = await payload.db.drizzle.execute<{ attempts: number; inserted: boolean }>(sql`
    INSERT INTO ${TABLE} AS t ("key", "attempts", "window_start")
    VALUES (${key}, ${amount}::int, ${start}::timestamptz)
    ON CONFLICT ("key") DO UPDATE SET
      "attempts" = CASE WHEN ${windowOpen} THEN t."attempts" ELSE 0 END + ${amount}::int,
      "window_start" = CASE WHEN ${windowOpen} THEN t."window_start" ELSE excluded."window_start" END,
      "updated_at" = now()
    WHERE NOT (${windowOpen}) OR t."attempts" < ${max}::int
    RETURNING t."attempts"::int AS "attempts", (t.xmax = 0) AS "inserted"
  `)
  const row = rows[0]
  if (!row) {
    return 0
  }
  if (row.inserted) {
    await pruneExpired(payload, now)
  }
  return Math.min(amount, max - (row.attempts - amount))
}

/**
 * Called before every sign-in. Returns the wait in ms when this network is blocked,
 * otherwise records the attempt and returns null.
 */
export async function registerLoginAttempt(req: PayloadRequest): Promise<number | null> {
  const payload = req.payload
  const key = networkKey(clientAddress(req.headers), payload.secret)
  const now = Date.now()
  const granted = await takeUses(
    payload,
    key,
    { max: MAX_LOGIN_ATTEMPTS_PER_NETWORK, windowMs: LOGIN_WINDOW_MS, amount: 1 },
    now,
  )
  if (granted > 0) {
    return null
  }
  // Only for the message: how long until the window ends.
  const found = await payload.find({
    collection: LOGIN_THROTTLE_SLUG,
    where: { key: { equals: key } },
    limit: 1,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  const start = found.docs[0] ? Date.parse(found.docs[0].windowStart) : now
  return Math.min(LOGIN_WINDOW_MS, Math.max(1, start + LOGIN_WINDOW_MS - now))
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
  try {
    const key = limitKey(scope, id, payload.secret)
    return await takeUses(payload, key, { max, windowMs, amount }, Date.now())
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
 * older than the longest window (takeAllowance). One statement, so a row that another
 * request renews at the same moment is kept.
 */
async function pruneExpired(payload: Payload, now: number): Promise<void> {
  await payload.db.drizzle.execute(sql`
    DELETE FROM ${TABLE}
    WHERE "window_start" < ${new Date(now - LONGEST_LIMIT_WINDOW_MS).toISOString()}::timestamptz
      OR ("window_start" < ${new Date(now - LOGIN_WINDOW_MS).toISOString()}::timestamptz
        AND "key" NOT LIKE '%:%')
  `)
}

export function blockedMessage(retryAfterMs: number, lang: AdminLanguage = 'en'): string {
  const minutes = Math.max(1, Math.ceil(retryAfterMs / 60_000))
  return adminCount(lang, 'users.error.throttled', minutes)
}
