'use client'

import { toast, useConfig } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useState } from 'react'

import { CUSTOMERS_ON_HOME, CUSTOMERS_ON_PRODUCT } from '@/lib/site/customers'

import { useAdminText } from './useAdminText'

/** One tap saves; the switch moves straight away and moves back if the save fails. */
export function CustomersSectionSwitch({ shown, empty }: { shown: boolean; empty: boolean }) {
  const { t } = useAdminText()
  const router = useRouter()
  const {
    config: {
      routes: { api },
      serverURL,
    },
  } = useConfig()
  /** What the owner last chose here; until then, what is saved. */
  const [chosen, setChosen] = useState<boolean | null>(null)
  const value = chosen ?? shown
  const [busy, setBusy] = useState(false)

  const flip = async () => {
    if (busy) {
      return
    }
    const next = !value
    setChosen(next)
    setBusy(true)
    try {
      const response = await fetch(`${serverURL ?? ''}${api}/globals/shop-settings?depth=0`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ showCustomers: next }),
      })
      if (!response.ok) {
        throw new Error(String(response.status))
      }
      router.refresh()
    } catch {
      setChosen(!next)
      toast.error(t('quick.failed'))
    } finally {
      setBusy(false)
    }
  }

  const hint = !value
    ? t('customers.section.hintOff')
    : empty
      ? t('customers.section.hintEmpty')
      : t('customers.section.hintOn', { home: CUSTOMERS_ON_HOME, product: CUSTOMERS_ON_PRODUCT })

  return (
    <div className="sl-section-switch" data-testid="customers-section">
      <div className="sl-section-switch__text">
        <p className="sl-section-switch__title" id="customers-section-title">
          {t('customers.section.title')}
        </p>
        <p className="sl-section-switch__hint" id="customers-section-hint">
          {hint}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        aria-labelledby="customers-section-title"
        aria-describedby="customers-section-hint"
        aria-busy={busy || undefined}
        className={`sl-switch sl-badge sl-badge--${value ? 'good' : 'muted'}`}
        onClick={flip}
      >
        <span className="sl-switch__track" aria-hidden="true">
          <span className="sl-switch__thumb" />
        </span>
        {t(value ? 'customers.section.on' : 'customers.section.off')}
      </button>
    </div>
  )
}
