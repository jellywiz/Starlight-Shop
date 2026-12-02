import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { HomeView } from '@/components/site/HomeView'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionary'
import { SITE_NAME, pageMetadata } from '@/lib/site/metadata'

/**
 * The home page with one delivery city chosen. Visitors never see this address:
 * src/proxy.ts sends `/<locale>?city=<id>` here (the delivery form without JavaScript, a
 * shared link), so the plain home page can be cached without reading URL parameters.
 * Cached per city the same way; not indexed (the home page is the canonical page).
 */
export const revalidate = 86400
export function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ locale: string; id: string }> }

function cityId(raw: string): number | null {
  return /^[1-9]\d{0,8}$/.test(raw) ? Number.parseInt(raw, 10) : null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) {
    return {}
  }
  const dict = getDictionary(locale)
  return pageMetadata({
    locale,
    title: `${SITE_NAME} — ${dict.meta.homeTitle}`,
    absoluteTitle: true,
    description: dict.meta.homeDescription,
    noindex: true,
  })
}

export default async function HomeForCityPage({ params }: Props) {
  const { locale, id } = await params
  const city = cityId(id)
  if (!isLocale(locale) || city === null) {
    notFound()
  }
  return <HomeView locale={locale} cityId={city} />
}
