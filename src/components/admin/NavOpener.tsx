'use client'

import { useNav } from '@payloadcms/ui'
import { useEffect } from 'react'

/** Wide enough to keep the menu beside the page (iPad landscape), but below Payload's 1440 px. */
const SIDE_BY_SIDE = '(min-width: 1025px) and (max-width: 1440px)'

/**
 * Payload keeps the menu closed below 1440 px, so on an iPad in landscape the owner had to
 * open it with ☰ on every visit although there is room for it (A3, docs/improvements.md).
 * This opens it once the admin has loaded, and again when the iPad is turned to landscape.
 * Closing it with the arrow still works until the next visit.
 */
export function NavOpener() {
  const { hydrated, setNavOpen } = useNav()

  useEffect(() => {
    if (!hydrated) {
      return
    }
    const query = window.matchMedia(SIDE_BY_SIDE)
    // After Payload's own effect, which closes the menu when the size class changes.
    const open = () => {
      if (query.matches) {
        window.setTimeout(() => setNavOpen(true), 0)
      }
    }
    open()
    query.addEventListener('change', open)
    return () => query.removeEventListener('change', open)
  }, [hydrated, setNavOpen])

  return null
}
