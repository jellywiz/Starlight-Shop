import type { Locale } from '@/i18n/config'

/** One responsive image with pregenerated variants (spec section 11). */
export type PublicImage = {
  /** URL of the largest variant that is not larger than 1280px, falling back to the original. */
  src: string
  width: number
  height: number
  alt: string
  /** Candidates for srcset, ascending by width. */
  sources: { url: string; width: number }[]
  /** Tiny blurred stand-in (data URL) painted in the frame until the photo arrives. */
  placeholder?: string
}

export type PublicCategory = {
  name: string
  slug: string
}

/** Card item returned by listProducts and /api/catalog (spec section 10). */
export type CatalogItem = {
  id: number
  slug: string
  name: string
  category: PublicCategory
  priceIqd: number
  /** The price before the sale, shown crossed out; null when the piece is not on sale. */
  oldPriceIqd: number | null
  currency: 'IQD'
  isAvailable: boolean
  /** Published within the last NEW_FOR_DAYS days (the "New" badge on cards). */
  isNew: boolean
  cover: PublicImage | null
  /** The second photo, shown when a mouse rests on the card (U13). */
  hoverPhoto: PublicImage | null
}

/** Optional details listed on the product page (U8); null when not filled. */
export type ProductDetails = {
  material: string | null
  colour: string | null
  size: string | null
  madeToOrder: boolean
}

export type ProductDetail = CatalogItem & {
  details: ProductDetails
  description: string
  photos: PublicImage[]
  publishedAt: string | null
  updatedAt: string
}

export type CatalogResult = {
  items: CatalogItem[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export type FilterOption = {
  slug: string
  name: string
}

/** Categories offered in navigation and filters: active AND with a published product. */
export type CatalogFilters = {
  categories: FilterOption[]
  /** At least one published piece is on sale, so the "On sale" filter is worth offering. */
  hasSale: boolean
}

/** A section the owner made ("Valentine") with its published pieces, in the owner's order. */
export type PublicSection = {
  id: number
  name: string
  /** Last part of its page's address (src/lib/site/sections.ts), the same in every language. */
  address: string
  items: CatalogItem[]
}

/** Public delivery city record (spec section 8 and 10). */
export type DeliveryCity = {
  id: number
  name: string
  feeIqd: number
  currency: 'IQD'
}

/** A happy customer: a photo, a comment or both, plus what the owner chose to add. */
export type HappyCustomer = {
  id: number
  name: string | null
  /** In the page's language when written, else as the customer wrote it. */
  comment: { text: string; locale: Locale } | null
  /** `alt` is empty when the photo has no description of its own. */
  photo: PublicImage | null
  /** The piece they bought, while it is on the site. */
  piece: { slug: string; name: string } | null
}

export type LocalizedName = Record<Locale, string>

/** Digest of CatalogUnavailableError as the client error boundary receives it. */
export const CATALOG_UNAVAILABLE_DIGEST = 'CATALOG_UNAVAILABLE'

/**
 * Thrown when the database or storage dependency is unavailable (HTTP 503). Next.js strips
 * server errors before they reach the browser but keeps a `digest`, so the site's error
 * boundary can still tell an outage from any other failure.
 */
export class CatalogUnavailableError extends Error {
  readonly code = 'CATALOG_UNAVAILABLE' as const
  readonly digest = CATALOG_UNAVAILABLE_DIGEST

  constructor(cause?: unknown) {
    super('Catalog unavailable')
    this.name = 'CatalogUnavailableError'
    this.cause = cause
  }
}

/**
 * Thrown when a category filter names a category that is missing or inactive (HTTP 400,
 * spec sections 3 and 10). The UI shows a translated state with a Clear category action
 * instead of silently listing unrelated products.
 */
export class CategoryUnavailableError extends Error {
  readonly code = 'CATEGORY_UNAVAILABLE' as const

  constructor(readonly slug: string) {
    super(`Category unavailable: ${slug}`)
    this.name = 'CategoryUnavailableError'
  }
}
