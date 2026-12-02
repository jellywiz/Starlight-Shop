import { redirect } from 'next/navigation'

import { DEFAULT_LOCALE } from '@/i18n/config'

/**
 * Never reached in practice: src/proxy.ts sends "/" to the cached redirect in
 * ./start/[slot] (which follows the default language chosen in Shop settings). Kept as a
 * safety net should the proxy not run.
 */
export default function RootPage() {
  redirect(`/${DEFAULT_LOCALE}`)
}
