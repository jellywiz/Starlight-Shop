'use client'

import { useEffect, useId, useRef, useState } from 'react'

import { InstagramIcon } from '@/components/site/InstagramLink'

/**
 * Copies synchronously inside the tap, before the browser leaves for Instagram: once the
 * Instagram app or tab takes focus, the asynchronous Clipboard API is often refused.
 */
function copyNow(text: string): boolean {
  const active = document.activeElement as HTMLElement | null
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  // 16px avoids iOS zooming in; off-screen so nothing flashes.
  area.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0;font-size:16px'
  document.body.appendChild(area)
  let copied = false
  try {
    area.select()
    area.setSelectionRange(0, text.length)
    copied = document.execCommand('copy')
  } catch {
    copied = false
  } finally {
    area.remove()
    active?.focus({ preventScroll: true })
  }
  return copied
}

/** Iraq's day (UTC+3), matching src/lib/enquiries.ts. */
const today = () => new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10)

/** Sends the tap for counting without delaying the visit to Instagram; never fails. */
function countEnquiry(slugs: string[]) {
  try {
    const day = today()
    const fresh = slugs.filter((slug) => {
      const key = `sl-enquired:${slug}`
      if (localStorage.getItem(key) === day) {
        return false
      }
      localStorage.setItem(key, day)
      return true
    })
    if (fresh.length > 0) {
      void fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slugs: fresh }),
        keepalive: true,
      }).catch(() => undefined)
    }
  } catch {
    // Storage blocked (private mode): not counted.
  }
}

/**
 * "Enquire on Instagram" that also puts the product's link on the clipboard, so the
 * visitor only has to paste it into the message (the shop then knows which piece they
 * mean). A plain link to the shop's Instagram chat (`ig.me/m/<handle>`, derived from the
 * confirmed profile), so the conversation opens straight away instead of the profile: no
 * message prefilling and no Instagram API (spec section 8). Without JavaScript it is an
 * ordinary link.
 *
 * `countSlugs`: the pieces this tap asks about, counted anonymously for the owner's
 * "Most asked about" (src/lib/enquiries.ts), at most once a day per piece per browser.
 */
export function EnquireLink({
  href,
  label,
  shortLabel,
  copyValue,
  copiedLabel,
  failedLabel,
  closeLabel,
  opensInNewTab,
  className,
  toastPlacement = 'above',
  countSlugs = [],
}: {
  href: string
  label: string
  shortLabel?: string
  copyValue: string
  copiedLabel: string
  failedLabel: string
  closeLabel: string
  opensInNewTab: string
  className: string
  toastPlacement?: 'above' | 'below'
  countSlugs?: string[]
}) {
  const [copied, setCopied] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const fieldRef = useRef<HTMLTextAreaElement>(null)
  const recoveryId = useId()
  const [recovered, setRecovered] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current)
      }
    },
    [],
  )

  const showCopied = () => {
    setCopied(true)
    if (timer.current) {
      clearTimeout(timer.current)
    }
    // Long enough to still be there when the visitor comes back from Instagram.
    timer.current = setTimeout(() => setCopied(false), 8000)
  }

  return (
    <div className="relative">
      <a
        href={href}
        className={className}
        target="_blank"
        rel="noopener noreferrer external"
        data-testid="enquire-link"
        onClick={(event) => {
          countEnquiry(countSlugs)
          if (copyNow(copyValue)) {
            showCopied()
            return
          }
          // Keep the visitor here if copying failed. A real second tap opens Instagram,
          // so asynchronous clipboard access cannot lose focus or trigger popup blocking.
          event.preventDefault()
          setRecovered(false)
          dialogRef.current?.showModal()
          fieldRef.current?.focus()
          fieldRef.current?.select()
          void (async () => {
            try {
              await navigator.clipboard.writeText(copyValue)
              setRecovered(true)
            } catch {
              // The selected text remains available for manual copying.
            }
          })()
        }}
      >
        <InstagramIcon />
        <span className={shortLabel ? 'sr-only' : undefined}>{label}</span>
        {shortLabel ? <span aria-hidden="true">{shortLabel}</span> : null}
        <span className="sr-only"> ({opensInNewTab})</span>
      </a>
      <p
        aria-live="polite"
        aria-atomic="true"
        data-testid="enquire-copied"
        className={
          copied
            ? `absolute end-0 z-10 w-64 max-w-[80vw] rounded-xl bg-surface-3 px-3 py-2 text-sm font-medium text-heading shadow-lg ring-1 ring-accent-soft/40 ring-inset ${
                toastPlacement === 'above' ? 'bottom-full mb-2' : 'top-full mt-2'
              }`
            : 'sr-only'
        }
      >
        {copied ? copiedLabel : ''}
      </p>
      <dialog
        ref={dialogRef}
        aria-labelledby={recoveryId}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-line bg-surface p-5 text-ink shadow-lg backdrop:bg-plum-950/80"
      >
        <div className="flex flex-col gap-4">
          <p id={recoveryId} className="text-sm text-ink-soft" aria-live="polite">
            {recovered ? copiedLabel : failedLabel}
          </p>
          <textarea
            ref={fieldRef}
            aria-labelledby={recoveryId}
            readOnly
            value={copyValue}
            dir="auto"
            rows={3}
            className="input w-full select-all text-base"
            onFocus={(event) => event.currentTarget.select()}
          />
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer external"
            className={className}
            onClick={() => dialogRef.current?.close()}
          >
            <InstagramIcon />
            <span>{label}</span>
            <span className="sr-only"> ({opensInNewTab})</span>
          </a>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => dialogRef.current?.close()}
          >
            {closeLabel}
          </button>
        </div>
      </dialog>
    </div>
  )
}
