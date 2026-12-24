import Link from 'next/link'

import { LOCALE_META, type Locale } from '@/i18n/config'
import { type Dictionary, t } from '@/i18n/dictionary'
import type { HappyCustomer } from '@/lib/catalog/types'

import { ResponsiveImage } from './ResponsiveImage'
import { SparkleIcon } from './Sparkles'

const SIZES =
  '(min-width: 1152px) 358px, (min-width: 768px) calc((100vw - 80px) / 3), (min-width: 640px) calc((100vw - 64px) / 2), calc(100vw - 32px)'

/**
 * Photos and comments from customers, on the home page and the product pages. Nothing is
 * rendered without customers. One swipeable row on phones, a grid above; a comment that is
 * not written in the page's language keeps its own language and direction.
 */
export function HappyCustomers({
  customers,
  locale,
  dict,
  headingId,
  currentSlug,
}: {
  customers: readonly HappyCustomer[]
  locale: Locale
  dict: Dictionary
  headingId: string
  /** On a product page: its own customers are labelled instead of linking to the same page. */
  currentSlug?: string
}) {
  if (customers.length === 0) {
    return null
  }
  const one = customers.length === 1
  const columns = one
    ? 'sm:max-w-sm sm:grid-cols-1'
    : customers.length === 2
      ? 'sm:max-w-3xl sm:grid-cols-2'
      : 'sm:grid-cols-2 md:grid-cols-3'
  return (
    <section aria-labelledby={headingId} data-testid="happy-customers">
      <h2 id={headingId} className="section-title flex items-center gap-2">
        <SparkleIcon className="h-5 w-5 text-accent-muted" />
        {dict.customers.heading}
      </h2>
      <p className="mt-2 max-w-prose text-ink-soft">{dict.customers.intro}</p>
      {/* Focusable, so the row can be scrolled with a keyboard too. */}
      <ul
        role="list"
        tabIndex={0}
        aria-labelledby={headingId}
        className={`customer-list -mx-4 mt-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pt-1 pb-3 sm:mx-0 sm:grid sm:overflow-visible sm:px-0 sm:pb-0 ${columns}`}
      >
        {customers.map((customer) => (
          <li
            key={customer.id}
            className={`flex shrink-0 snap-start sm:w-auto ${one ? 'w-full' : 'w-[82%]'}`}
          >
            <CustomerCard
              customer={customer}
              locale={locale}
              dict={dict}
              currentSlug={currentSlug}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

function CustomerCard({
  customer: { name, comment, photo, piece },
  locale,
  dict,
  currentSlug,
}: {
  customer: HappyCustomer
  locale: Locale
  dict: Dictionary
  currentSlug?: string
}) {
  const labels = dict.customers
  return (
    <figure className="card flex w-full flex-col overflow-hidden">
      {photo ? (
        // Without any text the photo fills the card, however tall its neighbours are.
        <div className={`aspect-square w-full bg-white ${comment || name || piece ? '' : 'grow'}`}>
          <ResponsiveImage
            image={{
              ...photo,
              alt: photo.alt || (name ? t(labels.photoFrom, { name }) : labels.photo),
            }}
            sizes={SIZES}
            labels={{ failed: dict.product.photoFailed, retry: dict.product.retryPhoto }}
            backdrop
            className="h-full w-full object-contain"
          />
        </div>
      ) : null}
      {comment && !photo ? <SparkleIcon className="mx-5 mt-5 h-6 w-6 text-accent-muted" /> : null}
      {comment ? (
        <blockquote
          lang={LOCALE_META[comment.locale].htmlLang}
          dir={LOCALE_META[comment.locale].dir}
          className={`prose-plain px-5 pt-4 leading-relaxed text-ink-soft ${
            name || piece ? 'pb-3' : 'pb-5'
          } ${photo ? '' : 'text-lg'}`}
        >
          {comment.text}
        </blockquote>
      ) : null}
      {name || piece ? (
        <figcaption className={`mt-auto px-5 pb-5 text-sm ${comment ? '' : 'pt-4'}`}>
          {name ? (
            <span className="block font-semibold text-heading">
              <bdi>{name}</bdi>
            </span>
          ) : null}
          {piece ? (
            <span className="mt-0.5 block text-ink-muted">
              {piece.slug === currentSlug ? (
                labels.thisPiece
              ) : (
                <>
                  {labels.piece}{' '}
                  <Link href={`/${locale}/products/${piece.slug}`} className="link-plum">
                    {piece.name}
                  </Link>
                </>
              )}
            </span>
          ) : null}
        </figcaption>
      ) : null}
    </figure>
  )
}
