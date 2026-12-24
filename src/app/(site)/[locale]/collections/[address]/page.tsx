import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { BackToTop } from '@/components/site/BackToTop'
import { CatalogUnavailable } from '@/components/site/CatalogUnavailable'
import { ProductGrid } from '@/components/site/ProductGrid'
import { isLocale, type Locale } from '@/i18n/config'
import { getDictionary, t, tp } from '@/i18n/dictionary'
import { getShopSettings, listSections } from '@/lib/catalog/queries'
import { CatalogUnavailableError, type PublicSection } from '@/lib/catalog/types'
import { settle } from '@/lib/settle'
import { pageMetadata } from '@/lib/site/metadata'
import { dropFromCacheAfterResponse } from '@/lib/site/outage'
import { sectionIdFrom } from '@/lib/site/sections'

/**
 * A section's own page ("Valentine"), the link the owner shares. Cached like the product
 * pages: rendered on the first visit and again after the owner saves anything.
 */
export const revalidate = 86400
export function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ locale: string; address: string }> }

/** The section, or null when there is none with this number or the owner has hidden it. */
async function load(locale: Locale, address: string): Promise<PublicSection | null> {
  const id = sectionIdFrom(address)
  return id === null ? null : ((await listSections(locale)).find((s) => s.id === id) ?? null)
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, address } = await params
  if (!isLocale(locale)) {
    return {}
  }
  const dict = getDictionary(locale)
  const loaded = await settle(load(locale, address))
  if (!loaded.ok || !loaded.value) {
    return { title: dict.meta.notFoundTitle, robots: { index: false } }
  }
  const section = loaded.value
  const cover = section.items.find((item) => item.cover)?.cover
  return pageMetadata({
    locale,
    title: section.name,
    description: t(dict.meta.categoryDescription, { category: section.name }, locale),
    path: `collections/${section.address}`,
    image: cover
      ? { url: cover.src, width: cover.width, height: cover.height, alt: cover.alt }
      : null,
    noindex: section.items.length === 0,
  })
}

export default async function SectionPage({ params }: Props) {
  const { locale, address } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  const dict = getDictionary(locale)
  const [loaded, { settings, fromFallback }] = await Promise.all([
    settle(load(locale, address)),
    getShopSettings(locale),
  ])
  // Renders touched by a database outage never stay in the cache (src/lib/site/outage.ts).
  const path = `/${locale}/collections/${address}`
  if (!loaded.ok) {
    if (!(loaded.error instanceof CatalogUnavailableError)) {
      throw loaded.error
    }
    dropFromCacheAfterResponse(path)
    return <CatalogUnavailable dict={dict} settings={settings} />
  }
  const section = loaded.value
  if (!section) {
    notFound()
  }
  if (section.address !== address) {
    // Renamed since the link was shared. Temporary, as it may be renamed back.
    redirect(`/${locale}/collections/${section.address}`)
  }
  if (fromFallback) {
    dropFromCacheAfterResponse(path)
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="break-words text-2xl font-bold text-heading sm:text-3xl">{section.name}</h1>
      {section.items.length > 0 ? (
        <>
          <p className="text-sm text-ink-soft">
            {tp(dict.catalog.resultsCount, section.items.length, locale)}
          </p>
          <ProductGrid
            items={section.items}
            locale={locale}
            dict={dict}
            eagerCount={2}
            headingLevel="h2"
          />
          <p className="text-xs text-ink-muted">{dict.common.currencyNote}</p>
          <p>
            <Link href={`/${locale}/products`} className="btn-secondary">
              {dict.common.viewAll}
            </Link>
          </p>
        </>
      ) : (
        <div className="card p-6">
          <p className="font-semibold">{dict.sections.empty}</p>
          <p className="mt-1 text-sm text-ink-soft">{dict.sections.emptyHint}</p>
          <Link href={`/${locale}/products`} className="btn-secondary mt-4">
            {dict.common.viewAll}
          </Link>
        </div>
      )}
      <BackToTop label={dict.common.backToTop} />
    </div>
  )
}
