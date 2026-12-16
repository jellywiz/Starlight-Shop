import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { CopyButton } from '@/components/site/CopyButton'
import { BeforeYouMessage } from '@/components/site/BeforeYouMessage'
import { InstagramLink } from '@/components/site/InstagramLink'
import { SparkleIcon, Sparkles } from '@/components/site/Sparkles'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionary'
import { deliveryFeesPath } from '@/lib/catalog/links'
import { getShopSettings } from '@/lib/catalog/queries'
import { pageMetadata } from '@/lib/site/metadata'
import { dropFromCacheAfterResponse } from '@/lib/site/outage'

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
    title: dict.meta.contactTitle,
    description: dict.contact.lead,
    path: 'contact',
  })
}

/**
 * Contact page (spec section 8): the Instagram profile as the only contact destination,
 * a visible copyable handle, enquiry instructions and a link to the delivery fees. Keeps
 * working from the static fallback when the database is down. No phone, WhatsApp, map,
 * address or contact form exists.
 */
export default async function ContactPage({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  const dict = getDictionary(locale)
  const { settings, fromFallback } = await getShopSettings(locale)
  if (fromFallback) {
    // Built-in values keep this page useful during a database outage; the render is
    // dropped from the cache right after it is sent (src/lib/site/outage.ts).
    dropFromCacheAfterResponse(`/${locale}/contact`)
  }
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <section className="page-banner">
        <Sparkles
          count={8}
          seed={31}
          className="text-accent-muted/60"
          minSize={5}
          maxSize={15}
          avoidTopStart
        />
        <div className="relative">
          <h1 className="text-2xl font-bold text-heading sm:text-3xl">{dict.contact.heading}</h1>
          <p className="mt-3 text-base text-ink-soft sm:text-lg">{dict.contact.lead}</p>
        </div>
      </section>
      <div className="panel-lilac p-6 sm:p-8">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-heading">
          <SparkleIcon className="h-4 w-4 text-accent-soft" />
          {dict.contact.instagram}
        </h2>
        <p className="mt-3 flex flex-wrap items-center gap-2.5 text-ink-soft">
          <span className="font-semibold">{dict.contact.handleLabel}:</span>
          <bdi
            dir="ltr"
            className="ltr-isolate select-all rounded-full bg-surface px-3.5 py-1 text-base font-medium text-emphasis ring-1 ring-line"
          >
            {settings.instagramHandle}
          </bdi>
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <InstagramLink
            href={settings.instagramChatUrl}
            label={dict.home.instagramAction}
            dict={dict}
          />
          <InstagramLink
            href={settings.instagramUrl}
            label={dict.contact.openProfile}
            dict={dict}
            className="btn-secondary"
          />
          <CopyButton
            value={settings.instagramHandle}
            label={dict.contact.copyHandle}
            copiedLabel={dict.contact.copied}
            failedLabel={dict.product.copyFailed}
          />
        </div>
      </div>
      <section aria-labelledby="contact-howto" className="card p-6 sm:p-8">
        <h2 id="contact-howto" className="flex items-center gap-2 text-lg font-semibold text-heading">
          <SparkleIcon className="h-4 w-4 text-accent-soft" />
          {dict.contact.howToHeading}
        </h2>
        <ol className="mt-4 flex flex-col gap-3" role="list">
          {[dict.contact.step1, dict.contact.step2, dict.contact.step3].map((step, index) => (
            <li key={step} className="detail-pill flex items-start gap-3">
              <span
                aria-hidden="true"
                className="how-step-badge flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-on-primary"
              >
                {index + 1}
              </span>
              <span className="pt-0.5 text-sm leading-relaxed text-ink-soft sm:text-base">
                {step}
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-5">
          <Link href={deliveryFeesPath(locale)} className="btn-secondary">
            {dict.contact.deliveryLink}
          </Link>
        </p>
      </section>
      <BeforeYouMessage
        locale={locale}
        dict={dict}
        headingId="contact-before-message"
        className="card p-6 sm:p-8"
      />
      <p className="text-sm text-ink-muted">{dict.contact.note}</p>
    </div>
  )
}
