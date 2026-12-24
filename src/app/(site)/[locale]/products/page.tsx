import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { BackToTop } from '@/components/site/BackToTop'
import { CatalogFilters } from '@/components/site/CatalogFilters'
import { CatalogueMemory } from '@/components/site/CatalogueMemory'
import { CatalogUnavailable } from '@/components/site/CatalogUnavailable'
import { FilterChips } from '@/components/site/FilterChips'
import { Pagination } from '@/components/site/Pagination'
import { ProductGrid } from '@/components/site/ProductGrid'
import { isLocale, type Locale } from '@/i18n/config'
import { getDictionary, t, tp } from '@/i18n/dictionary'
import { catalogPath, parseCatalogParams } from '@/lib/catalog/params'
import {
  getCatalogFilters,
  getFeaturedProducts,
  getShopSettings,
  listProducts,
} from '@/lib/catalog/queries'
import { settle } from '@/lib/settle'
import {
  type CatalogFilters as FilterOptions,
  type CatalogItem,
  type CatalogResult,
  CatalogUnavailableError,
  CategoryUnavailableError,
} from '@/lib/catalog/types'
import { pageMetadata } from '@/lib/site/metadata'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) {
    return {}
  }
  const dict = getDictionary(locale)
  const sp = await searchParams
  // A category on its own (`?category=necklaces`, first page) is a landing page that
  // search engines may index under its own title (docs/decisions.md "Category pages").
  const category = await indexableCategory(locale, sp)
  if (category) {
    return pageMetadata({
      locale,
      title: category.name,
      description: t(dict.meta.categoryDescription, { category: category.name }, locale),
      path: `products?category=${encodeURIComponent(category.slug)}`,
    })
  }
  const filtered = Object.keys(sp).length > 0
  return {
    ...pageMetadata({
      locale,
      title: dict.meta.productsTitle,
      description: dict.meta.productsDescription,
      path: 'products',
    }),
    // Searches and other filtered URLs stay shareable but out of the index (spec section 15).
    robots: filtered ? { index: false, follow: true } : undefined,
  }
}

/**
 * The category when the URL is exactly `?category=<slug>` and that category is listed
 * (active with published products); null otherwise, or when the catalogue is unreachable.
 */
async function indexableCategory(
  locale: Locale,
  sp: Record<string, string | string[] | undefined>,
): Promise<{ slug: string; name: string } | null> {
  const keys = Object.keys(sp)
  const slug = sp.category
  if (keys.length !== 1 || keys[0] !== 'category' || typeof slug !== 'string') {
    return null
  }
  const filters = await settle(getCatalogFilters(locale))
  return filters.ok ? (filters.value.categories.find((c) => c.slug === slug) ?? null) : null
}

