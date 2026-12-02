import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { HomeView } from '@/components/site/HomeView'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionary'
import { SITE_NAME, pageMetadata } from '@/lib/site/metadata'

/**
 * Served from the cache like the product pages (docs/decisions.md "Performance"): rendered
 * on the first visit, kept by the CDN and re-rendered the moment the owner saves anything
 * (src/hooks/revalidate.ts). The delivery city chosen in a link or the no-JavaScript form
 * (`?city=`) is served by ./city/[id] (src/proxy.ts), so this page reads no URL parameters.
 */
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
    // Already contains the shop name, so the layout's "· Starlight Jewellery" is skipped.
    title: `${SITE_NAME} — ${dict.meta.homeTitle}`,
    absoluteTitle: true,
    description: dict.meta.homeDescription,
  })
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  return <HomeView locale={locale} cityId={null} />
}
