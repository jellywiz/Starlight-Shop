'use client'

import { useSyncExternalStore } from 'react'

import {
  readFavourites,
  serverFavourites,
  subscribeFavourites,
  toggleFavourite,
} from '@/lib/site/favourites'

export type FavouriteLabels = { save: string; saved: string }

/**
 * The heart that saves a piece to this browser's Saved list (U14). A toggle button: its
 * name stays "Save <piece>", `aria-pressed` says whether it is saved. Before hydration
 * (and without JavaScript) it shows as not saved and does nothing.
 */
export function FavouriteButton({
  slug,
  name,
  labels,
  variant,
}: {
  slug: string
  name: string
  labels: FavouriteLabels
  variant: 'card' | 'page' | 'sticky'
}) {
  const saved = useSyncExternalStore(
    subscribeFavourites,
    readFavourites,
    serverFavourites,
  ).includes(slug)
  const title = saved ? labels.saved : labels.save
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`${labels.save}: ${name}`}
      title={title}
      data-testid="favourite-button"
      onClick={() => toggleFavourite(slug)}
      className={
        variant === 'card'
          ? 'favourite-button favourite-button--card absolute end-2 top-2 z-10'
          : variant === 'sticky'
            ? 'favourite-button btn-secondary h-11 w-11 shrink-0 p-0'
            : 'favourite-button btn-secondary h-12 w-12 p-0'
      }
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className={`h-5 w-5 stroke-current stroke-2 ${saved ? 'fill-current' : 'fill-none'}`}
      >
        <path d="M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 10-7 10Z" />
      </svg>
    </button>
  )
}
