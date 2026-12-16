import type { PayloadRequest } from 'payload'
import { APIError } from 'payload'

import { adminCount, adminText, requestLanguage } from '@/i18n/admin'

/**
 * Integrity guards for categories (spec section 6):
 *  - a category referenced by ANY product (draft or published) cannot be deleted: the
 *    owner sees the affected product count and must reassign those products first;
 *  - a category referenced by a PUBLISHED product cannot be deactivated (drafts may keep
 *    referencing it, but they cannot be published until they get an active category).
 * Products are never cascade-deleted or silently moved to another category.
 */
export async function countProductsReferencing(
  req: PayloadRequest,
  id: number | string,
  options: { publishedOnly: boolean },
): Promise<{ total: number; examples: string[] }> {
  const result = await req.payload.find({
    collection: 'products',
    where: options.publishedOnly
      ? { and: [{ category: { equals: id } }, { _status: { equals: 'published' } }] }
      : { category: { equals: id } },
    depth: 0,
    limit: 3,
    overrideAccess: true,
    draft: !options.publishedOnly,
    req,
  })
  return {
    total: result.totalDocs,
    examples: result.docs.map((d) => d.adminTitle || d.slug || `id ${d.id}`),
  }
}

export async function assertCategoryDeletable(
  req: PayloadRequest,
  id: number | string,
): Promise<void> {
  const { total, examples } = await countProductsReferencing(req, id, { publishedOnly: false })
  if (total > 0) {
    const lang = requestLanguage(req)
    throw new APIError(
      adminCount(lang, 'categories.error.inUse', total, {
        examples: examples.join(adminText(lang, 'common.listSeparator')),
      }),
      400,
      undefined,
      true,
    )
  }
}

export async function assertCategoryDeactivatable(
  req: PayloadRequest,
  id: number | string,
): Promise<void> {
  const { total, examples } = await countProductsReferencing(req, id, { publishedOnly: true })
  if (total > 0) {
    const lang = requestLanguage(req)
    throw new APIError(
      adminCount(lang, 'categories.error.published', total, {
        examples: examples.join(adminText(lang, 'common.listSeparator')),
      }),
      400,
      undefined,
      true,
    )
  }
}
