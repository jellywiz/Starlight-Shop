'use client'

import { useEffect, useState } from 'react'

/**
 * Frosted purple "Back to top" button for long catalogue and home pages. Appears gently
 * after scrolling down 560 px; not mounted on product pages so it never overlaps the
 * mobile sticky enquiry bar.
 */
export function BackToTop({ label }: { label: string }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 560)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      onClick={() => {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
      }}
      className={`fixed bottom-5 end-4 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-primary/20 bg-surface/90 text-accent shadow-card-hover backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-surface hover:text-heading sm:bottom-6 sm:end-6 ${
        visible ? 'pointer-events-auto translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'
      }`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-2">
        <path d="m6 14 6-6 6 6" />
      </svg>
    </button>
  )
}
