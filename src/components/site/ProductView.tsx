import Link from 'next/link'

import { AvailabilityBadge } from '@/components/site/AvailabilityBadge'
import { BackToCatalogue } from '@/components/site/BackToCatalogue'
import { BeforeYouMessage } from '@/components/site/BeforeYouMessage'
import { CopyButton } from '@/components/site/CopyButton'
import { DeliveryFees } from '@/components/site/DeliveryFees'
import { EnquireLink } from '@/components/site/EnquireLink'
import { HappyCustomers } from '@/components/site/HappyCustomers'
import { FavouriteButton } from '@/components/site/FavouriteButton'
import { Price } from '@/components/site/Price'
import { ProductGallery } from '@/components/site/ProductGallery'
import { RecentlyViewed } from '@/components/site/RecentlyViewed'
import { SparkleIcon } from '@/components/site/Sparkles'
import { StickyEnquire } from '@/components/site/StickyEnquire'
import { ProductGrid } from '@/components/site/ProductGrid'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionary'
import { canonicalProductUrl } from '@/lib/catalog/links'
import { photoTransitionName } from '@/lib/site/transitions'
import { catalogPath } from '@/lib/catalog/params'
import type { CatalogItem, DeliveryCity, HappyCustomer, ProductDetail } from '@/lib/catalog/types'
import { jsonLdScript } from '@/lib/site/metadata'
import { productBreadcrumbJsonLd, productJsonLd } from '@/lib/site/structured-data'
import type { PublicShopSettings } from '@/lib/shop'

/**
 * The product page body (spec section 2), shared by the public page and the owner's
 * preview of the latest saved revision.
 */
