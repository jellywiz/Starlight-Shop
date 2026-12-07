'use client'

import { useForm, useFormFields } from '@payloadcms/ui'
import React, { useState } from 'react'

import { type Locale, LOCALES } from '@/i18n/config'
import {
  PRODUCT_TEXT_FIELDS,
  type ProductTextField,
  planTranslations,
  type TextValues,
} from '@/lib/translate-all'

import {
  AI_PROVIDERS,
  type AiFailure,
  type AiProvider,
  aiErrorKey,
  aiFailureDetail,
  answeredBy,
  ProviderBadge,
  useApiBase,
} from './aiClient'
import { useAdminText } from './useAdminText'

type Filled = { path: string; previous: string }

type Status =
  | { state: 'idle' }
  | { state: 'working'; provider: AiProvider; done: number; total: number }
  | {
      state: 'done'
      filled: Filled[]
      fields: ProductTextField[]
      provider: AiProvider
      fellBackFrom: AiProvider | null
    }
  | { state: 'error'; filled: Filled[]; message: string; detail?: string }

const text = (value: unknown) => (typeof value === 'string' ? value : '')

/**
 * "Translate the whole product" at the top of the product form: one tap (Gemini or Claude,
 * the other one answering if it fails) fills every empty language of the name,
 * description and details, each from the language she wrote most in
 * (src/lib/translate-all.ts). Nothing is saved; Undo puts everything back.
 */
export function TranslateAll() {
  const { t } = useAdminText()
  const { serverURL, api } = useApiBase()
  const { dispatchFields, setModified } = useForm()
  const values = useFormFields(([fields]) => {
    const result = {} as TextValues
    for (const field of PRODUCT_TEXT_FIELDS) {
      result[field] = Object.fromEntries(
        LOCALES.map((locale) => [locale, text(fields[`${field}.${locale}`]?.value)]),
      ) as Record<Locale, string>
    }
    return result
  })
  const [status, setStatus] = useState<Status>({ state: 'idle' })
  const steps = planTranslations(values)
  const busy = status.state === 'working'

  if (steps.length === 0 && status.state === 'idle') {
    return null
  }

  const set = (path: string, value: string) => {
    dispatchFields({ type: 'UPDATE', path, value })
    setModified(true)
  }

  const run = async (provider: AiProvider) => {
    const filled: Filled[] = []
    const fields: ProductTextField[] = []
    let answered: { provider: AiProvider; fellBackFrom: AiProvider | null } | null = null
    // One field at a time: the free allowance counts requests per minute.
    for (const [index, step] of steps.entries()) {
      setStatus({ state: 'working', provider, done: index, total: steps.length })
      let body:
        | (AiFailure & {
            translations?: Partial<Record<Locale, string>>
            provider?: AiProvider
            fellBackFrom?: AiProvider | null
          })
        | null = null
      let httpStatus = 0
      try {
        const response = await fetch(`${serverURL}${api}/translate`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: step.from,
            to: step.to,
            text: values[step.field][step.from],
            provider,
          }),
        })
        httpStatus = response.status
        body = await response.json().catch(() => null)
        if (!response.ok) {
          body = { ...body, translations: undefined }
        }
      } catch {
        body = null
      }
      if (!body?.translations) {
        setStatus({
          state: 'error',
          filled,
          message: t(aiErrorKey('translate', body?.error)),
          detail: aiFailureDetail(body, httpStatus),
        })
        return
      }
      for (const locale of step.to) {
        const value = body.translations[locale]
        if (value) {
          const path = `${step.field}.${locale}`
          filled.push({ path, previous: values[step.field][locale] })
          set(path, value)
        }
      }
      fields.push(step.field)
      // Report the first fallback, if any (the rest followed the same route).
      answered ??= { provider: body.provider ?? provider, fellBackFrom: body.fellBackFrom ?? null }
    }
    setStatus({
      state: 'done',
      filled,
      fields,
      provider: answered?.provider ?? provider,
      fellBackFrom: answered?.fellBackFrom ?? null,
    })
  }

  const undo = () => {
    if (status.state !== 'done' && status.state !== 'error') {
      return
    }
    for (const { path, previous } of status.filled) {
      set(path, previous)
    }
    setStatus({ state: 'idle' })
  }

  const canUndo = (status.state === 'done' || status.state === 'error') && status.filled.length > 0

  return (
    <div className="sl-translate sl-translate-all" data-testid="translate-all">
      <p className="sl-translate-all__lead">
        {steps.length > 0
          ? t('translateAll.lead', {
              fields: steps.map((step) => t(`translateAll.field.${step.field}`)).join(', '),
            })
          : t('translateAll.nothingLeft')}
      </p>
      {steps.length > 0 ? (
        <div className="sl-translate__buttons">
          {AI_PROVIDERS.map((provider) => (
            <button
              key={provider}
              type="button"
              className="sl-translate__button"
              disabled={busy}
              onClick={() => void run(provider)}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="sl-translate__icon">
                <path d="M4 5h9M8.5 3v2M6 5c.8 3.2 3 5.8 6 7M11 5c-.8 3.6-3.4 6.6-7 8" />
                <path d="m13 21 4-10 4 10M14.5 17.5h5" />
              </svg>
              {status.state === 'working' && status.provider === provider
                ? t('translateAll.working', { done: status.done + 1, total: status.total })
                : t('translateAll.button')}
              <ProviderBadge provider={provider} />
            </button>
          ))}
        </div>
      ) : null}
      <p className="sl-translate__status" role="status" aria-live="polite">
        {status.state === 'done' ? (
          <>
            {t('translateAll.done', {
              fields: status.fields.map((field) => t(`translateAll.field.${field}`)).join(', '),
            })}{' '}
            {answeredBy(t, status.provider, status.fellBackFrom)}{' '}
          </>
        ) : status.state === 'error' ? (
          <>
            <span className="sl-translate__error">{status.message}</span>
            {status.detail ? (
              <small className="sl-translate__detail">{status.detail}</small>
            ) : null}{' '}
          </>
        ) : null}
        {canUndo ? (
          <button type="button" className="sl-translate__undo" onClick={undo}>
            {t('translate.undo')}
          </button>
        ) : null}
      </p>
    </div>
  )
}
