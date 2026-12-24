import Link from 'next/link'

import type { Locale } from '@/i18n/config'
import { getDictionary, t } from '@/i18n/dictionary'
import { catalogPath } from '@/lib/catalog/params'
import { heroPieces } from '@/lib/site/hero'
import {
  getCatalogFilters,
  getCategoryCovers,
  getFeaturedProducts,
  getShopSettings,
  listDeliveryCities,
  listHappyCustomers,
  listSections,
} from '@/lib/catalog/queries'
import {
  type CatalogFilters,
  type CatalogItem,
  CatalogUnavailableError,
  type DeliveryCity,
  type HappyCustomer,
  type PublicImage,
  type PublicSection,
} from '@/lib/catalog/types'
import { settle } from '@/lib/settle'
import { CUSTOMERS_ON_HOME } from '@/lib/site/customers'
import { dropFromCacheAfterResponse } from '@/lib/site/outage'
import { SECTION_PIECES_ON_HOME } from '@/lib/site/sections'

import { BackToTop } from './BackToTop'
import { CatalogUnavailable } from './CatalogUnavailable'
import { DeliveryFees } from './DeliveryFees'
import { HappyCustomers } from './HappyCustomers'
import { Reveal } from './Reveal'
import { InstagramLink } from './InstagramLink'
import { LinkDot } from './LinkPending'
import { HeroSlideshow } from './HeroSlideshow'
import { HowToOrder } from './HowToOrder'
import { ProductGrid } from './ProductGrid'
import { ResponsiveImage } from './ResponsiveImage'
import { SparkleIcon, Sparkles } from './Sparkles'

/**
 * The home page. Cached (ISR) per language at `/<locale>`, and per delivery city at
 * `/<locale>/city/<id>`, which is where `/<locale>?city=<id>` (the delivery form without
 * JavaScript, a shared link) is sent by src/proxy.ts. `cityId` is that city, if any; with
 * JavaScript the city remembered in the browser is shown instead (DeliveryFees).
 */
