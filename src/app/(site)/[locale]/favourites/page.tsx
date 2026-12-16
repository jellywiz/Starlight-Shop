import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { FavouritesList } from '@/components/site/FavouritesList'
import { Sparkles } from '@/components/site/Sparkles'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionary'
import { canonicalUrl } from '@/lib/catalog/links'
import { getShopSettings } from '@/lib/catalog/queries'
import { pageMetadata } from '@/lib/site/metadata'
import { dropFromCacheAfterResponse } from '@/lib/site/outage'

// The page itself is the same for everyone (the saved pieces are read in the browser), so
// it is served from the cache like the About and Contact pages.
export const revalidate = 86400
export function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) {
    return {}
  }
  const dict = getDictionary(locale)
  return pageMetadata({
    locale,
    title: dict.favourites.title,
    description: dict.favourites.lead,
    path: 'favourites',
    noindex: true,
  })
}

/** Saved pieces (U14): kept in this browser only; see src/lib/site/favourites.ts. */
export default async function FavouritesPage({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  const dict = getDictionary(locale)
  const { settings, fromFallback } = await getShopSettings(locale)
  if (fromFallback) {
    dropFromCacheAfterResponse(`/${locale}/favourites`)
  }
  return (
    <div className="flex flex-col gap-6">
      <section className="page-banner">
        <Sparkles
          count={7}
          seed={53}
          className="text-accent-muted/60"
          minSize={5}
          maxSize={15}
          avoidTopStart
        />
        <div className="relative">
          <h1 className="text-2xl font-bold text-heading sm:text-3xl">{dict.favourites.title}</h1>
          <p className="mt-2 text-ink-soft">{dict.favourites.lead}</p>
        </div>
      </section>
      <FavouritesList
        locale={locale}
        dict={dict}
        instagramUrl={settings.instagramChatUrl}
        productBase={canonicalUrl(locale, 'products')}
      />
    </div>
  )
}
