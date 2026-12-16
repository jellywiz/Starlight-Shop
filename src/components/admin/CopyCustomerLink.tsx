'use client'

import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react'

import { LOCALES, type Locale } from '@/i18n/config'

import { useAdminText } from './useAdminText'

const noSub = () => () => {}
const getOrigin = () => window.location.origin
const noOrigin = () => ''

type CopyStatus =
  | { state: 'idle' }
  | { state: 'copied'; locale: Locale }
  | { state: 'failed'; url: string }

/**
 * One-tap "Copy customer link" bar inside the Share section of a published product:
 * copies the canonical Kurdish, Arabic, or English product URL straight to the clipboard
 * so the owner can paste it into Instagram DMs without leaving `/admin`.
 */
export function CopyCustomerLink() {
  const { t } = useAdminText()
  const { hasPublishedDoc } = useDocumentInfo()
  const slug = useFormFields(([fields]) =>
    typeof fields.slug?.value === 'string' ? fields.slug.value : '',
  )
  const origin = useSyncExternalStore(noSub, getOrigin, noOrigin)
  const [status, setStatus] = useState<CopyStatus>({ state: 'idle' })
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [])

  if (!hasPublishedDoc || !slug || !origin) {
    return null
  }

  const copyLink = async (locale: Locale) => {
    const url = `${origin}/${locale}/products/${encodeURIComponent(slug)}`
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('clipboard unavailable')
      }
      await navigator.clipboard.writeText(url)
      setStatus({ state: 'copied', locale })
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
      timerRef.current = setTimeout(() => setStatus({ state: 'idle' }), 2500)
    } catch {
      setStatus({ state: 'failed', url })
    }
  }

  return (
    <div className="sl-copy-links" data-testid="copy-customer-link">
      <p className="sl-copy-links__title">{t('links.title')}</p>
      <div className="sl-copy-links__buttons" role="group" aria-label={t('links.title')}>
        {LOCALES.map((locale) => {
          const copied = status.state === 'copied' && status.locale === locale
          return (
            <button
              key={locale}
              type="button"
              className={`sl-translate__button${copied ? ' sl-copy-links__button--copied' : ''}`}
              onClick={() => void copyLink(locale)}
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
              <span>{t(`translate.lang.${locale}`)}</span>
            </button>
          )
        })}
      </div>
      <p className="sl-translate__status" role="status" aria-live="polite">
        {status.state === 'copied'
          ? t('links.copied', { language: t(`translate.lang.${status.locale}`) })
          : status.state === 'failed'
            ? t('links.copyFailed')
            : null}
      </p>
      {status.state === 'failed' ? (
        <input
          type="text"
          readOnly
          dir="ltr"
          value={status.url}
          className="sl-copy-links__fallback"
          onFocus={(event) => event.currentTarget.select()}
        />
      ) : null}
    </div>
  )
}
