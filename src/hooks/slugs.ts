import { randomBytes } from 'node:crypto'

import type { PayloadRequest } from 'payload'

import { slugify } from '@/lib/slug'

/**
 * Web addresses (slugs) are generated, never edited (owner decision, docs/decisions.md):
 * derived from the English name while a record has not gone public yet, then frozen so
 * links already shared keep working. The field is hidden in the admin.
 */

/** A readable fallback address when the English name yields no Latin letters at all. */
export function fallbackSlug(prefix: string): string {
  return `${prefix}-${randomBytes(3).toString('hex')}`
}

/**
 * The address a save should store, or `undefined` to leave the stored one untouched.
 *
 * - `frozen`: the record has gone public before; the stored slug is kept whatever the
 *   client sent.
 * - Otherwise the English name decides: its slug (with a numeric suffix when taken), the
 *   current slug when the name has no Latin letters, or a random fallback when the record
 *   is going public right now and still has no address.
 */
export async function deriveSlug(args: {
  req: PayloadRequest
  collection: 'categories' | 'products'
  englishName: string | null
  currentSlug: unknown
  excludeId: number | string | undefined
  frozen: boolean
  goingPublic: boolean
  fallbackPrefix: string
}): Promise<string | undefined> {
  const { req, collection, englishName, currentSlug, excludeId, frozen, goingPublic } = args
  if (frozen) {
    return undefined
  }
  const current = typeof currentSlug === 'string' && currentSlug ? currentSlug : ''
  const base =
    (englishName ? slugify(englishName) : '') ||
    current ||
    (goingPublic ? fallbackSlug(args.fallbackPrefix) : '')
  if (!base) {
    return undefined
  }
  return uniqueSlug(req, collection, base, excludeId)
}

/** First free variant of `base`: base, base-2, base-3, … (the record itself is ignored). */
export async function uniqueSlug(
  req: PayloadRequest,
  collection: 'categories' | 'products',
  base: string,
  excludeId?: number | string,
): Promise<string> {
  // One prefix query inside the current transaction instead of up to 98 sequential checks
  // (P2-11, P3-6). `base` is already ASCII `[a-z0-9-]+`, so `like` needs no escaping.
  const existing = await req.payload.find({
    collection,
    where: {
      and: [
        { slug: { like: base } },
        ...(excludeId !== undefined ? [{ id: { not_equals: excludeId } }] : []),
      ],
    },
    depth: 0,
    limit: 0,
    pagination: false,
    select: { slug: true },
    // Products: unpublished drafts hold addresses too.
    draft: collection === 'products',
    overrideAccess: true,
    req,
  })
  const taken = new Set(
    existing.docs
      .map((doc) => (typeof doc.slug === 'string' ? doc.slug : null))
      .filter((s): s is string => s !== null),
  )
  if (!taken.has(base)) {
    return base
  }
  for (let i = 2; i < 1000; i += 1) {
    const candidate = `${base}-${i}`
    if (!taken.has(candidate)) {
      return candidate
    }
  }
  return `${base}-${Date.now()}`
}
