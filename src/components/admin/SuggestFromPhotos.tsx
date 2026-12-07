'use client'

import { useConfig, useField } from '@payloadcms/ui'
import React, { useState } from 'react'

import { type Locale, LOCALES } from '@/i18n/config'
import { relationIdOf } from '@/lib/admin-media'

import { useAdminText } from './useAdminText'

type Group = 'name' | 'description'
const GROUPS: Group[] = ['name', 'description']
type Key = `${Group}.${Locale}`
const KEYS = GROUPS.flatMap((group) => LOCALES.map((locale) => `${group}.${locale}` as Key))

type Status =
  | { state: 'idle' }
  | { state: 'working' }
  | { state: 'done'; previous: Partial<Record<Key, string>> }
  | { state: 'error'; message: string; detail?: string }

const text = (value: unknown) => (typeof value === 'string' ? value : '')

/**
 * "Suggest name and description from the photos" under the product's photos: Gemini looks
 * at the cover and the next photo (src/endpoints/suggestProduct.ts) and writes a name and a
 * short description in every language. It fills the empty boxes; when every box is filled
 * the button offers new wording instead. Undo puts back what was there; nothing is saved.
 */
export function SuggestFromPhotos() {
  const { t } = useAdminText()
  const {
    config: {
      routes: { api },
      serverURL,
    },
  } = useConfig()
  const photos = useField<unknown[]>({ path: 'photos' })
  const category = useField<unknown>({ path: 'category' })
  const fields: Record<Key, ReturnType<typeof useField<string>>> = {
    'name.ckb': useField<string>({ path: 'name.ckb' }),
    'name.ar': useField<string>({ path: 'name.ar' }),
    'name.en': useField<string>({ path: 'name.en' }),
    'description.ckb': useField<string>({ path: 'description.ckb' }),
    'description.ar': useField<string>({ path: 'description.ar' }),
    'description.en': useField<string>({ path: 'description.en' }),
  }
  const [status, setStatus] = useState<Status>({ state: 'idle' })

  const photoIds = Array.isArray(photos.value)
    ? photos.value.map(relationIdOf).filter((id) => id !== null)
    : []
  const values = Object.fromEntries(
    KEYS.map((key) => [key, text(fields[key].value).trim()]),
  ) as Record<Key, string>
  const empty = KEYS.filter((key) => !values[key])
  // Fill the empty boxes; when all are filled, the button offers new wording for all.
  const targets = empty.length > 0 ? empty : KEYS
  const busy = status.state === 'working'

  if (photoIds.length === 0) {
    return (
      <div className="sl-translate sl-suggest" data-testid="suggest">
        <p className="sl-translate__status">{t('suggest.needPhoto')}</p>
      </div>
    )
  }

  const suggest = async () => {
    setStatus({ state: 'working' })
    // What she already wrote guides the wording (her name wins over what Gemini sees).
    const written = GROUPS.map((group) =>
      LOCALES.map((locale) => values[`${group}.${locale}`]).find(Boolean),
    )
      .filter(Boolean)
      .join('\n')
      .slice(0, 500)
    try {
      const response = await fetch(`${serverURL}${api}/suggest-product`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photos: photoIds.slice(0, 8),
          category: relationIdOf(category.value) ?? undefined,
          ...(written ? { written } : {}),
        }),
      })
      const body = (await response.json().catch(() => null)) as {
        suggestion?: Record<Group, Record<Locale, string>>
        error?: string
        detail?: string
      } | null
      const suggestion = body?.suggestion
      if (!response.ok || !suggestion) {
        const key =
          body?.error === 'NOT_CONFIGURED'
            ? 'suggest.error.notConfigured'
            : body?.error === 'QUOTA'
              ? 'suggest.error.quota'
              : body?.error === 'NO_PHOTO'
                ? 'suggest.error.noPhoto'
                : 'suggest.error.failed'
        setStatus({
          state: 'error',
          message: t(key),
          // What went wrong, for whoever looks after the site (never the key).
          detail: body?.detail || (body ? undefined : `HTTP ${response.status}`),
        })
        return
      }
      const previous: Partial<Record<Key, string>> = {}
      for (const key of targets) {
        const [group, locale] = key.split('.') as [Group, Locale]
        const value = suggestion[group]?.[locale]
        if (typeof value === 'string' && value.trim()) {
          previous[key] = text(fields[key].value)
          fields[key].setValue(value.trim())
        }
      }
      setStatus({ state: 'done', previous })
    } catch {
      setStatus({ state: 'error', message: t('suggest.error.failed') })
    }
  }

  const undo = () => {
    if (status.state !== 'done') {
      return
    }
    for (const [key, value] of Object.entries(status.previous) as [Key, string][]) {
      fields[key].setValue(value)
    }
    setStatus({ state: 'idle' })
  }

  return (
    <div className="sl-translate sl-suggest" data-testid="suggest">
      <div className="sl-translate__buttons">
        <button
          type="button"
          className="sl-translate__button sl-suggest__button"
          disabled={busy}
          onClick={() => void suggest()}
          title={empty.length > 0 ? t('suggest.fillsHelp') : t('suggest.replaceHelp')}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="sl-translate__icon">
            <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" />
            <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />
          </svg>
          {busy
            ? t('suggest.working')
            : empty.length > 0
              ? t('suggest.button')
              : t('suggest.replace')}
        </button>
      </div>
      <p className="sl-translate__status" role="status" aria-live="polite">
        {status.state === 'done' ? (
          <>
            {t('suggest.done')}{' '}
            <button type="button" className="sl-translate__undo" onClick={undo}>
              {t('translate.undo')}
            </button>
          </>
        ) : status.state === 'error' ? (
          <>
            <span className="sl-translate__error">{status.message}</span>
            {status.detail ? <small className="sl-translate__detail">{status.detail}</small> : null}
          </>
        ) : null}
      </p>
    </div>
  )
}
