import Link from 'next/link'
import { ViewTransition } from 'react'

import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionary'
import type { CatalogItem } from '@/lib/catalog/types'
import { photoTransitionName } from '@/lib/site/transitions'

import { AvailabilityBadge } from './AvailabilityBadge'
import { FavouriteButton } from './FavouriteButton'
import { LinkSpinner } from './LinkPending'
import { Price } from './Price'
import { ResponsiveImage } from './ResponsiveImage'

/**
 * Catalogue card: an upright 4:5 photo frame, the photo shown whole (contain) over a soft
 * blurred copy of itself, then category, name and dinar price. Pieces published in the last
 * three weeks carry "New" on the photo and pieces on sale "On sale"; an unavailable piece is faded and labelled
 * "Unavailable" (available is the normal case, so it needs no label; U12). With a mouse, the
 * second photo fades in while the pointer rests on the card (U13). No delivery fee
 * or total is ever shown inside a card (spec section 2).
 */
export function ProductCard({
  item,
  locale,
  dict,
  priority = false,
  sizes,
  headingLevel = 'h3',
}: {
  item: CatalogItem
  locale: Locale
  dict: Dictionary
  priority?: boolean
  sizes: string
  headingLevel?: 'h2' | 'h3'
}) {
  const href = `/${locale}/products/${item.slug}`
  const Heading = headingLevel
  // Avoid repeating the product name as image alt text when the card heading already names it.
  const coverImage = item.cover
    ? {
        ...item.cover,
        alt: item.cover.alt.trim() === item.name.trim() ? '' : item.cover.alt,
      }
    : null
  return (
    <article
      className={`product-card card card-hover group flex h-full flex-col overflow-hidden${
        item.isAvailable ? '' : ' product-card--unavailable'
      }`}
    >
      {/* The photo's link is an overlay rather than a wrapper, so the "try again" button
          shown when a photo fails is never nested inside a link. */}
      <div className="relative bg-white">
        <ViewTransition
          name={photoTransitionName(item.slug)}
          share="vt-photo"
          enter="none"
          exit="none"
          update="none"
        >
          <div className="aspect-[4/5] w-full">
            {coverImage ? (
              <ResponsiveImage
                image={coverImage}
                sizes={sizes}
                labels={{ failed: dict.product.photoFailed, retry: dict.product.retryPhoto }}
                priority={priority}
                backdrop
                className="h-full w-full object-contain transition-transform duration-300 motion-safe:group-hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-surface-2 text-sm text-ink-muted">
                {dict.product.noPhoto}
              </div>
            )}
          </div>
        </ViewTransition>
        {/* Only where there is a mouse (not displayed on touch screens, so never loaded
            there), and decorative: the product page lists every photo. */}
        {item.cover && item.hoverPhoto ? (
          <div aria-hidden="true" className="card-hover-photo absolute inset-0">
            <ResponsiveImage
              image={{ ...item.hoverPhoto, alt: '' }}
              sizes={sizes}
              labels={{ failed: dict.product.photoFailed, retry: dict.product.retryPhoto }}
              backdrop
              compact
              className="h-full w-full object-contain"
            />
          </div>
        ) : null}
        {item.isAvailable && (item.isNew || item.oldPriceIqd !== null) ? (
          <span className="pointer-events-none absolute start-2 top-2 flex flex-col items-start gap-1">
            {item.oldPriceIqd !== null ? (
              <span className="badge-sale">{dict.common.onSale}</span>
            ) : null}
            {item.isNew ? <span className="badge-new">{dict.common.newPiece}</span> : null}
          </span>
        ) : null}
        <Link href={href} className="absolute inset-0" tabIndex={-1} aria-hidden="true">
          <LinkSpinner />
        </Link>
        {/* After the photo's link, so it sits above it and stays tappable (U14). */}
        <FavouriteButton
          slug={item.slug}
          name={item.name}
          labels={{ save: dict.favourites.save, saved: dict.favourites.saved }}
          variant="card"
        />
      </div>
      <div className="flex flex-1 flex-col gap-1 border-t border-line-soft p-3 sm:p-4">
        <p className="text-xs font-medium tracking-wide text-accent-soft uppercase">
          {item.category.name}
        </p>
        <Heading className="text-base font-semibold leading-snug">
          <Link href={href} className="hover:text-accent focus-visible:underline">
            {item.name}
          </Link>
        </Heading>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
          <Price
            amount={item.priceIqd}
            oldAmount={item.oldPriceIqd}
            dict={dict}
            className="text-lg text-heading"
          />
          {item.isAvailable ? null : <AvailabilityBadge available={false} dict={dict} />}
        </div>
      </div>
    </article>
  )
}
