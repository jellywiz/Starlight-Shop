import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { InstagramLink } from '@/components/site/InstagramLink'
import { SparkleIcon, Sparkles } from '@/components/site/Sparkles'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionary'
import { deliveryFeesPath } from '@/lib/catalog/links'
import { getShopSettings } from '@/lib/catalog/queries'
import { pageMetadata } from '@/lib/site/metadata'
import { dropFromCacheAfterResponse } from '@/lib/site/outage'

// Served from the cache and refreshed when the settings change (see the layout).
// Served from the cache and refreshed when the settings change (see the layout). Nothing
// is rendered at build time (no database there): the empty list makes unknown paths render
// on first request and then stay cached, instead of rendering on every request.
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
    title: dict.meta.aboutTitle,
    description: dict.meta.aboutDescription,
    path: 'about',
  })
}

/** Editable introduction to the handmade jewellery shop (spec section 2). */
export default async function AboutPage({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  const dict = getDictionary(locale)
  const { settings, fromFallback } = await getShopSettings(locale)
  if (fromFallback) {
    // Built-in values keep this page useful during a database outage; the render is
    // dropped from the cache right after it is sent (src/lib/site/outage.ts).
    dropFromCacheAfterResponse(`/${locale}/about`)
  }
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <section className="page-banner">
        <Sparkles
          count={8}
          seed={19}
          className="text-accent-muted/60"
          minSize={5}
          maxSize={15}
          avoidTopStart
        />
        <div className="relative">
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-surface/75 px-3 py-1 text-xs font-medium text-accent ring-1 ring-primary/15 backdrop-blur-sm">
            <SparkleIcon className="h-3.5 w-3.5 text-accent-soft" />
            {dict.footer.tagline}
          </p>
          <h1 className="text-2xl font-bold text-heading sm:text-3xl">{dict.about.heading}</h1>
          <p className="prose-plain mt-4 text-base leading-relaxed text-ink-soft sm:text-lg">
            {settings.aboutText ?? dict.about.fallback}
          </p>
        </div>
      </section>
      <div className="panel-lilac relative overflow-hidden p-6 sm:p-8">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-heading">
          <SparkleIcon className="h-4 w-4 text-accent-soft" />
          {dict.home.contactHeading}
        </h2>
        <p className="mt-2 text-ink-soft">{dict.common.inquiryNote}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <InstagramLink
            href={settings.instagramChatUrl}
            label={dict.home.instagramAction}
            dict={dict}
          />
          <bdi
            dir="ltr"
            className="ltr-isolate rounded-full bg-surface px-3.5 py-1.5 text-sm font-medium text-emphasis ring-1 ring-line"
          >
            {settings.instagramHandle}
          </bdi>
        </div>
        <p className="mt-5 text-sm">
          <Link href={deliveryFeesPath(locale)} className="link-plum">
            {dict.contact.deliveryLink}
          </Link>
        </p>
      </div>
    </div>
  )
}
