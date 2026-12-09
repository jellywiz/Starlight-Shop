'use client'

import { useConfig, useDocumentInfo, useFormModified } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useState } from 'react'

import { useApiBase } from './aiClient'
import { useAdminText } from './useAdminText'

/**
 * "Make a similar piece" at the end of a saved product: a new private draft with the same
 * category, price, wording and details, opened straight away so she only changes what
 * differs and adds the photos (src/endpoints/productSimilar.ts).
 */
export function SimilarPiece() {
  const { t } = useAdminText()
  const { serverURL, api } = useApiBase()
  const {
    config: {
      routes: { admin },
    },
  } = useConfig()
  const { id } = useDocumentInfo()
  const modified = useFormModified()
  const router = useRouter()
  const [state, setState] = useState<'idle' | 'working' | 'error'>('idle')

  if (id === undefined || id === null) {
    return null
  }

  const make = async () => {
    setState('working')
    try {
      const response = await fetch(
        `${serverURL}${api}/products/${encodeURIComponent(String(id))}/similar`,
        { method: 'POST', credentials: 'include' },
      )
      const body = (await response.json().catch(() => null)) as { id?: number | string } | null
      if (!response.ok || body?.id === undefined) {
        setState('error')
        return
      }
      router.push(`${admin}/collections/products/${encodeURIComponent(String(body.id))}`)
    } catch {
      setState('error')
    }
  }

  return (
    <div className="sl-similar" data-testid="similar">
      <p className="sl-caption__note">{t('similar.help')}</p>
      <button
        type="button"
        className="sl-adjust__secondary"
        disabled={modified || state === 'working'}
        onClick={() => void make()}
      >
        {state === 'working' ? t('similar.working') : t('similar.button')}
      </button>
      <p className="sl-translate__status" role="status" aria-live="polite">
        {modified ? t('similar.saveFirst') : null}
        {state === 'error' ? (
          <span className="sl-translate__error">{t('similar.failed')}</span>
        ) : null}
      </p>
    </div>
  )
}
