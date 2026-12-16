'use client'

import { useListDrawerContext } from '@payloadcms/ui'
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react'

import type { Locale } from '@/i18n/config'

const noSub = () => () => {}
const getOrigin = () => window.location.origin
const noOrigin = () => ''

/**
 * One-tap "Copy customer link" icon button beside a published product in the admin list.
 * Hidden inside "Choose from existing" drawers so selection rows stay clean.
 */
export function QuickCopyLink({
  slug,
  locale,
  label,
  copiedLabel,
}: {
  slug: string
  locale: Locale
  label: string
  copiedLabel: string
}) {
  const { drawerSlug } = useListDrawerContext()
  const origin = useSyncExternalStore(noSub, getOrigin, noOrigin)
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [])

  if (drawerSlug || !origin) {
    return null
  }

  const onCopy = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()
    const url = `${origin}/${locale}/products/${encodeURIComponent(slug)}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
      timerRef.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked: the product edit form has a full fallback copy box.
    }
  }

  return (
    <button
      type="button"
      className={`sl-quick-copy${copied ? ' sl-quick-copy--copied' : ''}`}
      aria-label={copied ? copiedLabel : label}
      title={copied ? copiedLabel : label}
      onClick={(event) => void onCopy(event)}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="sl-translate__icon">
        {copied ? (
          <path d="m5 12 5 5L20 7" />
        ) : (
          <>
            <rect x="9" y="9" width="11" height="11" rx="2" />
            <path d="M5 15V6a2 2 0 0 1 2-2h9" />
          </>
        )}
      </svg>
    </button>
  )
}
