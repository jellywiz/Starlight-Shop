import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
} from 'payload'

/**
 * Every public page lives under the site layout `src/app/(site)/[locale]` (the route
 * group is part of the path Next.js keys its cache by). Product pages, About and Contact
 * are served from the cache (docs/decisions.md "Performance"): rendered once, kept by the
 * CDN, and thrown away here the moment any content they show could have changed, so the
 * next visit renders them fresh. The home page and the
 * catalogue listing render on every request (they depend on the URL); invalidating them
 * too is harmless.
 */
const SITE_LAYOUT = '/(site)/[locale]'

/**
 * A page that was already being rendered when the owner saved has read the old content, but
 * is stored after the invalidation and so counts as fresh: it would stay for up to a day.
 * The cache is therefore cleared once more, after such a render has had time to finish.
 */
export const SECOND_CLEAR_DELAY_MS = 5_000

function clearPublicPages(): void {
  revalidatePath(SITE_LAYOUT, 'layout')
  // "/" (served by /start/home) lives outside the site layout and redirects to the
  // default language, which is a setting.
  revalidatePath('/start/home')
}

/**
 * Invalidates every cached public page. Coarse on purpose: a category rename changes the
 * breadcrumb of every product in it, a settings change touches every page's header and
 * footer, and a product change alters "More from this category" on its neighbours. The
 * catalogue is small, so re-rendering pages on demand is far cheaper than getting an
 * invalidation rule wrong.
 */
export function revalidatePublicPages(): void {
  try {
    clearPublicPages()
    // Runs once the save has been answered, so the owner never waits for it.
    after(async () => {
      await new Promise((resolve) => setTimeout(resolve, SECOND_CLEAR_DELAY_MS))
      clearPublicPages()
    })
  } catch (error) {
    // Outside a Next.js request (seed script, integration tests) there is no cache to
    // invalidate; the Local API keeps working.
    const message = error instanceof Error ? error.message : String(error)
    if (!/static generation store|request store/i.test(message)) {
      console.error(`[revalidate] ${message}`)
    }
  }
}

export const revalidateAfterChange: CollectionAfterChangeHook = ({ doc, req }) => {
  // Safe to call before Payload commits the save: Next.js only queues the invalidation
  // here and applies it once the request handler has returned (route-module
  // `resolvePendingRevalidations`, the action handler for server actions), which is after
  // the commit. A page already being rendered at that moment is caught by the second clear
  // (verified against Next 16.4 / Payload 3.93; docs/improvements.md P1-2).
  if (!req.context?.disableRevalidate) {
    revalidatePublicPages()
  }
  return doc
}

/**
 * Products (P3-7): a draft save of a never-published product cannot affect any public
 * page, so skip the full-site cache purge until a product is published or unpublished.
 */
export const revalidateProductAfterChange: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  req,
}) => {
  if (req.context?.disableRevalidate) {
    return doc
  }
  const touchesPublic = doc?._status === 'published' || previousDoc?._status === 'published'
  if (touchesPublic) {
    revalidatePublicPages()
  }
  return doc
}

/** Skip cache purge when deleting an unpublished draft that never went live (P3-7). */
export const revalidateProductAfterDelete: CollectionAfterDeleteHook = ({ doc, req }) => {
  if (req.context?.disableRevalidate) {
    return doc
  }
  if (doc?._status === 'published' || Boolean(doc?.publishedAt)) {
    revalidatePublicPages()
  }
  return doc
}

/**
 * Media (P3-7): a brand-new photo upload (`create`) is not yet attached to any published
 * product or setting, so skip the full-site cache purge; updates (alt text / file swap)
 * and deletes still revalidate.
 */
export const revalidateMediaAfterChange: CollectionAfterChangeHook = ({ doc, operation, req }) => {
  if (!req.context?.disableRevalidate && operation !== 'create') {
    revalidatePublicPages()
  }
  return doc
}

export const revalidateAfterDelete: CollectionAfterDeleteHook = ({ doc, req }) => {
  if (!req.context?.disableRevalidate) {
    revalidatePublicPages()
  }
  return doc
}

export const revalidateGlobalAfterChange: GlobalAfterChangeHook = ({ doc, req }) => {
  if (!req.context?.disableRevalidate) {
    revalidatePublicPages()
  }
  return doc
}
