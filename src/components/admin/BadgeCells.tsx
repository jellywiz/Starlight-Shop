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
  no: { key: AdminKey; tone: 'muted' },
) {
  function Cell({ cellData }: Props) {
    const { t } = useAdminText()
    if (cellData === true) {
      return <Badge tone={yes.tone} label={t(yes.key)} />
    }
    return <Badge tone={no.tone} label={t(no.key)} />
  }
  return Cell
}

/**
 * List-view cells for yes/no fields, so lists read "Active / Hidden" instead of Payload's
 * raw true / false (A1, docs/improvements.md). Products' Available and Featured are
 * one-tap switches instead (QuickSwitchCell.tsx, A9).
 */
export const ActiveCell = badgeCell(
  { key: 'common.active', tone: 'good' },
  { key: 'common.hidden', tone: 'muted' },
)
