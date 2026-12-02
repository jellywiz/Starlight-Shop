'use client'

import type { CheckboxFieldClient, DefaultCellComponentProps } from 'payload'
import { toast, useConfig, useListDrawerContext } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

import type { AdminKey } from '@/i18n/admin'
import type { QuickField } from '@/lib/quick-switch'

import { useAdminText } from './useAdminText'

type Props = DefaultCellComponentProps<CheckboxFieldClient>

type Copy = {
  on: AdminKey
  off: AdminKey
  label: AdminKey
  tone: 'good' | 'accent'
}

/**
 * One-tap switch in the products list (A9): tapping "Available" / "Unavailable" or
 * "Featured" flips it at once (src/endpoints/productQuickSwitch.ts). The badge changes
 * straight away and changes back with a message if the save fails. Read-only inside
 * pickers.
 */
function quickSwitchCell(field: QuickField, copy: Copy) {
  function Cell({ cellData, rowData }: Props) {
    const { t } = useAdminText()
    const { drawerSlug } = useListDrawerContext()
    const {
      config: {
        routes: { api },
        serverURL,
      },
    } = useConfig()
    const [value, setValue] = useState(cellData === true)
    const [busy, setBusy] = useState(false)
    useEffect(() => setValue(cellData === true), [cellData])

    const id = rowData?.id
    const name = typeof rowData?.adminTitle === 'string' ? rowData.adminTitle : ''
    const text = t(value ? copy.on : copy.off)

    if (drawerSlug || id === undefined || id === null) {
      return <span className={`sl-badge sl-badge--${value ? copy.tone : 'muted'}`}>{text}</span>
    }

    const flip = async () => {
      if (busy) {
        return
      }
      const next = !value
      setValue(next)
      setBusy(true)
      try {
        const response = await fetch(
          `${serverURL ?? ''}${api}/products/${encodeURIComponent(String(id))}/quick-switch`,
          {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ field, value: next }),
          },
        )
        const body = (await response.json().catch(() => null)) as {
          where?: 'live' | 'draft'
          messages?: string[]
        } | null
        if (!response.ok) {
          setValue(!next)
          toast.error(body?.messages?.join(' ') || t('quick.failed'))
          return
        }
        if (body?.where === 'draft') {
          toast.info(t('quick.savedDraft'))
        }
      } catch {
        setValue(!next)
        toast.error(t('quick.failed'))
      } finally {
        setBusy(false)
      }
    }

    return (
      <button
        type="button"
        role="switch"
        aria-checked={value}
        aria-label={t(copy.label, { name })}
        aria-busy={busy || undefined}
        className={`sl-switch sl-badge sl-badge--${value ? copy.tone : 'muted'}`}
        onClick={flip}
      >
        <span className="sl-switch__track" aria-hidden="true">
          <span className="sl-switch__thumb" />
        </span>
        {text}
      </button>
    )
  }
  return Cell
}

export const AvailableSwitchCell = quickSwitchCell('isAvailable', {
  on: 'products.badge.available',
  off: 'products.badge.unavailable',
  label: 'quick.availableLabel',
  tone: 'good',
})

export const FeaturedSwitchCell = quickSwitchCell('featured', {
  on: 'products.badge.featured',
  off: 'quick.notFeatured',
  label: 'quick.featuredLabel',
  tone: 'accent',
})
