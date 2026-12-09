'use client'

import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import React, { useState, useSyncExternalStore } from 'react'

import { type Locale, LOCALES } from '@/i18n/config'
import { buildCaption, templateBody } from '@/lib/caption'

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

type Status =
  | { state: 'idle' }
  | { state: 'working'; provider: AiProvider }
  | { state: 'written'; provider: AiProvider; fellBackFrom: AiProvider | null }
  | { state: 'copied' }
  | { state: 'error'; message: string; detail?: string }

/** The page address never changes while the form is open. */
const noSubscription = () => () => undefined

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

/**
 * "Post text for Instagram" at the end of the product form: the name, description and
 * price in the languages she picks, plus the product's link once it is on the site, ready
 * to copy (src/lib/caption.ts). Gemini or Claude can write a livelier version of the words;
 * the price and link are always added exactly. She can edit the text before copying; it is
 * never saved.
 */
export function InstagramCaption() {
  const { t } = useAdminText()
  const { serverURL, api } = useApiBase()
  const { hasPublishedDoc } = useDocumentInfo()
  const form = useFormFields(([fields]) => ({
    name: Object.fromEntries(LOCALES.map((l) => [l, text(fields[`name.${l}`]?.value)])),
    description: Object.fromEntries(
      LOCALES.map((l) => [l, text(fields[`description.${l}`]?.value)]),
    ),
    priceIqd: fields.priceIqd?.value,
    slug: text(fields.slug?.value),
  })) as {
    name: Record<Locale, string>
    description: Record<Locale, string>
    priceIqd: unknown
    slug: string
  }
  const written = LOCALES.filter((locale) => form.name[locale])
  const [chosen, setChosen] = useState<Locale[] | null>(null)
  const languages = (chosen ?? written).filter((locale) => form.name[locale])
  const [aiBodies, setAiBodies] = useState<Partial<Record<Locale, string>> | null>(null)
  const [edited, setEdited] = useState<string | null>(null)
  const [status, setStatus] = useState<Status>({ state: 'idle' })
  // The site address is only known in the browser (the admin and the shop share it).
  const origin = useSyncExternalStore(
    noSubscription,
    () => window.location.origin,
    () => '',
  )

  if (written.length === 0) {
    return (
      <div className="sl-caption" data-testid="caption">
        <p className="sl-caption__note">{t('caption.needsName')}</p>
      </div>
    )
  }

  const link =
    hasPublishedDoc && form.slug && origin
      ? `${origin}/${languages[0] ?? 'ckb'}/products/${encodeURIComponent(form.slug)}`
      : null
  const bodies =
    aiBodies ??
    Object.fromEntries(LOCALES.map((l) => [l, templateBody(form.name[l], form.description[l])]))
  const generated = buildCaption({
    languages,
    bodies,
    priceIqd: typeof form.priceIqd === 'number' ? form.priceIqd : null,
    link,
  })
  const caption = edited ?? generated
  const busy = status.state === 'working'

  const toggle = (locale: Locale) => {
    const next = languages.includes(locale)
      ? languages.filter((l) => l !== locale)
      : [...languages, locale]
    setChosen(next)
    setEdited(null)
    if (aiBodies && !aiBodies[locale]) {
      // The AI wrote other languages only: back to the plain words.
      setAiBodies(null)
    }
    setStatus({ state: 'idle' })
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(caption)
      setStatus({ state: 'copied' })
    } catch {
      // Older browsers: select the text so she can copy it herself.
      const box = document.getElementById('sl-caption-text') as HTMLTextAreaElement | null
      box?.select()
      setStatus({ state: 'error', message: t('caption.copyFailed') })
    }
  }

  const write = async (provider: AiProvider) => {
    setStatus({ state: 'working', provider })
    try {
      const response = await fetch(`${serverURL}${api}/caption`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          languages,
          name: form.name,
          description: form.description,
          provider,
        }),
      })
      const body = (await response.json().catch(() => null)) as
        | (AiFailure & {
            captions?: Partial<Record<Locale, string>>
            provider?: AiProvider
            fellBackFrom?: AiProvider | null
          })
        | null
      if (!response.ok || !body?.captions) {
        setStatus({
          state: 'error',
          message: t(aiErrorKey('caption', body?.error)),
          detail: aiFailureDetail(body, response.status),
        })
        return
      }
      setAiBodies(body.captions)
      setEdited(null)
      setStatus({
        state: 'written',
        provider: body.provider ?? provider,
        fellBackFrom: body.fellBackFrom ?? null,
      })
    } catch {
      setStatus({ state: 'error', message: t('caption.error.failed') })
    }
  }

  return (
    <div className="sl-caption" data-testid="caption">
      <div className="sl-caption__languages" role="group" aria-label={t('caption.languages')}>
        {written.map((locale) => (
          <button
            key={locale}
            type="button"
            role="checkbox"
            aria-checked={languages.includes(locale)}
            className={`sl-adjust__chip${languages.includes(locale) ? ' sl-adjust__chip--on' : ''}`}
            onClick={() => toggle(locale)}
          >
            {t(`translate.lang.${locale}`)}
          </button>
        ))}
      </div>
      <textarea
        id="sl-caption-text"
        className="sl-caption__text"
        aria-label={t('caption.textLabel')}
        rows={Math.min(16, Math.max(5, caption.split('\n').length + 1))}
        value={caption}
        onChange={(event) => setEdited(event.target.value)}
      />
      {link ? null : <p className="sl-caption__note">{t('caption.noLink')}</p>}
      <div className="sl-caption__actions">
        <button
          type="button"
          className="sl-adjust__primary"
          disabled={!caption.trim()}
          onClick={() => void copy()}
        >
          {t('caption.copy')}
        </button>
        {AI_PROVIDERS.map((provider) => (
          <button
            key={provider}
            type="button"
            className="sl-translate__button"
            disabled={busy || languages.length === 0}
            onClick={() => void write(provider)}
          >
            {status.state === 'working' && status.provider === provider
              ? t('caption.working')
              : t('caption.write')}
            <ProviderBadge provider={provider} />
          </button>
        ))}
        {aiBodies || edited !== null ? (
          <button
            type="button"
            className="sl-translate__undo"
            onClick={() => {
              setAiBodies(null)
              setEdited(null)
              setStatus({ state: 'idle' })
            }}
          >
            {t('caption.plain')}
          </button>
        ) : null}
      </div>
      <p className="sl-translate__status" role="status" aria-live="polite">
        {status.state === 'copied' ? (
          t('caption.copied')
        ) : status.state === 'written' ? (
          <>
            {t('caption.written')} {answeredBy(t, status.provider, status.fellBackFrom)}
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