export function ProductView({
  product,
  related,
  cities,
  citiesFailed = false,
  customers = [],
  settings,
  locale,
  dict,
  preview,
}: {
  product: ProductDetail
  related: CatalogItem[]
  cities: DeliveryCity[]
  citiesFailed?: boolean
  customers?: HappyCustomer[]
  settings: PublicShopSettings
  locale: Locale
  dict: Dictionary
  preview: boolean
}) {
  const canonical = canonicalProductUrl(locale, product.slug)
  // Optional details (U8), in a fixed order; only what the owner filled is listed.
  const detailRows = [
    { label: dict.product.detailMaterial, value: product.details.material },
    { label: dict.product.detailColour, value: product.details.colour },
    { label: dict.product.detailSize, value: product.details.size },
  ].filter((row): row is { label: string; value: string } => Boolean(row.value))
  return (
    // Bottom padding on small screens makes room for the sticky enquiry bar.
    <article className="flex flex-col gap-10 pb-24 lg:pb-0">
      {preview ? (
        <p
          role="status"
          className="rounded-xl bg-surface-3 px-4 py-2 text-sm font-semibold text-heading ring-1 ring-accent-soft/40 ring-inset"
        >
          Preview — latest saved revision (not necessarily published). Not cached, not indexed.
        </p>
      ) : null}
      <nav aria-label={dict.product.breadcrumb} className="text-sm text-ink-soft">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link
              href={`/${locale}`}
              className="transition-colors hover:text-heading hover:underline"
            >
              {dict.nav.home}
            </Link>
          </li>
          <li aria-hidden="true" className="text-ink-muted">
            <svg
              viewBox="0 0 20 20"
              className="h-4 w-4 fill-none stroke-current stroke-2 rtl:rotate-180"
            >
              <path d="m7.5 5 5 5-5 5" />
            </svg>
          </li>
          <li>
            <BackToCatalogue
              locale={locale}
              className="transition-colors hover:text-heading hover:underline"
            >
              {dict.nav.products}
            </BackToCatalogue>
          </li>
          <li aria-hidden="true" className="text-ink-muted">
            <svg
              viewBox="0 0 20 20"
              className="h-4 w-4 fill-none stroke-current stroke-2 rtl:rotate-180"
            >
              <path d="m7.5 5 5 5-5 5" />
            </svg>
          </li>
          <li>
            <Link
              href={catalogPath(locale, { category: product.category.slug })}
              className="font-medium text-accent transition-colors hover:underline"
            >
              {product.category.name}
            </Link>
          </li>
        </ol>
      </nav>

      {/* The photo gets the larger share on a laptop, and stays in view while the visitor
          reads the details beside it. */}
      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:gap-12">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <ProductGallery
            photos={product.photos}
            dict={dict}
            transitionName={photoTransitionName(product.slug)}
          />
        </div>
        <div className="flex flex-col gap-5">
          <p className="text-sm font-medium tracking-wide text-accent-soft uppercase">
            <Link
              href={catalogPath(locale, { category: product.category.slug })}
              className="hover:underline"
            >
              {product.category.name}
            </Link>
          </p>
          <h1 className="text-2xl font-bold leading-tight text-heading-strong sm:text-4xl">
            {product.name}
          </h1>
          {/* Pricing block: the product price only — never a delivery fee or total. */}
          <div
            data-testid="product-pricing"
            className="panel-lilac flex flex-wrap items-center gap-3 px-5 py-4"
          >
            <Price
              amount={product.priceIqd}
              oldAmount={product.oldPriceIqd}
              dict={dict}
              className="text-3xl text-heading"
            />
            {product.oldPriceIqd !== null ? (
              <span className="badge-sale">{dict.common.onSale}</span>
            ) : null}
            <AvailabilityBadge available={product.isAvailable} dict={dict} />
            {product.details.madeToOrder ? (
              <span className="inline-flex items-center rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-heading ring-1 ring-accent-soft/40 ring-inset">
                {dict.product.madeToOrder}
              </span>
            ) : null}
          </div>
          <div className="flex flex-col gap-4">
            <p className="line-clamp-3 leading-relaxed text-ink-soft">{product.description}</p>
            <a href="#product-description" className="link-plum w-fit text-sm">
              {dict.product.readDescription}
            </a>
            {detailRows.length > 0 || product.details.madeToOrder ? (
              <div className="border-t border-line-soft pt-4" data-testid="product-details">
                <h2 className="flex items-center gap-2 text-base font-semibold text-heading">
                  <SparkleIcon className="h-4 w-4 text-accent-soft" />
                  {dict.product.details}
                </h2>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  {detailRows.map((row) => (
                    <div key={row.label} className="detail-pill">
                      <dt className="text-xs font-medium tracking-wide text-accent-soft uppercase">
                        {row.label}
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-heading">{row.value}</dd>
                    </div>
                  ))}
                  {product.details.madeToOrder ? (
                    <div className="detail-pill sm:col-span-2">
                      <dt className="text-xs font-medium tracking-wide text-accent-soft uppercase">
                        {dict.product.madeToOrder}
                      </dt>
                      <dd className="mt-1 text-sm text-heading">{dict.product.madeToOrderNote}</dd>
                    </div>
                  ) : null}
                </dl>
              </div>
            ) : null}
          </div>
          {/* One action, one short line: the main button copies the link itself, so sharing
              (or, without a share sheet, copying) is a small secondary icon. */}
          <div id="product-actions" className="flex flex-col gap-3">
            <p className="text-sm text-ink-soft">{dict.product.enquiryHint}</p>
            <div className="flex items-start gap-3">
              <EnquireLink
                href={settings.instagramChatUrl}
                label={dict.product.enquire}
                copyValue={canonical}
                copiedLabel={dict.product.enquireCopied}
                failedLabel={dict.product.copyFailed}
                closeLabel={dict.common.close}
                countSlugs={[product.slug]}
                opensInNewTab={dict.common.opensInNewTab}
                className="btn-instagram px-6 py-3 text-base"
                toastPlacement="below"
              />
              <CopyButton
                value={canonical}
                label={dict.product.copyLink}
                copiedLabel={dict.product.linkCopied}
                failedLabel={dict.product.copyFailed}
                className="btn-secondary h-12 w-12 p-0"
                iconOnly
                share={{ label: dict.product.share, title: product.name }}
              />
              <FavouriteButton
                slug={product.slug}
                name={product.name}
                labels={{ save: dict.favourites.save, saved: dict.favourites.saved }}
                variant="page"
              />
            </div>
          </div>
          {/* Delivery fees: separate from the product pricing block and checked inline so a
              visitor never has to leave the piece they are looking at. */}
          <section aria-labelledby="product-delivery-heading" className="card p-4 sm:p-5">
            <h2
              id="product-delivery-heading"
              className="flex items-center gap-2 text-base font-semibold text-heading"
            >
              <SparkleIcon className="h-4 w-4 text-accent-soft" />
              {dict.delivery.heading}
            </h2>
            <DeliveryFees
              locale={locale}
              dict={dict}
              cities={cities}
              loadFailed={citiesFailed}
              instagramUrl={settings.instagramChatUrl}
              syncUrl={false}
              compact
            />
            {/* "Prices are in dinars; delivery is not included" belongs with the fees. */}
            <p className="mt-3 text-xs text-ink-muted">{dict.common.currencyNote}</p>
          </section>
          <BeforeYouMessage
            locale={locale}
            dict={dict}
            headingId="product-before-message"
            className="card p-4 sm:p-5"
          />
        </div>
      </div>

      <StickyEnquire anchorId="product-actions">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 flex-col">
            <Price
              amount={product.priceIqd}
              oldAmount={product.oldPriceIqd}
              dict={dict}
              className="text-lg text-heading"
            />
            <span className="truncate text-xs text-ink-soft">{product.name}</span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <FavouriteButton
              slug={product.slug}
              name={product.name}
              labels={{ save: dict.favourites.save, saved: dict.favourites.saved }}
              variant="sticky"
            />
            <EnquireLink
              href={settings.instagramChatUrl}
              label={dict.product.enquire}
              shortLabel={dict.product.enquireShort}
              copyValue={canonical}
              copiedLabel={dict.product.enquireCopied}
              failedLabel={dict.product.copyFailed}
              closeLabel={dict.common.close}
              countSlugs={[product.slug]}
              opensInNewTab={dict.common.opensInNewTab}
              className="btn-instagram shrink-0 px-3 py-2.5 text-sm sm:px-5"
            />
          </div>
        </div>
      </StickyEnquire>

      <section aria-labelledby="product-description" className="card p-6 sm:p-8">
        <h2 id="product-description" className="section-title scroll-mt-24">
          {dict.product.description}
        </h2>
        <p className="prose-plain mt-4 leading-relaxed text-ink-soft">{product.description}</p>
      </section>

      <HappyCustomers
        customers={customers}
        locale={locale}
        dict={dict}
        headingId="product-customers"
        currentSlug={product.slug}
      />

      {related.length > 0 ? (
        <section aria-labelledby="product-related">
          <h2 id="product-related" className="section-title">
            {dict.product.related}
          </h2>
          <div className="mt-5">
            <ProductGrid items={related} locale={locale} dict={dict} />
          </div>
        </section>
      ) : null}

      {!preview ? <RecentlyViewed currentSlug={product.slug} locale={locale} dict={dict} /> : null}

      {!preview ? (
        <>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: jsonLdScript(productJsonLd(product, locale)) }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: jsonLdScript(productBreadcrumbJsonLd(product, locale, dict)),
            }}
          />
        </>
      ) : null}
    </article>
  )
}
