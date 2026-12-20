'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'

import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionary'
import type { CatalogItem } from '@/lib/catalog/types'
import {
  clearFavourites,
  readFavourites,
  serverFavourites,
  subscribeFavourites,
} from '@/lib/site/favourites'

import { CopyButton } from './CopyButton'
import { EnquireLink } from './EnquireLink'
import { ProductGrid } from './ProductGrid'
import { GridSkeleton } from './Skeleton'

const COLUMNS = 'md:grid-cols-3 xl:grid-cols-4'

type Loaded =
  { state: 'loading' } | { state: 'failed' } | { state: 'ready'; key: string; items: CatalogItem[] }

/**
 * The Saved page body (U14): the pieces saved in this browser with their current price
 * and availability, and one button that copies the list (names and links) and opens the
 * shop's Instagram, like "Enquire on Instagram" does for one piece.
 */
export function FavouritesList({
  locale,
  dict,
  instagramUrl,
  productBase,
}: {
  locale: Locale
  dict: Dictionary
  instagramUrl: string
  /** The canonical address of this language's product pages, without a trailing slash. */
  productBase: string
}) {
  const slugs = useSyncExternalStore(subscribeFavourites, readFavourites, serverFavourites)
  // Hydrated yet? The server (and the first render) cannot know what this browser saved.
  const hydrated = useSyncExternalStore(
    subscribeFavourites,
    () => true,
    () => false,
  )
  const key = slugs.join(',')
  const [loaded, setLoaded] = useState<Loaded>({ state: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [confirmClear, setConfirmClear] = useState(false)

  const load = useCallback(
    async (signal: AbortSignal) => {
      const params = new URLSearchParams({ locale, slugs: key })
      const response = await fetch(`/api/favourites?${params}`, { signal })
      if (!response.ok) {
        throw new Error(`favourites ${response.status}`)
      }
      const body = (await response.json()) as { items: CatalogItem[] }
      return body.items
    },
    [key, locale],
  )

  useEffect(() => {
    if (!hydrated || key === '') {
      return
    }
    const abort = new AbortController()
    load(abort.signal).then(
      (items) => setLoaded({ state: 'ready', key, items }),
      () => {
        if (!abort.signal.aborted) {
          setLoaded({ state: 'failed' })
        }
      },
    )
    return () => abort.abort()
  }, [hydrated, key, load, attempt])

  if (!hydrated) {
    return <GridSkeleton count={2} columns={COLUMNS} />
  }

  if (key === '') {
    return (
      <div className="card flex flex-col items-center gap-4 px-6 py-10 text-center sm:p-12">
        <span
          aria-hidden="true"
          className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-2 text-accent ring-1 ring-primary/15"
        >
          <svg viewBox="0 0 24 24" className="h-7 w-7 fill-none stroke-current stroke-2">
            <path d="M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 10-7 10Z" />
          </svg>
        </span>
        <p className="max-w-md text-ink-soft">{dict.favourites.empty}</p>
        <Link href={`/${locale}/products`} className="btn-primary px-6 py-3">
          {dict.favourites.browse}
        </Link>
      </div>
    )
  }

  if (loaded.state === 'failed') {
    return (
      <div role="alert" className="card flex flex-col items-start gap-4 p-6 sm:p-8">
        <p className="text-ink-soft">{dict.favourites.failed}</p>
        <button
          type="button"
          className="btn-secondary px-5 py-2.5"
          onClick={() => {
            setLoaded({ state: 'loading' })
            setAttempt((n) => n + 1)
          }}
        >
          {dict.favourites.retry}
        </button>
      </div>
    )
  }

  // While a removal reloads the list, keep showing what is known minus the removed piece.
  const items =
    loaded.state === 'ready'
      ? loaded.key === key
        ? loaded.items
        : loaded.items.filter((item) => slugs.includes(item.slug))
      : null
  if (items === null) {
    return (
      <div aria-busy="true">
        <p className="sr-only" role="status">
          {dict.favourites.loading}
        </p>
        <GridSkeleton count={Math.min(slugs.length, 4)} columns={COLUMNS} />
      </div>
    )
  }
  if (items.length === 0) {
    return (
      <div className="card flex flex-col items-start gap-4 p-6 sm:p-8">
        <p className="text-ink-soft">{dict.favourites.empty}</p>
        <Link href={`/${locale}/products`} className="btn-primary px-5 py-2.5">
          {dict.favourites.browse}
        </Link>
      </div>
    )
  }

  const message = [
    dict.favourites.listIntro,
    ...items.map((item) => `• ${item.name}: ${productBase}/${encodeURIComponent(item.slug)}`),
  ].join('\n')

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-start gap-2.5">
          <EnquireLink
            href={instagramUrl}
            label={dict.favourites.send}
            copyValue={message}
            copiedLabel={dict.favourites.sendCopied}
            failedLabel={dict.product.copyFailed}
            closeLabel={dict.common.close}
            countSlugs={items.map((item) => item.slug)}
            opensInNewTab={dict.common.opensInNewTab}
            className="btn-instagram px-6 py-3 text-base"
            toastPlacement="below"
          />
          <CopyButton
            value={message}
            label={dict.favourites.copyList}
            copiedLabel={dict.favourites.listCopied}
            failedLabel={dict.product.copyFailed}
            className="btn-secondary h-12 w-12 shrink-0 p-0"
            iconOnly
          />
        </div>
        {confirmClear ? (
          <div className="flex items-center gap-2" role="group" aria-label={dict.favourites.clear}>
            <button
              type="button"
              className="btn-secondary h-11 border-primary/40 px-4 text-sm text-primary"
              onClick={() => {
                clearFavourites()
                setConfirmClear(false)
              }}
            >
              {dict.favourites.clearConfirm}
            </button>
            <button
              type="button"
              className="btn-ghost h-11 px-3 text-sm"
              onClick={() => setConfirmClear(false)}
            >
              {dict.favourites.cancel}
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn-ghost h-11 px-3 text-sm text-ink-soft hover:text-heading"
            onClick={() => setConfirmClear(true)}
          >
            {dict.favourites.clear}
          </button>
        )}
      </div>
      <details className="rounded-2xl border border-line bg-surface-2/60 px-4 py-3 text-sm">
        <summary className="cursor-pointer font-medium text-heading select-none">
          {dict.favourites.previewMessage}
        </summary>
        <pre className="mt-3 whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-ink-soft">
          {message}
        </pre>
      </details>
      <ProductGrid items={items} locale={locale} dict={dict} headingLevel="h2" />
    </div>
  )
}
