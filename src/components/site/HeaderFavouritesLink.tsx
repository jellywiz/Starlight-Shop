'use client'

import Link from 'next/link'
import { useSyncExternalStore } from 'react'

import type { Locale } from '@/i18n/config'
import { readFavourites, serverFavourites, subscribeFavourites } from '@/lib/site/favourites'

/**
 * Compact header heart button with a live plum count badge on phones and tablets whenever
 * at least one piece is saved, keeping the shortlist one tap away outside the drawer.
 */
export function HeaderFavouritesLink({ locale, label }: { locale: Locale; label: string }) {
  const count = useSyncExternalStore(
    subscribeFavourites,
    readFavourites,
    serverFavourites,
  ).length

  if (count === 0) {
    return null
  }

  const display = count > 99 ? '99+' : String(count)

  return (
    <Link
      href={`/${locale}/favourites`}
      aria-label={`${label} (${count})`}
      title={`${label} (${count})`}
      className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-accent transition-colors hover:bg-surface-2 sm:h-10 sm:w-10 lg:hidden"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-current">
        <path d="M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 10-7 10Z" />
      </svg>
      <span
        aria-hidden="true"
        className="absolute -top-0.5 -end-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-on-primary shadow-xs"
      >
        {display}
      </span>
    </Link>
  )
}
