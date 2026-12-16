'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

import { LinkDot } from './LinkPending'

type Item = { href: string; label: string }

/**
 * Accessible disclosure menu for narrow screens: button + navigation list. Optional
 * `children` are shown under the links (the languages have their own header button, see
 * LanguageMenu).
 */
export function MobileMenu({
  items,
  openLabel,
  closeLabel,
  navLabel,
  children,
}: {
  items: Item[]
  openLabel: string
  closeLabel: string
  navLabel: string
  children?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const pathname = usePathname()
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) {
      return
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setOpen(false)
      }
    }
    const onPopState = () => setOpen(false)
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('popstate', onPopState)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('popstate', onPopState)
    }
  }, [open])

  return (
    <div ref={containerRef} className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        className="rounded-full p-1.5 text-emphasis hover:bg-surface-2 sm:p-2"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="sr-only">{open ? closeLabel : openLabel}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-6 w-6 fill-none stroke-current stroke-2"
        >
          {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      <nav
        id={id}
        aria-label={navLabel}
        hidden={!open}
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest('a')) setOpen(false)
        }}
        className="absolute inset-x-0 top-full z-40 border-t border-line bg-surface shadow-lg"
      >
        <ul className="flex flex-col p-2">
          {items.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="block rounded-xl px-3 py-3 text-base text-ink hover:bg-surface-2"
                aria-current={pathname === item.href ? 'page' : undefined}
                onClick={() => setOpen(false)}
              >
                {item.label}
                <LinkDot />
              </Link>
            </li>
          ))}
        </ul>
        {children ? <div className="border-t border-line px-3 py-3">{children}</div> : null}
      </nav>
    </div>
  )
}