export default async function ProductsPage({ params, searchParams }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  const dict = getDictionary(locale)
  const sp = await searchParams
  const parsed = parseCatalogParams(locale, sp)

  let options: FilterOptions = { categories: [], hasSale: false }
  let result: CatalogResult | null = null
  let unavailable = false
  let categoryUnavailable = false
  // The filter options and the results are independent: one round trip, not two.
  const [filters, listing] = await Promise.all([
    settle(getCatalogFilters(locale)),
    settle(parsed.ok ? listProducts(parsed.query) : Promise.resolve(null)),
  ])
  for (const outcome of [filters, listing]) {
    if (outcome.ok) {
      continue
    }
    if (outcome.error instanceof CatalogUnavailableError) {
      unavailable = true
    } else if (outcome.error instanceof CategoryUnavailableError) {
      categoryUnavailable = true
    } else {
      throw outcome.error
    }
  }
  if (filters.ok) {
    options = filters.value
  }
  if (listing.ok && !unavailable) {
    result = listing.value
  }

  const { settings } = unavailable ? await getShopSettings(locale) : { settings: null }

  // When a search or filter returns zero pieces, offer a few featured pieces so the
  // visitor never lands on a dead end. Only fetched on empty results.
  let recovery: CatalogItem[] = []
  if (result && parsed.ok && result.total === 0) {
    const featured = await settle(getFeaturedProducts(locale))
    if (featured.ok) {
      recovery = featured.value.slice(0, 4)
    }
  }

  const countLabel =
    result && parsed.ok
      ? parsed.query.q
        ? tp(dict.catalog.resultsCountFor, result.total, locale, { query: parsed.query.q })
        : tp(dict.catalog.resultsCount, result.total, locale)
      : ''
  // A category page is titled with the category itself (also what search engines show).
  const currentCategory =
    parsed.ok && parsed.query.category
      ? options.categories.find((c) => c.slug === parsed.query.category)
      : undefined

  return (
    <div className="flex flex-col gap-6">
      <CatalogueMemory locale={locale} />
      <h1 className="text-2xl font-bold text-heading sm:text-3xl">
        {currentCategory?.name ?? dict.catalog.heading}
      </h1>
      {options.categories.length > 0 && parsed.ok ? (
        <nav
          aria-label={dict.catalog.categoryLabel}
          className="category-list -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        >
          <Link
            href={catalogPath(locale, { ...parsed.query, category: null, page: 1 })}
            aria-current={!parsed.query.category ? 'page' : undefined}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all ${
              !parsed.query.category
                ? 'bg-primary text-on-primary shadow-sm'
                : 'bg-surface text-ink-soft ring-1 ring-line ring-inset hover:bg-surface-2 hover:text-heading'
            }`}
          >
            {dict.catalog.allCategories}
          </Link>
          {options.hasSale || parsed.query.sale ? (
            // On and off, on top of whichever category is chosen.
            <Link
              href={catalogPath(locale, { ...parsed.query, sale: !parsed.query.sale, page: 1 })}
              aria-current={parsed.query.sale ? 'true' : undefined}
              data-testid="sale-pill"
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all ${
                parsed.query.sale
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'bg-surface text-ink-soft ring-1 ring-line ring-inset hover:bg-surface-2 hover:text-heading'
              }`}
            >
              {dict.common.onSale}
            </Link>
          ) : null}
          {options.categories.map((category) => {
            const active = parsed.query.category === category.slug
            return (
              <Link
                key={category.slug}
                href={catalogPath(locale, { ...parsed.query, category: category.slug, page: 1 })}
                aria-current={active ? 'page' : undefined}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all ${
                  active
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface text-ink-soft ring-1 ring-line ring-inset hover:bg-surface-2 hover:text-heading'
                }`}
              >
                {category.name}
              </Link>
            )
          })}
        </nav>
      ) : null}
      <div className="grid gap-8 md:grid-cols-[16rem_1fr]">
        <CatalogFilters
          locale={locale}
          dict={dict}
          options={options}
          raw={parsed.raw}
          errors={parsed.ok ? [] : parsed.errors}
        />
        <section aria-label={dict.catalog.resultsRegion} className="flex min-w-0 flex-col gap-4">
          {unavailable && settings ? <CatalogUnavailable dict={dict} settings={settings} /> : null}

          {parsed.ok && !categoryUnavailable ? (
            <FilterChips locale={locale} dict={dict} query={parsed.query} options={options} />
          ) : null}

          {categoryUnavailable && parsed.ok ? (
            <div role="alert" className="panel-lilac p-6">
              <p className="font-semibold text-heading">{dict.catalog.categoryUnavailable}</p>
              <p className="mt-1 text-sm text-ink-soft">{dict.catalog.categoryUnavailableHint}</p>
              <Link
                href={catalogPath(locale, { ...parsed.query, category: null, page: 1 })}
                className="btn-primary mt-4"
              >
                {dict.catalog.clearCategory}
              </Link>
            </div>
          ) : null}

          {!parsed.ok && !unavailable ? (
            <div
              role="alert"
              className="rounded-xl bg-danger-100 p-4 text-danger-700 ring-1 ring-danger-700/20 ring-inset"
            >
              <p className="font-semibold">{dict.errors.formHasErrors}</p>
              <ul className="mt-1 list-disc ps-5 text-sm">
                {parsed.errors.map((error) => (
                  <li key={`${error.code}-${error.field}`}>{dict.errors[error.code]}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {result && parsed.ok ? (
            <>
              <p className="text-sm text-ink-soft" aria-live="polite" aria-atomic="true">
                {countLabel}
              </p>
              {result.total === 0 ? (
                <div className="flex flex-col gap-6">
                  <div className="card p-6">
                    <p className="font-semibold">{dict.catalog.noResults}</p>
                    <p className="mt-1 text-sm text-ink-soft">{dict.catalog.noResultsHint}</p>
                    <Link href={`/${locale}/products`} className="btn-secondary mt-4">
                      {dict.catalog.clearFilters}
                    </Link>
                  </div>
                  {recovery.length > 0 ? (
                    <section aria-labelledby="catalog-recovery" className="flex flex-col gap-4">
                      <h2 id="catalog-recovery" className="section-title">
                        {dict.catalog.zeroResultsFeatured}
                      </h2>
                      <ProductGrid items={recovery} locale={locale} dict={dict} layout="catalog" />
                    </section>
                  ) : null}
                </div>
              ) : result.items.length === 0 ? (
                <div className="card p-6">
                  <p className="font-semibold">{dict.catalog.outOfRange}</p>
                  <Link
                    href={catalogPath(locale, { ...parsed.query, page: 1 })}
                    className="btn-secondary mt-4"
                  >
                    {dict.catalog.goToFirstPage}
                  </Link>
                </div>
              ) : (
                <>
                  <ProductGrid
                    items={result.items}
                    locale={locale}
                    dict={dict}
                    eagerCount={2}
                    layout="catalog"
                    headingLevel="h2"
                  />
                  <Pagination
                    locale={locale}
                    dict={dict}
                    query={parsed.query}
                    totalPages={result.totalPages}
                  />
                </>
              )}
              <p className="text-xs text-ink-muted">{dict.common.currencyNote}</p>
            </>
          ) : null}
        </section>
      </div>
      <BackToTop label={dict.common.backToTop} />
    </div>
  )
}
