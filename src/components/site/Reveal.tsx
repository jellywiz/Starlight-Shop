'use client'

import { type ReactNode, useEffect, useRef, useState } from 'react'

/**
 * Gentle scroll-in reveal for below-the-fold sections. Progressive enhancement: server HTML
 * is always visible (zero LCP impact, works without JS), and only sections that start below
 * the viewport fold fade upward when scrolled into view. Disabled under reduced motion.
 */
export function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'idle' | 'pending' | 'visible'>('idle')

  useEffect(() => {
    const el = ref.current
    if (
      !el ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return
    }
    const rect = el.getBoundingClientRect()
    // Already in or above the viewport on load: keep visible immediately.
    if (rect.top < window.innerHeight * 0.95) {
      return
    }
    setState('pending')
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setState('visible')
          observer.disconnect()
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      data-reveal={state === 'idle' ? undefined : state}
      className={`sl-reveal${className ? ` ${className}` : ''}`}
    >
      {children}
    </div>
  )
}