export async function HomeView({ locale, cityId }: { locale: Locale; cityId: number | null }) {
  const dict = getDictionary(locale)
  // Any render touched by a database outage is dropped from the cache once sent
  // (src/lib/site/outage.ts), so an outage is never served after it ends.
  const path = cityId === null ? `/${locale}` : `/${locale}/city/${cityId}`

  // Everything the page needs is requested at once: the settings, the catalogue parts
  // and the delivery fees are independent, and each round trip to the database is paid
  // in full on the serverless host. Delivery fees fail independently of products
  // (spec section 8).
  const [{ settings, fromFallback }, catalog, delivery, happy, chosen] = await Promise.all([
    getShopSettings(locale),
    settle(Promise.all([getFeaturedProducts(locale), getCatalogFilters(locale)])),
    settle(listDeliveryCities(locale)),
    settle(listHappyCustomers(locale)),
    settle(listSections(locale)),
  ])

  if (fromFallback) {
    dropFromCacheAfterResponse(path)
  }

  let featured: CatalogItem[] = []
  let filters: CatalogFilters = { categories: [], hasSale: false }
  let unavailable = false
  if (catalog.ok) {
    ;[featured, filters] = catalog.value
  } else if (catalog.error instanceof CatalogUnavailableError) {
    unavailable = true
    dropFromCacheAfterResponse(path)
  } else {
    throw catalog.error
  }

  // Tile photos need the category list, so they follow it (one short wait, on a cached
  // page); without them the tiles simply show their names (U11).
  let covers: Record<string, PublicImage> = {}
  if (filters.categories.length > 0) {
    const tiles = await settle(
      getCategoryCovers(
        filters.categories.map((c) => c.slug),
        locale,
      ),
    )
    if (tiles.ok) {
      covers = tiles.value
    } else if (tiles.error instanceof CatalogUnavailableError) {
      dropFromCacheAfterResponse(path)
    } else {
      throw tiles.error
    }
  }

  let cities: DeliveryCity[] = []
  let citiesFailed = false
  if (delivery.ok) {
    cities = delivery.value
  } else if (delivery.error instanceof CatalogUnavailableError) {
    citiesFailed = true
    dropFromCacheAfterResponse(path)
  } else {
    throw delivery.error
  }

  // The section shows only while the owner's switch is on and there is a customer to show.
  let customers: HappyCustomer[] = []
  if (happy.ok) {
    customers = settings.showCustomers ? happy.value.slice(0, CUSTOMERS_ON_HOME) : []
  } else if (happy.error instanceof CatalogUnavailableError) {
    dropFromCacheAfterResponse(path)
  } else {
    throw happy.error
  }

  // A section appears once it has a published piece to show.
  let sections: PublicSection[] = []
  if (chosen.ok) {
    sections = chosen.value.filter((section) => section.items.length > 0)
  } else if (chosen.error instanceof CatalogUnavailableError) {
    dropFromCacheAfterResponse(path)
  } else {
    throw chosen.error
  }

  const initialCity = cityId !== null ? (cities.find((c) => c.id === cityId) ?? null) : null
  const initialNotListed = cityId !== null && !citiesFailed && initialCity === null

  const pieces = heroPieces(featured)

  return (
    <div className="flex flex-col gap-10 sm:gap-14">
      {/* The featured pieces, one at a time, give the first screen a shoppable focal point.
          On phones the slideshow comes first and the text is cut to a title and one button,
          so the visitor sees jewellery straight away and products are a short scroll down. */}
      <section className="home-hero relative overflow-hidden rounded-[2rem] px-4 py-5 text-heading sm:px-10 sm:py-12">
        <Sparkles
          count={10}
          seed={11}
          className="text-accent-muted/50"
          minSize={5}
          maxSize={20}
          avoidTopStart
        />
        <div
          aria-hidden="true"
          className="hero-orb hero-orb--primary pointer-events-none absolute -top-24 -end-24 h-72 w-72 rounded-full blur-3xl"
        />
        <div
          aria-hidden="true"
          className="hero-orb hero-orb--secondary pointer-events-none absolute -bottom-24 -start-20 h-64 w-64 rounded-full blur-3xl"
        />
        <div className="relative grid items-center gap-5 sm:gap-8 md:grid-cols-[1fr_260px] lg:grid-cols-[1fr_300px]">
          <div className="max-w-2xl text-center sm:text-start">
            <p className="mb-4 hidden w-fit items-center gap-2 rounded-full bg-surface/75 px-3.5 py-1 text-sm font-medium text-accent shadow-xs ring-1 ring-primary/15 backdrop-blur-sm sm:inline-flex">
              <SparkleIcon className="h-3.5 w-3.5 text-accent-soft" />
              {dict.footer.tagline}
            </p>
            <h1 className="mx-auto max-w-xl text-2xl font-bold leading-tight sm:mx-0 sm:text-4xl lg:text-5xl">
              {dict.home.heroTitle}
            </h1>
            <p className="mt-4 hidden max-w-prose text-base leading-relaxed text-ink-soft sm:block sm:text-lg">
              {dict.home.heroLead}
            </p>
            <div className="mt-5 flex flex-wrap gap-3 sm:mt-8">
              <Link
                href={`/${locale}/products`}
                className="btn-primary w-full px-6 py-3 text-base sm:w-auto"
              >
                {dict.home.browseProducts}
                <LinkDot />
              </Link>
              {/* On phones Instagram is reached from every product page and the contact
                  block further down; the first screen keeps a single button. */}
              <InstagramLink
                href={settings.instagramChatUrl}
                label={dict.home.instagramAction}
                dict={dict}
                className="btn-secondary hidden px-6 py-3 text-base sm:inline-flex"
              />
            </div>
          </div>
          {pieces.length ? (
            <div className="order-first md:order-none">
              <HeroSlideshow
                pieces={pieces}
                locale={locale}
                dict={dict}
                sizes="(min-width: 1024px) 276px, (min-width: 768px) 236px, (min-width: 380px) 276px, calc(100vw - 104px)"
              />
            </div>
          ) : null}
        </div>
      </section>

      {unavailable ? <CatalogUnavailable dict={dict} settings={settings} /> : null}

      {filters.categories.length > 0 ? (
        <section aria-labelledby="home-categories">
          <h2 id="home-categories" className="section-title">
            {dict.home.categoriesHeading}
          </h2>
          {/* One swipeable row on phones (no extra height per category), wrapping above. */}
          <ul
            className="category-list -mx-4 mt-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:mt-5 sm:flex-wrap sm:overflow-visible sm:px-0"
            role="list"
          >
            <li className="shrink-0">
              <Link
                href={catalogPath(locale, { sort: 'newest' })}
                className="new-arrivals-tile inline-flex h-full items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-primary ring-1 ring-primary/25 transition-shadow hover:shadow-card-hover sm:px-5 sm:py-4"
              >
                <SparkleIcon className="h-3.5 w-3.5 text-primary" />
                {dict.home.newArrivals}
              </Link>
            </li>
            {filters.categories.map((category) => {
              const cover = covers[category.slug]
              return (
                <li key={category.slug} className="shrink-0">
                  <Link
                    href={catalogPath(locale, { category: category.slug })}
                    className={`category-tile inline-flex items-center gap-3 rounded-2xl text-sm font-semibold text-heading ring-1 ring-line-soft transition-shadow hover:shadow-card-hover ${
                      cover ? 'py-2 ps-2 pe-4 sm:pe-5' : 'px-4 py-3 sm:px-5 sm:py-4'
                    }`}
                  >
                    {cover ? (
                      // Decorative: the category name is the link's text.
                      <span className="category-tile__photo" aria-hidden="true">
                        <ResponsiveImage
                          image={{ ...cover, alt: '' }}
                          sizes="64px"
                          labels={{
                            failed: dict.product.photoFailed,
                            retry: dict.product.retryPhoto,
                          }}
                          compact
                          className="h-full w-full object-cover"
                        />
                      </span>
                    ) : (
                      <SparkleIcon className="h-3 w-3 text-accent-muted" />
                    )}
                    {category.name}
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}

      {/* The owner's own sections ("Valentine") come before the standing Featured row: they are
          made for the occasion of the moment. */}
      {sections.map((section) => (
        <Reveal key={section.id}>
          <section aria-labelledby={`home-section-${section.id}`} data-testid="home-section">
            <div className="flex items-baseline justify-between gap-4">
              <h2
                id={`home-section-${section.id}`}
                className="section-title flex min-w-0 items-center gap-2"
              >
                <SparkleIcon className="h-5 w-5 shrink-0 text-accent-muted" />
                <span className="min-w-0 break-words">{section.name}</span>
              </h2>
              <Link
                href={`/${locale}/collections/${section.address}`}
                className="link-plum shrink-0 text-sm"
                aria-label={t(dict.sections.seeAllOf, { name: section.name })}
              >
                {dict.sections.seeAll}
                <LinkDot />
              </Link>
            </div>
            <div className="mt-5">
              <ProductGrid
                items={section.items.slice(0, SECTION_PIECES_ON_HOME)}
                locale={locale}
                dict={dict}
              />
            </div>
          </section>
        </Reveal>
      ))}

      {featured.length > 0 ? (
        <Reveal>
          <section aria-labelledby="home-featured">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="home-featured" className="section-title flex items-center gap-2">
                <SparkleIcon className="h-5 w-5 text-accent-muted" />
                {dict.home.featuredHeading}
              </h2>
              <Link href={`/${locale}/products`} className="link-plum text-sm">
                {dict.common.viewAll}
                <LinkDot />
              </Link>
            </div>
            <div className="mt-5">
              {/* Below the slideshow (phones) or the hero (larger screens): never more urgent
                  than the slideshow's photo, so no card is loaded eagerly. */}
              <ProductGrid items={featured} locale={locale} dict={dict} />
            </div>
          </section>
        </Reveal>
      ) : null}

      {customers.length > 0 ? (
        <Reveal>
          <HappyCustomers
            customers={customers}
            locale={locale}
            dict={dict}
            headingId="home-customers"
          />
        </Reveal>
      ) : null}

      <Reveal>
        <HowToOrder dict={dict} />
      </Reveal>

      {/* Delivery fees: clearly separate from every product card (spec section 2). */}
      <Reveal>
        <section
          id="delivery"
          aria-labelledby="delivery-heading"
          className="panel-lilac relative scroll-mt-24 overflow-hidden p-6 sm:p-8"
        >
          <Sparkles
            count={5}
            seed={23}
            className="text-accent-muted/70"
            minSize={5}
            maxSize={14}
            avoidTopStart
          />
          <div className="relative">
            <h2 id="delivery-heading" className="section-title flex items-center gap-2">
              <SparkleIcon className="h-5 w-5 text-accent-soft" />
              {dict.delivery.heading}
            </h2>
            <p className="mt-2 max-w-prose text-ink-soft">{dict.delivery.intro}</p>
            <DeliveryFees
              locale={locale}
              dict={dict}
              cities={cities}
              loadFailed={citiesFailed}
              initialCityId={initialCity?.id ?? null}
              initialNotListed={initialNotListed}
              instagramUrl={settings.instagramChatUrl}
            />
          </div>
        </section>
      </Reveal>

      {/* One closing block (U15): who we are and the one thing to do next. The footer below
          already repeats the Instagram note and the About / Contact links. */}
      <Reveal>
        <section
          aria-labelledby="home-about"
          className="card relative overflow-hidden p-6 sm:p-8 md:grid md:grid-cols-[1.4fr_1fr] md:items-center md:gap-10"
        >
          <Sparkles
            count={4}
            seed={5}
            className="text-accent-muted/60"
            minSize={6}
            maxSize={14}
            avoidTopStart
          />
          <div className="relative">
            <h2 id="home-about" className="section-title">
              {dict.home.aboutHeading}
            </h2>
            <p className="prose-plain mt-4 leading-relaxed text-ink-soft">
              {settings.aboutText ?? dict.about.fallback}
            </p>
            <Link href={`/${locale}/about`} className="link-plum mt-4 inline-block text-sm">
              {dict.nav.about}
            </Link>
          </div>
          <div className="relative mt-6 flex flex-wrap items-center gap-3 md:mt-0 md:flex-col md:items-start">
            <InstagramLink
              href={settings.instagramChatUrl}
              label={dict.home.instagramAction}
              dict={dict}
            />
            <bdi dir="ltr" className="ltr-isolate font-medium text-emphasis">
              {settings.instagramHandle}
            </bdi>
          </div>
        </section>
      </Reveal>
      <BackToTop label={dict.common.backToTop} />
    </div>
  )
}
