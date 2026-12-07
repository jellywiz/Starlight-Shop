'use client'

import { useConfig, useField } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

import { type Locale, LOCALES } from '@/i18n/config'

import {
  AI_PROVIDERS,
  type AiFailure,
  type AiProvider,
  aiErrorKey,
  aiFailureDetail,
  answeredBy,
  ProviderBadge,
} from './aiClient'
import { useAdminText } from './useAdminText'

type Status =
  | { state: 'idle' }
  | { state: 'working'; from: Locale; provider: AiProvider }
  | {
      state: 'done'
      filled: Locale[]
      previous: Partial<Record<Locale, string>>
      provider: AiProvider
      fellBackFrom: AiProvider | null
    }
  | { state: 'error'; message: string; detail?: string }

const text = (value: unknown) => (typeof value === 'string' ? value : '')

/**
 * The Translate buttons under every Kurdish / Arabic / English field (src/fields/translated.ts).
 * Write in any one language, tap "Translate from …" with Gemini or Claude, and the empty
 * languages are filled; if the tapped one fails, the other one answers automatically.
 * When all three are filled, nothing shows until the owner types in one of them; then one
 * button redoes the other two from it. Nothing is saved: the owner reads the result, can
 * Undo, and saves as usual. Machine translation, Kurdish especially, needs a human read
 * before publishing.
 */
export function TranslateButton({ path }: { path: string }) {
  const { t } = useAdminText()
  const {
    config: {
      routes: { api },
      serverURL,
    },
  } = useConfig()
  // This button is a sibling of the language inputs inside the field's group.
  const base = path.split('.').slice(0, -1).join('.')
  const fields = {
    ckb: useField<string>({ path: `${base}.ckb` }),
    ar: useField<string>({ path: `${base}.ar` }),
    en: useField<string>({ path: `${base}.en` }),
  } satisfies Record<Locale, unknown>
  const [status, setStatus] = useState<Status>({ state: 'idle' })
  // The language the owner last typed in (real typing only: filled-in translations do not
  // fire input events). Inputs are named after their path: name.en → #field-name__en.
  const [typedIn, setTypedIn] = useState<Locale | null>(null)
  useEffect(() => {
    const ids = new Map(LOCALES.map((l) => [`field-${base.replaceAll('.', '__')}__${l}`, l]))
    const onInput = (event: Event) => {
      const id = (event.target as HTMLElement | null)?.id
      const locale = id ? ids.get(id) : undefined
      if (locale) {
        setTypedIn(locale)
      }
    }
    document.addEventListener('input', onInput, true)
    return () => document.removeEventListener('input', onInput, true)
  }, [base])

  const values = Object.fromEntries(
    LOCALES.map((locale) => [locale, text(fields[locale].value).trim()]),
  ) as Record<Locale, string>
  const filled = LOCALES.filter((locale) => values[locale])
  const empty = LOCALES.filter((locale) => !values[locale])
  // While a language is empty: every written one (the one just typed in first). When all
  // three are filled: only the one just typed in, and nothing on a form just opened.
  const typed = typedIn && values[typedIn] ? typedIn : null
  const sources =
    empty.length > 0
      ? [...filled].sort((a, b) => Number(b === typed) - Number(a === typed))
      : typed
        ? [typed]
        : []
  if (sources.length === 0 && status.state === 'idle') {
    return null
  }
  // Fill the empty languages; when none is empty, replace the other two.
  const targetsFor = (from: Locale) =>
    empty.length > 0 ? empty : LOCALES.filter((locale) => locale !== from)
  const busy = status.state === 'working'

  const translate = async (from: Locale, provider: AiProvider) => {
    const to = targetsFor(from)
    setStatus({ state: 'working', from, provider })
    try {
      const response = await fetch(`${serverURL}${api}/translate`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to, text: values[from], provider }),
      })
      const body = (await response.json().catch(() => null)) as
        | (AiFailure & {
            translations?: Partial<Record<Locale, string>>
            provider?: AiProvider
            fellBackFrom?: AiProvider | null
          })
        | null
      if (!response.ok || !body?.translations) {
        setStatus({
          state: 'error',
          message: t(aiErrorKey('translate', body?.error)),
          detail: aiFailureDetail(body, response.status),
        })
        return
      }
      const previous: Partial<Record<Locale, string>> = {}
      const done: Locale[] = []
      for (const locale of to) {
        const value = body.translations[locale]
        if (value) {
          previous[locale] = text(fields[locale].value)
          fields[locale].setValue(value)
          done.push(locale)
        }
      }
      setStatus({
        state: 'done',
        filled: done,
        previous,
        provider: body.provider ?? provider,
        fellBackFrom: body.fellBackFrom ?? null,
      })
    } catch {
      setStatus({ state: 'error', message: t('translate.error.failed') })
    }
  }

  const undo = () => {
    if (status.state !== 'done') {
      return
    }
    for (const locale of status.filled) {
      fields[locale].setValue(status.previous[locale] ?? '')
    }
    setStatus({ state: 'idle' })
  }

  return (
    <div className="sl-translate" data-testid="translate">
      <div className="sl-translate__buttons">
        {sources.flatMap((from) =>
          AI_PROVIDERS.map((provider) => (
            <button
              key={`${from}-${provider}`}
              type="button"
              className="sl-translate__button"
              disabled={busy}
              onClick={() => void translate(from, provider)}
              title={t(empty.length > 0 ? 'translate.fills' : 'translate.replaces', {
                languages: targetsFor(from)
                  .map((l) => t(`translate.lang.${l}`))
                  .join(', '),
              })}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="sl-translate__icon">
                <path d="M4 5h9M8.5 3v2M6 5c.8 3.2 3 5.8 6 7M11 5c-.8 3.6-3.4 6.6-7 8" />
                <path d="m13 21 4-10 4 10M14.5 17.5h5" />
              </svg>
              {busy && status.from === from && status.provider === provider
                ? t('translate.working')
                : t(empty.length > 0 ? 'translate.from' : 'translate.replaceFrom', {
                    language: t(`translate.lang.${from}`),
                  })}
              <ProviderBadge provider={provider} />
            </button>
          )),
        )}
      </div>
      <p className="sl-translate__status" role="status" aria-live="polite">
        {status.state === 'done' ? (
          <>
            {t('translate.done', {
              languages: status.filled.map((l) => t(`translate.lang.${l}`)).join(', '),
            })}{' '}
            {answeredBy(t, status.provider, status.fellBackFrom)}{' '}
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
