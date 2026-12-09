import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionary'
import { canonicalProductUrl, canonicalUrl } from '@/lib/catalog/links'
import { catalogPath } from '@/lib/catalog/params'
import type { ProductDetail } from '@/lib/catalog/types'
import { siteUrl } from '@/lib/env'

const SCHEMA = 'https://schema.org/'

/**
 * Sold out, made after ordering, or ready now; matches the badge on the page. Google does
 * not accept schema.org's `MadeToOrder`, so a made-to-order piece is `BackOrder`: it can be
 * ordered now and arrives later.
 */
function availability(product: ProductDetail): string {
  if (!product.isAvailable) {
    return `${SCHEMA}OutOfStock`
  }
  return product.details.madeToOrder ? `${SCHEMA}BackOrder` : `${SCHEMA}InStock`
}

/**
 * Product structured data, so search results can show the price and whether the piece is
 * available (P2-5). Only what the page itself shows: no brand, SKU, model or ratings.
 * The offer is left out when there is no price to show.
 */
export function productJsonLd(product: ProductDetail, locale: Locale) {
  const url = canonicalProductUrl(locale, product.slug)
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    category: product.category.name,
    image: product.photos.map((p) => p.src),
    description: product.description,
    url,
    ...(product.priceIqd > 0
      ? {
          offers: {
            '@type': 'Offer',
            url,
            price: product.priceIqd,
            priceCurrency: product.currency,
            availability: availability(product),
            itemCondition: `${SCHEMA}NewCondition`,
          },
        }
      : {}),
  }
}

/** The breadcrumb shown above the product: home, all products, the product's category. */
export function productBreadcrumbJsonLd(product: ProductDetail, locale: Locale, dict: Dictionary) {
  const trail = [
    { name: dict.nav.home, item: canonicalUrl(locale) },
    { name: dict.nav.products, item: canonicalUrl(locale, 'products') },
    {
      name: product.category.name,
      item: `${siteUrl()}${catalogPath(locale, { category: product.category.slug })}`,
    },
    { name: product.name, item: canonicalProductUrl(locale, product.slug) },
  ]
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((step, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      ...step,
    })),
  }
}
