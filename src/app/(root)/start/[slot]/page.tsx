import { notFound, redirect } from 'next/navigation'

import { getShopSettings } from '@/lib/catalog/queries'
import { dropFromCacheAfterResponse } from '@/lib/site/outage'

/**
 * "/" redirects to the configured default language (spec section 2); src/proxy.ts sends
 * "/" here. Served from the cache like the product pages: it was the slowest address (a
 * database read on every visit) and is often the first one a visitor from Instagram opens.
 * It is a parameter route only so that nothing is rendered at build time, when there is no
 * database (a plain "/" page would be prerendered with the fallback settings). Re-rendered
 * when the owner saves anything (src/hooks/revalidate.ts); never frozen during an outage.
 */
export const revalidate = 86400
export function generateStaticParams() {
  return []
}

const START_PATH = '/start/home'

export default async function StartPage({ params }: { params: Promise<{ slot: string }> }) {
  const { slot } = await params
  if (slot !== 'home') {
    notFound()
  }
  const { settings, fromFallback } = await getShopSettings('ckb')
  if (fromFallback) {
    dropFromCacheAfterResponse(START_PATH)
  }
  redirect(`/${settings.defaultLocale}`)
}
