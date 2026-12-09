'use client'

import { useConfig } from '@payloadcms/ui'
import React from 'react'

import type { AdminKey } from '@/i18n/admin'
import { AI_PROVIDERS, PROVIDER_NAME, type AiProvider } from '@/lib/ai/core'

export { AI_PROVIDERS, PROVIDER_NAME, type AiProvider }

/** What the AI endpoints answer when something goes wrong. */
export type AiFailure = { error?: string; detail?: string }

/** The message key for a failure; `prefix` names the button's messages. */
export function aiErrorKey(
  prefix: 'translate' | 'suggest' | 'caption',
  error: string | undefined,
): AdminKey {
  switch (error) {
    case 'NOT_CONFIGURED':
      return `${prefix}.error.notConfigured`
    case 'QUOTA':
      return `${prefix}.error.quota`
    case 'NO_CREDIT':
      return 'ai.error.noCredit'
    case 'NO_PHOTO':
      return 'suggest.error.noPhoto'
    default:
      return `${prefix}.error.failed`
  }
}

/** What went wrong, for whoever looks after the site (never a key). */
export function aiFailureDetail(body: AiFailure | null, status: number): string | undefined {
  return body?.detail || (body ? undefined : `HTTP ${status}`)
}

/** The provider's name, small, inside each button ("Translate from English · Gemini"). */
export function ProviderBadge({ provider }: { provider: AiProvider }) {
  return <span className={`sl-ai-badge sl-ai-badge--${provider}`}>{PROVIDER_NAME[provider]}</span>
}

/** "Written by Claude." plus, after a fallback, "Gemini did not answer, so Claude was used." */
export function answeredBy(
  t: (key: AdminKey, vars?: Record<string, string>) => string,
  provider: AiProvider,
  fellBackFrom: AiProvider | null | undefined,
): string {
  return fellBackFrom
    ? t('ai.fellBack', { tried: PROVIDER_NAME[fellBackFrom], used: PROVIDER_NAME[provider] })
    : t('ai.by', { provider: PROVIDER_NAME[provider] })
}

/** The REST address the admin's own buttons call (`${serverURL}${api}/…`). */
export function useApiBase(): { serverURL: string; api: string } {
  const {
    config: {
      routes: { api },
      serverURL,
    },
  } = useConfig()
  return { serverURL, api }
}
