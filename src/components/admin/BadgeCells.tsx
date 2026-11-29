'use client'

import type { CheckboxFieldClient, DefaultCellComponentProps } from 'payload'
import React from 'react'

import type { AdminKey } from '@/i18n/admin'

import { useAdminText } from './useAdminText'

type Props = DefaultCellComponentProps<CheckboxFieldClient>

function Badge({ tone, label }: { tone: 'good' | 'muted' | 'accent'; label: string }) {
  return <span className={`sl-badge sl-badge--${tone}`}>{label}</span>
}

function badgeCell(
  yes: { key: AdminKey; tone: 'good' | 'accent' },
  no: { key: AdminKey; tone: 'muted' } | null,
) {
  function Cell({ cellData }: Props) {
    const { t } = useAdminText()
    if (cellData === true) {
      return <Badge tone={yes.tone} label={t(yes.key)} />
    }
    return no ? <Badge tone={no.tone} label={t(no.key)} /> : <span aria-hidden="true">—</span>
  }
  return Cell
}

/**
 * List-view cells for yes/no fields, so lists read "Available / Unavailable" and
 * "Active / Hidden" instead of Payload's raw true / false (A1, docs/improvements.md).
 */
export const AvailableCell = badgeCell(
  { key: 'products.badge.available', tone: 'good' },
  { key: 'products.badge.unavailable', tone: 'muted' },
)

export const ActiveCell = badgeCell(
  { key: 'common.active', tone: 'good' },
  { key: 'common.hidden', tone: 'muted' },
)

export const FeaturedCell = badgeCell({ key: 'products.badge.featured', tone: 'accent' }, null)
