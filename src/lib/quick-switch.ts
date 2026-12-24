import type { Payload, PayloadRequest } from 'payload'

/** The two yes/no product settings the owner can flip straight from the list (A9). */
export const QUICK_FIELDS = ['isAvailable', 'featured'] as const
export type QuickField = (typeof QUICK_FIELDS)[number]

export function isQuickField(value: unknown): value is QuickField {
  return typeof value === 'string' && (QUICK_FIELDS as readonly string[]).includes(value)
}

/**
 * What the owner edits on the product form; everything else is derived by the hooks. A field
 * missing here would publish its pending draft value with the switch, so add new ones.
 */
const EDITABLE = [
  'name',
  'description',
  'material',
  'colour',
  'size',
  'madeToOrder',
  'category',
  'photos',
  'priceIqd',
  'oldPriceIqd',
  'isAvailable',
  'featured',
] as const

type AnyDoc = Record<string, unknown> & { id: number | string; _status?: string | null }

function editable(doc: AnyDoc): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const key of EDITABLE) {
    if (key in doc) {
      out[key] = doc[key]
    }
  }
  return out
}

export type QuickResult = {
  id: number | string
  field: QuickField
  value: boolean
  /** `live`: the site changed; `draft`: saved in an unpublished product only. */
  where: 'live' | 'draft'
}

/**
 * Sets Available or Featured on one product, as the signed-in owner (access applies).
 *
 * - Not on the site (a draft, or unpublished): saved in the draft.
 * - On the site with no unsaved edits: saved and live at once.
 * - On the site with a newer saved draft: Payload would publish that draft along with the
 *   switch, so the live version is re-saved with only the switch changed, then the draft is
 *   saved again on top of it with the switch too, keeping the owner's pending edits.
 *
 * Runs in the request's transaction (see the endpoint), so either all saves happen or none.
 */
export async function quickSwitchProduct(args: {
  payload: Payload
  req: PayloadRequest
  id: number | string
  field: QuickField
  value: boolean
}): Promise<QuickResult> {
  const { payload, req, id, field, value } = args
  const common = {
    collection: 'products' as const,
    id,
    depth: 0,
    req,
    overrideAccess: false,
  }

  // The products table row is the live version (draft saves only write versions).
  const live = (await payload.findByID({ ...common, draft: false })) as unknown as AnyDoc
  if (live._status !== 'published') {
    await payload.update({ ...common, data: { [field]: value, _status: 'draft' }, draft: true })
    return { id, field, value, where: 'draft' }
  }

  const latest = (await payload.findByID({ ...common, draft: true })) as unknown as AnyDoc
  if (latest._status !== 'draft') {
    await payload.update({ ...common, data: { [field]: value }, draft: false })
    return { id, field, value, where: 'live' }
  }

  await payload.update({
    ...common,
    data: { ...editable(live), [field]: value, _status: 'published' },
    draft: false,
  })
  await payload.update({
    ...common,
    data: { ...editable(latest), [field]: value, _status: 'draft' },
    draft: true,
  })
  return { id, field, value, where: 'live' }
}
