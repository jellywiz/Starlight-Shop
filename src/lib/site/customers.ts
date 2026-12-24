import type { HappyCustomer } from '@/lib/catalog/types'

/** How many happy customers each page shows; "Change order" in the admin decides which. */
export const CUSTOMERS_ON_HOME = 9
export const CUSTOMERS_ON_PRODUCT = 3

/** Customers of this piece first, then the others, each group in the owner's order. */
export function customersForPiece(
  customers: readonly HappyCustomer[],
  slug: string,
  limit = CUSTOMERS_ON_PRODUCT,
): HappyCustomer[] {
  const own = customers.filter((c) => c.piece?.slug === slug)
  const others = customers.filter((c) => c.piece?.slug !== slug)
  return [...own, ...others].slice(0, limit)
}
