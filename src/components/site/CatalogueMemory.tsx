'use client'

import { useSearchParams } from 'next/navigation'
import { useEffect } from 'react'

import type { Locale } from '@/i18n/config'
import {
  readCatalogueSpot,
  requestRestore,
  saveCatalogueSpot,
  takeRestore,
} from '@/lib/site/catalogue-return'

// The browser's Back and Forward buttons return to a catalogue page as well: remember that
// the next catalogue page comes from history, so it also scrolls back to where it was.
/** This page's address, with the query written the way useSearchParams writes it. */
function currentUrl(): string {
  const search = new URLSearchParams(window.location.search).toString()
  return `${window.location.pathname}${search ? `?${search}` : ''}`
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => requestRestore(currentUrl()))
}

const USER_INPUT = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const

/**
 * Scrolls back to `y` once the results are laid out, and again over the next half second:
 * the router and the browser's own history handling can move the page once more right after
 * it shows. Stops as soon as the visitor scrolls or taps themselves. Returns a cancel.
 */
function restoreScroll(y: number): () => void {
  const timers: ReturnType<typeof setTimeout>[] = []
  let frame = 0
  const stop = () => {
    cancelAnimationFrame(frame)
    timers.forEach(clearTimeout)
    USER_INPUT.forEach((type) => window.removeEventListener(type, stop))
  }
  const apply = () => {
    if (Math.abs(window.scrollY - y) > 2) {
      window.scrollTo({ top: y, behavior: 'instant' })
    }
  }
  USER_INPUT.forEach((type) => window.addEventListener(type, stop, { passive: true }))
  frame = requestAnimationFrame(apply)
  for (const delay of [60, 150, 300, 500]) {
    timers.push(setTimeout(apply, delay))
  }
  timers.push(setTimeout(stop, 520))
  return stop
}

/**
 * Remembers the catalogue page being looked at (filters, sort, page) and the scroll
 * position, for the "Products" link on a piece (BackToCatalogue) and the Back button, and
 * scrolls back to that position when the visitor returns. Renders nothing.
 */
export function CatalogueMemory({ locale }: { locale: Locale }) {
  const search = useSearchParams().toString()

  useEffect(() => {
    const url = `/${locale}/products${search ? `?${search}` : ''}`
    const restoreFor = takeRestore()
    const saved = readCatalogueSpot(locale)
    let stopRestore = () => {}
    if (restoreFor === url && saved?.url === url && saved.y > 0) {
      stopRestore = restoreScroll(saved.y)
    } else if (saved?.url !== url) {
      // New results (a filter changed): remember them from wherever the page now is.
      saveCatalogueSpot(locale, { url, y: window.scrollY })
    }

    let frame = 0
    const remember = () => {
      if (frame) {
        return
      }
      frame = requestAnimationFrame(() => {
        frame = 0
        // Leaving for a piece scrolls the new page to the top before this page is gone:
        // only a scroll of these very results counts.
        if (currentUrl() === url) {
          saveCatalogueSpot(locale, { url, y: window.scrollY })
        }
      })
    }
    window.addEventListener('scroll', remember, { passive: true })
    return () => {
      stopRestore()
      window.removeEventListener('scroll', remember)
      if (frame) {
        cancelAnimationFrame(frame)
      }
    }
  }, [locale, search])

  return null
}
