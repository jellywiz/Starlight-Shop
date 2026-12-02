'use client'

import { useId, useState, useSyncExternalStore } from 'react'

const noSubscription = () => () => undefined
// Touch screens only: a computer's share menu is less useful than a copied link (U6).
const deviceCanShare = () =>
  typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches
const serverCanShare = () => false

/**
 * Copies a value to the clipboard. When clipboard access is unavailable or denied, the
 * value is revealed in a selectable read-only field instead (spec section 8).
 *
 * `iconOnly` shows just the icon (a tick once copied); the label stays the button's
 * accessible name and its tooltip.
 *
 * With `share`, touch devices that have a share sheet (phones, iPads) open it instead,
 * so the link goes straight to WhatsApp, Messages, Instagram… (U6). Elsewhere, or if
 * sharing fails, the button copies as before. Detected after hydration, so the server
 * render is always the copy button.
 */
export function CopyButton({
  value,
  label,
  copiedLabel,
  failedLabel,
  className = 'btn-secondary',
  iconOnly = false,
  share,
}: {
  value: string
  label: string
  copiedLabel: string
  failedLabel: string
  className?: string
  iconOnly?: boolean
  share?: { label: string; title: string }
}) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  // False on the server and during hydration, then the device's real answer.
  const canShare = useSyncExternalStore(noSubscription, deviceCanShare, serverCanShare)
  const fallbackId = useId()
  const sharing = canShare && share !== undefined
  const text = state === 'copied' ? copiedLabel : sharing ? share.label : label

  const copy = async () => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('clipboard unavailable')
      }
      await navigator.clipboard.writeText(value)
      setState('copied')
      setTimeout(() => setState('idle'), 2500)
    } catch {
      setState('failed')
    }
  }
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        className={className}
        title={iconOnly ? text : undefined}
        aria-describedby={state === 'failed' ? fallbackId : undefined}
        data-share={sharing ? 'native' : undefined}
        onClick={async () => {
          if (sharing) {
            try {
              await navigator.share({ title: share.title, url: value })
              return
            } catch (error) {
              // Closing the share sheet is not a failure.
              if (error instanceof DOMException && error.name === 'AbortError') {
                return
              }
            }
          }
          await copy()
        }}
      >
        {sharing && state !== 'copied' ? (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5 fill-none stroke-current stroke-2"
          >
            <path d="M12 15V3m0 0-4 4m4-4 4 4" />
            <path d="M8 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-2" />
          </svg>
        ) : iconOnly && state === 'copied' ? (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5 fill-none stroke-current stroke-2"
          >
            <path d="m5 12 5 5L20 7" />
          </svg>
        ) : (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5 fill-none stroke-current stroke-2"
          >
            <rect x="9" y="9" width="11" height="11" rx="2" />
            <path d="M5 15V6a2 2 0 0 1 2-2h9" />
          </svg>
        )}
        {iconOnly ? <span className="sr-only">{text}</span> : text}
      </button>
      <span className="sr-only" aria-live="polite">
        {state === 'copied' ? copiedLabel : ''}
      </span>
      {state === 'failed' ? (
        <div id={fallbackId} className="text-sm">
          <p className="text-ink-soft">{failedLabel}</p>
          <input
            type="text"
            readOnly
            value={value}
            dir="ltr"
            className="input mt-1 select-all text-sm"
            onFocus={(event) => event.currentTarget.select()}
          />
        </div>
      ) : null}
    </div>
  )
}
