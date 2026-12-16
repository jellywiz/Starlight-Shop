'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'

import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionary'
import type { CatalogItem } from '@/lib/catalog/types'
import {
  DISPLAY_RECENTLY_VIEWED,
  readRecentlyViewed,
  recordRecentlyViewed,
  serverRecentlyViewed,
  subscribeRecentlyViewed,
} from '@/lib/site/recently-viewed'

import { ProductGrid } from './ProductGrid'

type Loaded = { key: string; items: CatalogItem[] }

/**
 * A quiet "Recently viewed" row below "More from this category" on product pages.
 * Records the current slug in sessionStorage and fetches up to 4 previously viewed
 * pieces via `/api/favourites`. Renders nothing when empty, loading, or unavailable.
 */
export function RecentlyViewed({
  currentSlug,
  locale,
  dict,
}: {
  currentSlug: string
  locale: Locale
  dict: Dictionary
}) {
  const slugs = useSyncExternalStore(
    subscribeRecentlyViewed,
    readRecentlyViewed,
    serverRecentlyViewed,
  )
  const otherSlugs = slugs
    .filter((slug) => slug !== currentSlug)
    .slice(0, DISPLAY_RECENTLY_VIEWED)
  const key = otherSlugs.join(',')
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  useEffect(() => {
    recordRecentlyViewed(currentSlug)
  }, [currentSlug])

  useEffect(() => {
    if (key === '') {
      return
    }
    const abort = new AbortController()
    const params = new URLSearchParams({ locale, slugs: key })
    fetch(`/api/favourites?${params}`, { signal: abort.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`recent ${response.status}`)
        }
        return response.json() as Promise<{ items: CatalogItem[] }>
      })
      .then(
        (body) => setLoaded({ key, items: body.items }),
        () => {
          // Progressive enhancement: never show an error banner for recent items.
        },
      )
    return () => abort.abort()
  }, [key, locale])

  if (key === '' || !loaded || loaded.key !== key || loaded.items.length === 0) {
    return null
  }

  return (
    <section aria-labelledby="product-recently-viewed">
      <h2 id="product-recently-viewed" className="section-title">
        {dict.product.recentlyViewed}
      </h2>
      <div className="mt-5">
        <ProductGrid items={loaded.items} locale={locale} dict={dict} />
      </div>
    </section>
  )
}
