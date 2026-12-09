'use client'

import Link from 'next/link'
import { useSyncExternalStore } from 'react'

import type { Locale } from '@/i18n/config'
import { readCatalogueSpot, requestRestore } from '@/lib/site/catalogue-return'

const noSubscribe = () => () => undefined

/**
 * The "Products" link on a piece: returns to the catalogue page the visitor came from in
 * this tab (same filters, sort and page) and scrolls back to where they were. Without
 * JavaScript, or before they have seen the catalogue, it is the full catalogue.
 */
export function BackToCatalogue({
  locale,
  className,
  children,
}: {
  locale: Locale
  className?: string
  children: React.ReactNode
}) {
  const fallback = `/${locale}/products`
  const href = useSyncExternalStore(
    noSubscribe,
    () => readCatalogueSpot(locale)?.url ?? fallback,
    () => fallback,
  )
  return (
    <Link
      href={href}
      className={className}
      // The catalogue scrolls itself back to the saved spot (CatalogueMemory).
      scroll={href === fallback}
      onClick={() => {
        if (href !== fallback) {
          requestRestore(href)
        }
      }}
      data-testid="back-to-catalogue"
    >
      {children}
    </Link>
  )
}
