'use client'

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react'

import { LOCALES, type Locale } from '@/i18n/config'

import { useAdminText } from './useAdminText'

const noSub = () => () => {}
const getOrigin = () => window.location.origin
const noOrigin = () => ''

type CopyStatus =
  { state: 'idle' } | { state: 'copied'; locale: Locale } | { state: 'failed'; url: string }

/**
 * "Copy customer link" with one button per language. `path` is the page's address after the
 * language, e.g. "products/star-necklace".
 */
export function CopyLinkButtons({ path }: { path: string }) {
  const { t } = useAdminText()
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

  if (!origin) {
    return null
  }

  const copyLink = async (locale: Locale) => {
    const url = `${origin}/${locale}/${path}`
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
