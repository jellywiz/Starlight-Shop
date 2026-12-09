import type { Payload } from 'payload'

/**
 * "Most asked about" on the admin home: how often each piece's "Enquire on Instagram"
 * was tapped, counted per piece per day. Anonymous by design: no cookies, no IP address
 * and nothing about the visitor is stored, only "piece X, day Y, N taps". A browser counts
 * a piece at most once a day (remembered in its own storage), so the numbers mean "people
 * who asked" rather than "taps". Not exact (anyone can send the request, and a visitor
 * with storage cleared counts again); good enough to see what is popular.
 */
export const ENQUIRY_TAPS_SLUG = 'enquiry-taps'

/** How far back the admin home looks. */
export const MOST_ASKED_DAYS = 30
/** How many pieces it lists. */
export const MOST_ASKED_SHOWN = 5

/** The day in Iraq (UTC+3, no daylight saving), as 2026-12-07. */
export function enquiryDay(now: Date = new Date()): string {
  return new Date(now.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

export function daysAgo(days: number, now: Date = new Date()): string {
  return enquiryDay(new Date(now.getTime() - days * 24 * 60 * 60 * 1000))
}

/** One row per piece and day. */
export const enquiryKey = (productId: number | string, day: string) => `${productId}:${day}`

/** Adds one to today's count for the piece (creating the row on its first tap of the day). */
export async function recordEnquiry(payload: Payload, productId: number, day = enquiryDay()) {
  const key = enquiryKey(productId, day)
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const found = await payload.find({
      collection: ENQUIRY_TAPS_SLUG,
      where: { key: { equals: key } },
      limit: 1,
      depth: 0,
      pagination: false,
      overrideAccess: true,
    })
    const row = found.docs[0]
    if (row) {
      await payload.update({
        collection: ENQUIRY_TAPS_SLUG,
        id: row.id,
        data: { count: (row.count ?? 0) + 1 },
        depth: 0,
        overrideAccess: true,
      })
      return
    }
    try {
      await payload.create({
        collection: ENQUIRY_TAPS_SLUG,
        data: { key, product: productId, day, count: 1 },
        depth: 0,
        overrideAccess: true,
      })
      return
    } catch (error) {
      // Two taps at the same moment: the other one created the row; add to it instead.
      if (attempt > 0) {
        throw error
      }
    }
  }
}

export type EnquiryRow = {
  product?: number | string | { id: number | string } | null
  count?: number | null
}

/** Total per piece, most asked first (ties: the lower id, i.e. the older piece, last). */
export function totalsByProduct(rows: EnquiryRow[]): { id: string; count: number }[] {
  const totals = new Map<string, number>()
  for (const row of rows) {
    const product = row.product
    const id = product && typeof product === 'object' ? product.id : product
    if (id === null || id === undefined || !row.count) {
      continue
    }
    totals.set(String(id), (totals.get(String(id)) ?? 0) + row.count)
  }
  return [...totals.entries()]
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => b.count - a.count || Number(b.id) - Number(a.id))
}
