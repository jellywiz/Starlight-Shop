'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import type { Locale } from '@/i18n/config'
import { t } from '@/i18n/dictionary'
import { readFavourites, subscribeFavourites } from '@/lib/site/favourites'

/**
 * Brief frosted toast shown when a shopper saves a piece, giving them a one-tap shortcut
 * to `/favourites` where they can send their full shortlist on Instagram.
 */
export function SavedToast({
  locale,
  savedLabel,
  viewSavedTemplate,
}: {
  locale: Locale
  savedLabel: string
  viewSavedTemplate: string
}) {
  const pathname = usePathname()
  const [count, setCount] = useState<number | null>(null)
  const prevCountRef = useRef<number | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    prevCountRef.current = readFavourites().length
    return subscribeFavourites(() => {
      const next = readFavourites().length
      const prev = prevCountRef.current ?? next
      prevCountRef.current = next
      if (next > prev && pathname !== `/${locale}/favourites`) {
        setCount(next)
        if (timerRef.current) {
          clearTimeout(timerRef.current)
        }
        timerRef.current = setTimeout(() => setCount(null), 3200)
      } else if (next === 0) {
        setCount(null)
      }
    })
  }, [locale, pathname])

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [])

  if (count === null || pathname === `/${locale}/favourites`) {
    return null
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 start-1/2 z-40 -translate-x-1/2 sm:bottom-6"
    >
      <div className="flex items-center gap-3 rounded-full border border-primary/20 bg-surface/95 px-4 py-2 text-sm shadow-card-hover backdrop-blur-md">
        <span className="inline-flex items-center gap-1.5 font-medium text-heading">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-accent text-accent">
            <path d="M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 10-7 10Z" />
          </svg>
          {savedLabel}
        </span>
        <span aria-hidden="true" className="h-3.5 w-px bg-line" />
        <Link
          href={`/${locale}/favourites`}
          onClick={() => setCount(null)}
          className="font-semibold text-accent underline-offset-4 hover:underline"
        >
          {t(viewSavedTemplate, { count })}
        </Link>
      </div>
    </div>
  )
}
